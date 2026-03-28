"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BriefingView, NarrativeView } from "@/app/components/ProfileView";
import ChatPanel from "@/app/components/ChatPanel";

export default function ProfilePage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [analyzeProgress, setAnalyzeProgress] = useState("");
  const [viewMode, setViewMode] = useState("briefing");
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/profiles/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        setProfile(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [id]);

  async function handleReanalyze() {
    if (!profile?.raw_text) return;
    setReanalyzing(true);
    setAnalyzeProgress("Starting...");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileText: profile.raw_text,
          activityText: profile.activity_text || null,
        }),
      });

      if (!res.ok) throw new Error("Re-analysis failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let newAnalysis = null;
      let chunkCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = JSON.parse(line.slice(6));
          if (data.type === "chunk") {
            chunkCount++;
            if (chunkCount === 1) {
              setAnalyzeProgress("Analyzing...");
            }
          }
          if (data.type === "done") {
            setAnalyzeProgress("Saving...");
            newAnalysis = data.analysis;
          }
          if (data.type === "error") throw new Error(data.error);
        }
      }

      if (!newAnalysis) throw new Error("No analysis returned");

      if (profile.linkedin_url) {
        newAnalysis.linkedin_url = profile.linkedin_url;
      }

      await fetch(`/api/profiles/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAnalysis.name || profile.name,
          headline: newAnalysis.headline || profile.headline,
          company: newAnalysis.company || profile.company,
          analysis: newAnalysis,
        }),
      });

      setProfile((prev) => ({ ...prev, analysis: newAnalysis, updated_at: new Date().toISOString() }));
    } catch (err) {
      alert(err.message);
    } finally {
      setReanalyzing(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this profile?")) return;
    await fetch(`/api/profiles/${id}`, { method: "DELETE" });
    router.push("/");
  }

  if (loading) return <p className="py-8" style={{ color: 'var(--muted)' }}>Loading...</p>;
  if (!profile) return (
    <div className="py-16 text-center">
      <p className="mb-2">Profile not found.</p>
      <Link href="/" className="text-sm underline" style={{ color: 'var(--muted)' }}>Back to people</Link>
    </div>
  );

  const analysis = profile.analysis;
  const isStale = profile.updated_at &&
    (Date.now() - new Date(profile.updated_at).getTime()) > 30 * 24 * 60 * 60 * 1000;

  return (
    <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
      <div className="flex items-center justify-between mb-8">
        <Link href="/" className="text-sm font-medium" style={{ color: 'var(--muted)' }}>
          &larr; Back
        </Link>
        <div className="flex items-center gap-2">
          <div className="flex items-center border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <button onClick={() => setViewMode("briefing")} className="px-4 py-2 text-sm font-medium" style={{ background: viewMode === "briefing" ? 'var(--accent-bg)' : 'transparent', color: viewMode === "briefing" ? 'var(--accent-text)' : 'var(--muted)' }}>Briefing</button>
            <button onClick={() => setViewMode("narrative")} className="px-4 py-2 text-sm font-medium" style={{ background: viewMode === "narrative" ? 'var(--accent-bg)' : 'transparent', color: viewMode === "narrative" ? 'var(--accent-text)' : 'var(--muted)' }}>Narrative</button>
          </div>
          <button
            onClick={handleReanalyze}
            disabled={reanalyzing || !profile?.raw_text}
            className="px-3 py-2 rounded-lg text-sm border disabled:opacity-40"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
          >
            {reanalyzing ? analyzeProgress : "Re-analyze"}
          </button>
          <button onClick={handleDelete} className="px-3 py-2 rounded-lg text-sm border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Delete</button>
        </div>
      </div>

      {isStale && (
        <div className="py-3 px-4 rounded-lg text-sm mb-8" style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning-border)', color: 'var(--warning-text)' }}>
          Last analyzed {Math.floor((Date.now() - new Date(profile.updated_at).getTime()) / (1000 * 60 * 60 * 24))} days ago. Consider re-analyzing for fresh insights.
        </div>
      )}

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 0', minWidth: 0, maxWidth: '48rem' }}>
          {analysis && viewMode === "briefing" ? (
            <BriefingView analysis={analysis} linkedinUrl={profile.linkedin_url} />
          ) : analysis && viewMode === "narrative" ? (
            <NarrativeView analysis={analysis} />
          ) : (
            <div>
              <h2 style={{ fontSize: '2.5rem', fontWeight: 600 }}>{profile.name}</h2>
              <p className="mt-1" style={{ color: 'var(--muted)', fontSize: '1.1rem' }}>{profile.headline}</p>
              <p className="mt-4" style={{ color: 'var(--muted)' }}>No analysis data available.</p>
            </div>
          )}

          <div className="mt-10 pt-6 border-t flex gap-6 text-xs" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
            <span>Created {new Date(profile.created_at).toLocaleDateString()}</span>
            <span>Updated {new Date(profile.updated_at).toLocaleDateString()}</span>
          </div>
        </div>

        {analysis && (
          <div className={`chat-sidebar-wrapper${chatOpen ? ' open' : ''}`}>
            <ChatPanel analysis={analysis} profileText={profile.raw_text} activityText={profile.activity_text} />
          </div>
        )}
      </div>

      {/* Mobile chat toggle */}
      {analysis && (
        <>
          <button className="chat-fab" onClick={() => setChatOpen(!chatOpen)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
          </button>
          {chatOpen && <div className="chat-overlay" onClick={() => setChatOpen(false)} />}
        </>
      )}
    </div>
  );
}
