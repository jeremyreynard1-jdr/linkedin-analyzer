"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BriefingView, NarrativeView } from "@/app/components/ProfileView";
import ChatPanel from "@/app/components/ChatPanel";

export default function AnalyzePage() {
  const router = useRouter();
  const [profileText, setProfileText] = useState("");
  const [activityText, setActivityText] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [streamProgress, setStreamProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showActivity, setShowActivity] = useState(true);
  const [viewMode, setViewMode] = useState("briefing");
  const [chatOpen, setChatOpen] = useState(false);

  async function handleAnalyze() {
    if (!profileText.trim()) return;
    setAnalyzing(true);
    setStreamProgress(0);
    setError(null);
    setAnalysis(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileText: profileText.trim(),
          activityText: activityText.trim() || null,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        try {
          const err = JSON.parse(text);
          throw new Error(err.error || "Analysis failed");
        } catch {
          throw new Error("Analysis failed");
        }
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let charCount = 0;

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
            charCount += data.text.length;
            setStreamProgress(charCount);
          } else if (data.type === "done") {
            const result = data.analysis;
            if (linkedinUrl.trim()) {
              result.linkedin_url = linkedinUrl.trim();
            }
            setAnalysis(result);
          } else if (data.type === "error") {
            throw new Error(data.error);
          }
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
      setStreamProgress(0);
    }
  }

  async function handleSave() {
    if (!analysis) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: analysis.name,
          headline: analysis.headline,
          company: analysis.company,
          linkedin_url: analysis.linkedin_url || linkedinUrl || null,
          raw_text: profileText,
          activity_text: activityText || null,
          analysis: analysis,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      const { id } = await res.json();
      router.push(`/profile/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (analysis) {
    return (
      <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-1 border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={() => setViewMode("briefing")}
              className="px-4 py-2 text-sm font-medium"
              style={{
                background: viewMode === "briefing" ? 'var(--accent-bg)' : 'transparent',
                color: viewMode === "briefing" ? 'var(--accent-text)' : 'var(--muted)',
              }}
            >
              Briefing
            </button>
            <button
              onClick={() => setViewMode("narrative")}
              className="px-4 py-2 text-sm font-medium"
              style={{
                background: viewMode === "narrative" ? 'var(--accent-bg)' : 'transparent',
                color: viewMode === "narrative" ? 'var(--accent-text)' : 'var(--muted)',
              }}
            >
              Narrative
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
              style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 0', minWidth: 0, maxWidth: '48rem' }}>
            {viewMode === "briefing" ? (
              <BriefingView analysis={analysis} linkedinUrl={linkedinUrl} />
            ) : (
              <NarrativeView analysis={analysis} />
            )}
          </div>
          <div className={`chat-sidebar-wrapper${chatOpen ? ' open' : ''}`}>
            <ChatPanel analysis={analysis} profileText={profileText} activityText={activityText} />
          </div>
        </div>

        {/* Mobile chat toggle */}
        <button className="chat-fab" onClick={() => setChatOpen(!chatOpen)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
        </button>
        {chatOpen && <div className="chat-overlay" onClick={() => setChatOpen(false)} />}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-10">
        <h1 className="text-4xl font-semibold tracking-tight mb-2" style={{ letterSpacing: '-0.02em' }}>
          Read the room
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: '1.05rem' }}>
          Professional brand intel based on LinkedIn profile &amp; activity.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--section-label)' }}>
            LinkedIn Profile URL
          </label>
          <input
            type="url"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/their-profile"
            className="w-full px-4 py-2.5 rounded-lg border"
            style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)', fontSize: '0.95rem' }}
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--section-label)' }}>
            Profile Content
          </label>
          <textarea
            value={profileText}
            onChange={(e) => setProfileText(e.target.value)}
            placeholder={`Open their profile. Cmd+A to select all, Cmd+C to copy, Cmd+V to paste here. It's ok if it looks a little messy, Presence only pulls in relevant info.`}
            rows={6}
            className="w-full px-5 py-4 rounded-xl border leading-relaxed resize-y"
            style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)', fontSize: '0.95rem' }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--section-label)' }}>
              Activity & Posts
            </label>
            <button
              type="button"
              onClick={() => setShowActivity(!showActivity)}
              className="text-xs font-medium"
              style={{ color: 'var(--muted)' }}
            >
              {showActivity ? "Hide" : "Show"}
            </button>
          </div>
          {showActivity && (
            <textarea
              value={activityText}
              onChange={(e) => setActivityText(e.target.value)}
              placeholder={"On someone's profile, go to \"Show all activity.\" Then one by one, copy and paste their recent posts, comments, and reactions here."}
              rows={5}
              className="w-full px-5 py-4 rounded-xl border leading-relaxed resize-y"
              style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)', fontSize: '0.95rem' }}
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={handleAnalyze}
            disabled={!profileText.trim() || analyzing}
            className="px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-40"
            style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            {analyzing ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                {streamProgress > 0 ? "Building briefing..." : "Reading the room..."}
              </span>
            ) : "Analyze"}
          </button>
        </div>

        {analyzing && streamProgress > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  background: 'var(--accent-bg)',
                  width: `${Math.min(95, (streamProgress / 3000) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="px-4 py-3 rounded-lg text-sm border" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', background: '#fef2f2' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
