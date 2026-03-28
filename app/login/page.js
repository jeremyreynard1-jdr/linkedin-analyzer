"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(false);

    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      router.push("/analyze");
      router.refresh();
    } else {
      setError(true);
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--background)' }}>
      <div style={{ width: '100%', maxWidth: '20rem' }}>
        <h1 className="text-2xl font-semibold tracking-tight mb-1" style={{ letterSpacing: '-0.02em' }}>
          Presence
        </h1>
        <p className="mb-8" style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>
          Enter your password to continue.
        </p>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full px-4 py-2.5 rounded-lg border mb-3"
            style={{
              background: 'var(--card)',
              borderColor: error ? 'var(--danger)' : 'var(--border)',
              color: 'var(--foreground)',
              fontSize: '0.95rem',
            }}
          />
          {error && (
            <p className="mb-3" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>
              Wrong password.
            </p>
          )}
          <button
            type="submit"
            disabled={!password || loading}
            className="w-full px-4 py-2.5 rounded-lg font-medium disabled:opacity-40"
            style={{ background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: '0.95rem' }}
          >
            {loading ? "..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
