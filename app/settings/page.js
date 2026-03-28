"use client";

import { useState, useEffect } from "react";

export default function SettingsPage() {
  const [profile, setProfile] = useState("");
  const [activity, setActivity] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/my-profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) setProfile(data.profile);
        if (data.activity) setActivity(data.activity);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    await fetch("/api/my-profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, activity }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (loading) {
    return <p className="text-sm py-8" style={{ color: 'var(--muted)' }}>Loading...</p>;
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight mb-2">Settings</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Paste your own LinkedIn profile and activity here. Every analysis will compare against yours to find shared ground and relevant talking points.
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--section-label)' }}>
            Your Profile
          </label>
          <textarea
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
            placeholder={`Open your LinkedIn profile. Cmd+A to select all, Cmd+C to copy, Cmd+V to paste here. It's ok if it looks a little messy, Presence only pulls in relevant info.`}
            rows={12}
            className="w-full px-5 py-4 rounded-xl border text-sm leading-relaxed resize-y"
            style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--section-label)' }}>
            Your Activity
          </label>
          <p className="text-xs mb-2" style={{ color: 'var(--muted)' }}>
            Paste your posts, comments, likes, and reactions. This helps find deeper commonalities beyond just your profile.
          </p>
          <textarea
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            placeholder={`On your profile, go to "Show all posts →" Then one by one, Cmd+A to select all, Cmd+C to copy, Cmd+V to paste your recent posts, comments, and reactions here.`}
            rows={8}
            className="w-full px-5 py-4 rounded-xl border text-sm leading-relaxed resize-y"
            style={{ background: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
          />
        </div>
      </div>

      <div className="flex items-center gap-4 mt-5">
        <button
          onClick={handleSave}
          disabled={saving || !profile.trim()}
          className="px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-40"
          style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)' }}
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {saved && (
          <span className="text-sm" style={{ color: 'var(--success)' }}>
            Saved
          </span>
        )}
      </div>
    </div>
  );
}
