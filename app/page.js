"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function Dashboard() {
  const [profiles, setProfiles] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfiles();
  }, []);

  async function fetchProfiles(query) {
    setLoading(true);
    const url = query ? `/api/profiles?q=${encodeURIComponent(query)}` : "/api/profiles";
    const res = await fetch(url);
    const data = await res.json();
    setProfiles(data);
    setLoading(false);
  }

  async function handleDelete(e, id, name) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Delete ${name}?`)) return;
    await fetch(`/api/profiles/${id}`, { method: "DELETE" });
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  }

  function handleSearch(e) {
    const value = e.target.value;
    setSearch(value);
    clearTimeout(window._searchTimeout);
    window._searchTimeout = setTimeout(() => fetchProfiles(value), 300);
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight mb-2" style={{ letterSpacing: '-0.02em' }}>People</h1>
        <p style={{ color: 'var(--muted)', fontSize: '1.05rem' }}>
          Everyone you&apos;ve researched, ready when you are.
        </p>
      </div>

      <div className="flex items-center gap-3 mb-8">
        <input
          type="text"
          placeholder="Search by name, company, or topic..."
          value={search}
          onChange={handleSearch}
          className="flex-1 px-4 py-2.5 rounded-lg border"
          style={{ background: 'var(--background)', borderColor: 'var(--border)', color: 'var(--foreground)', fontSize: '0.95rem' }}
        />
        <Link
          href="/analyze"
          className="px-5 py-2.5 rounded-lg font-medium whitespace-nowrap"
          style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: '0.95rem' }}
        >
          New Analysis
        </Link>
      </div>

      {loading ? (
        <p className="py-8" style={{ color: 'var(--muted)' }}>Loading...</p>
      ) : profiles.length === 0 ? (
        <div className="text-center py-24">
          <div className="mb-4" style={{ color: 'var(--border)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <p style={{ fontSize: '1.25rem', fontWeight: 500, marginBottom: '0.25rem' }}>No profiles yet</p>
          <p className="mb-6" style={{ color: 'var(--muted)' }}>
            Paste a LinkedIn profile to get your first analysis.
          </p>
          <Link
            href="/analyze"
            className="inline-block px-6 py-2.5 rounded-lg font-medium"
            style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            Analyze a Profile
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {profiles.map((profile) => {
            const analysis = profile.analysis ? (typeof profile.analysis === 'string' ? JSON.parse(profile.analysis) : profile.analysis) : null;
            const tagline = analysis?.tagline;
            return (
              <div
                key={profile.id}
                className="flex items-start justify-between p-5 rounded-xl group"
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <Link href={`/profile/${profile.id}`} className="min-w-0 flex-1">
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 500 }} className="group-hover:underline">
                    {profile.name}
                  </h2>
                  {profile.headline && (
                    <p className="mt-0.5 truncate" style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                      {profile.headline}
                    </p>
                  )}
                  {tagline && (
                    <p className="mt-2 truncate" style={{ color: 'var(--muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                      &ldquo;{tagline}&rdquo;
                    </p>
                  )}
                </Link>
                <div className="ml-4 flex-shrink-0 flex items-center gap-3 mt-1">
                  <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                    {new Date(profile.updated_at).toLocaleDateString()}
                  </span>
                  <button
                    onClick={(e) => handleDelete(e, profile.id, profile.name)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: 'var(--muted)', fontSize: '0.8rem' }}
                    title="Delete"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
