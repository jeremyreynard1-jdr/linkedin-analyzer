"use client";

import { useState } from "react";

export function BriefingView({ analysis, linkedinUrl }) {
  const profileUrl = (analysis.linkedin_url || linkedinUrl || '').trim() || null;
  const bg = analysis.background || analysis.summary || {};
  const briefing = analysis.briefing;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <h2 style={{ fontSize: '2.5rem', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, color: '#d946a8' }}>
          {analysis.name}
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '1.1rem', marginTop: '0.25rem' }}>
          {analysis.headline}
        </p>
        {analysis.tagline && (
          <p style={{ color: 'var(--foreground)', fontStyle: 'italic', marginTop: '1rem', fontSize: '1.05rem', lineHeight: 1.6, opacity: 0.7 }}>
            {analysis.tagline}
          </p>
        )}
        {profileUrl && (
          <a
            href={profileUrl.startsWith('http') ? profileUrl : `https://${profileUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--tag-bg)', color: 'var(--tag-text)' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            View LinkedIn Profile
          </a>
        )}
      </Card>

      {/* Background */}
      {(bg.company_history || bg.career_arc || bg.current_role || bg.role || analysis.summary) && (
        <ToggleCard label="Background" defaultOpen>
          {(bg.career_arc || analysis.summary?.career_trajectory) && (
            <p className="mb-5" style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--muted)' }}>
              {bg.career_arc || analysis.summary?.career_trajectory}
            </p>
          )}
          <CareerTimeline history={bg.company_history} />
          {!bg.company_history?.length && (bg.current_role || bg.role || analysis.summary?.role) && (
            <p className="mb-4" style={{ fontSize: '0.95rem', lineHeight: 1.6 }}>
              {bg.current_role || bg.role || analysis.summary?.role}
            </p>
          )}
          {(bg.education || bg.location) && (
            <div className="flex flex-wrap gap-x-5 gap-y-1 mb-5" style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>
              {bg.location && (
                <span className="flex items-center gap-1.5">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {bg.location}
                </span>
              )}
              {bg.education && (
                <span className="flex items-center gap-1.5">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.1 2.7 2 6 2s6-.9 6-2v-5"/></svg>
                  {bg.education}
                </span>
              )}
            </div>
          )}
          {Array.isArray(briefing) && briefing.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '0.25rem' }}>
              <div className="space-y-4">
                {briefing.map((section, i) => (
                  <div key={i}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>{section.heading}</h4>
                    <p style={{ color: 'var(--muted)', fontSize: '0.95rem', lineHeight: 1.6 }}>{section.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {typeof briefing === 'string' && briefing && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '0.25rem' }}>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--muted)' }}>{briefing}</p>
            </div>
          )}
        </ToggleCard>
      )}

      {/* Activity */}
      {analysis.activity && (
        <ToggleCard
          label="Activity"
          defaultOpen
          badge={<PersonaBadge persona={analysis.activity.persona} />}
        >
          {analysis.activity.narrative && (
            <p className="mb-5" style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--muted)', fontStyle: 'italic' }}>
              {analysis.activity.narrative}
            </p>
          )}
          {analysis.activity.posts?.length > 0 && (
            <ActivitySection title={<>What they <span style={{ color: '#d946a8' }}>post</span></>} items={analysis.activity.posts} />
          )}
          {analysis.activity.comments?.length > 0 && (
            <ActivitySection title={<>What they <span style={{ color: '#d946a8' }}>comment on</span></>} items={analysis.activity.comments} />
          )}
          {(analysis.activity.reactions?.length > 0 || analysis.activity.likes?.length > 0) && (
            <ActivitySection title={<>What they <span style={{ color: '#d946a8' }}>like</span></>} items={analysis.activity.reactions || analysis.activity.likes} />
          )}
        </ToggleCard>
      )}

      {/* Fun Facts */}
      {analysis.fun_facts?.length > 0 && (
        <ToggleCard label="Fun Facts" defaultOpen variant="highlight">
          <ul className="space-y-2">
            {analysis.fun_facts.map((fact, i) => (
              <li key={i} className="flex gap-2.5" style={{ fontSize: '0.95rem', color: 'var(--fun-fact-text)' }}>
                <span style={{ flexShrink: 0 }}>&#8226;</span>
                <span style={{ lineHeight: 1.6 }}>{fact}</span>
              </li>
            ))}
          </ul>
        </ToggleCard>
      )}

      {/* Common Ground */}
      {analysis.commonalities?.length > 0 && (
        <ToggleCard label="Common Ground" defaultOpen>
          <ul className="space-y-2.5">
            {analysis.commonalities.map((item, i) => (
              <li key={i} className="flex gap-3" style={{ fontSize: '0.95rem' }}>
                <span style={{ color: 'var(--success)', flexShrink: 0 }}>&#10003;</span>
                <span style={{ lineHeight: 1.6 }}>{item}</span>
              </li>
            ))}
          </ul>
        </ToggleCard>
      )}

      {/* Talking Points */}
      {analysis.talking_points?.length > 0 && (
        <ToggleCard label="Talking Points" defaultOpen>
          <ol className="space-y-4">
            {analysis.talking_points.map((item, i) => (
              <li key={i} className="flex gap-3" style={{ fontSize: '0.95rem' }}>
                <span className="flex-shrink-0 font-semibold" style={{ color: 'var(--muted)', minWidth: '1.5rem' }}>
                  {i + 1}.
                </span>
                <div>
                  <p className="font-semibold" style={{ lineHeight: 1.5 }}>
                    {typeof item === 'string' ? item : item.opener}
                  </p>
                  {item.context && (
                    <p style={{ color: 'var(--muted)', marginTop: '0.25rem', lineHeight: 1.6 }}>
                      {item.context}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </ToggleCard>
      )}
    </div>
  );
}

export function NarrativeView({ analysis }) {
  const narrative = analysis.narrative_briefing;
  const briefing = analysis.briefing;

  if (Array.isArray(narrative)) {
    return (
      <div className="space-y-8">
        {narrative.map((section, i) => (
          <div key={i}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.5rem' }}>{section.heading}</h3>
            <p style={{ fontSize: '1rem', lineHeight: 1.8, color: 'var(--muted)' }}>{section.body}</p>
          </div>
        ))}
      </div>
    );
  }

  if (typeof narrative === 'string' && narrative) {
    const paragraphs = narrative.split(/\n\n+/).filter(Boolean);
    if (paragraphs.length > 1) {
      return (
        <div className="space-y-6">
          {paragraphs.map((para, i) => (
            <p key={i} style={{ fontSize: '1.05rem', lineHeight: 1.8 }}>{para}</p>
          ))}
        </div>
      );
    }
    return (
      <div className="max-w-none">
        <p style={{ fontSize: '1.05rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{narrative}</p>
      </div>
    );
  }

  if (Array.isArray(briefing)) {
    return (
      <div className="space-y-6">
        {briefing.map((section, i) => (
          <div key={i}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>{section.heading}</h3>
            <p style={{ fontSize: '1rem', lineHeight: 1.8, color: 'var(--muted)' }}>{section.body}</p>
          </div>
        ))}
      </div>
    );
  }

  const fallback = analysis.briefing_narrative || briefing;
  return (
    <div className="max-w-none">
      <p style={{ fontSize: '1.05rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{fallback || "No narrative available."}</p>
    </div>
  );
}

export function ToggleCard({ label, defaultOpen = true, variant, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const isHighlight = variant === 'highlight';

  return (
    <div
      className="rounded-xl p-6"
      style={{
        background: isHighlight ? 'var(--fun-fact-bg)' : 'var(--card)',
        border: `1px solid ${isHighlight ? 'var(--fun-fact-border)' : 'var(--border)'}`,
        boxShadow: isHighlight ? 'none' : 'var(--card-shadow)',
      }}
    >
      <div
        onClick={() => setOpen(!open)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setOpen(!open)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <h3 style={{
            fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em',
            color: isHighlight ? 'var(--fun-fact-text)' : 'var(--section-label)', margin: 0,
          }}>
            {label}
          </h3>
          {badge}
        </div>
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ color: 'var(--muted)', transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
      {open && <div style={{ marginTop: '1rem' }}>{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-xl p-6 ${className}`} style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)' }}>
      {children}
    </div>
  );
}

export function CareerTimeline({ history }) {
  const [hovered, setHovered] = useState(-1);

  if (!history?.length) return null;

  const entries = history.map(entry => {
    if (typeof entry === 'string') {
      const match = entry.match(/^(.+?)\s*[\(](.+?)[\)]\s*[—–\-:,]\s*(.+)$/);
      if (match) return { company: match[1].trim(), role: match[3].trim(), years: match[2].trim() };
      return { company: entry, role: '', years: '' };
    }
    return entry;
  });

  return (
    <div className="space-y-1 mb-5">
      {entries.map((entry, i) => {
        const isHovered = hovered === i;
        return (
          <div
            key={i}
            className="rounded-lg"
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(-1)}
            style={{
              padding: '0.6rem 0.85rem',
              borderLeft: `3px solid ${isHovered ? 'var(--accent-bg)' : 'var(--border)'}`,
              background: isHovered ? 'var(--background)' : 'transparent',
              transition: 'all 0.15s ease',
              cursor: 'default',
            }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2" style={{ minWidth: 0 }}>
                <span style={{ fontWeight: 600, fontSize: '0.95rem', flexShrink: 0 }}>{entry.company}</span>
                {entry.role && (
                  <span style={{ fontSize: '0.88rem', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.role}</span>
                )}
              </div>
              {entry.years && (
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>{entry.years}</span>
              )}
            </div>
            {entry.description && (
              <div style={{
                maxHeight: isHovered ? '4rem' : '0',
                opacity: isHovered ? 1 : 0,
                overflow: 'hidden',
                transition: 'max-height 0.2s ease, opacity 0.15s ease',
              }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', lineHeight: 1.5, marginTop: '0.2rem', fontStyle: 'italic' }}>
                  {entry.description}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ActivitySection({ title, items }) {
  const [hovered, setHovered] = useState(-1);

  return (
    <div className="mb-5">
      <h4 style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--foreground)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {title}
      </h4>
      <div className="space-y-3">
        {items.map((item, i) => {
          const isHovered = hovered === i;
          if (typeof item === 'string') {
            return (
              <div
                key={i}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(-1)}
                style={{
                  paddingLeft: '0.85rem',
                  borderLeft: `2px solid ${isHovered ? 'var(--accent-bg)' : 'var(--border)'}`,
                  transition: 'border-color 0.15s ease',
                }}
              >
                <p style={{ fontSize: '0.9rem', lineHeight: 1.6, fontStyle: 'italic', color: 'var(--foreground)' }}>{item}</p>
              </div>
            );
          }
          return (
            <div
              key={i}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(-1)}
              style={{
                paddingLeft: '0.85rem',
                borderLeft: `2px solid ${isHovered ? 'var(--accent-bg)' : 'var(--border)'}`,
                transition: 'border-color 0.15s ease',
              }}
            >
              <p style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--foreground)' }}>{item.theme}</p>
              {item.summary && (
                <p style={{ fontSize: '0.88rem', color: 'var(--foreground)', lineHeight: 1.65, marginTop: '0.2rem', fontStyle: 'italic', opacity: 0.8 }}>{item.summary}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PersonaBadge({ persona }) {
  if (!persona) return null;

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      fontSize: '0.7rem', fontWeight: 600, padding: '0.2rem 0.6rem',
      borderRadius: '9999px',
      color: '#d946a8',
      background: 'rgba(217, 70, 168, 0.1)',
      border: '1px solid rgba(217, 70, 168, 0.2)',
      textTransform: 'none', letterSpacing: '0.01em',
      fontStyle: 'italic',
    }}>
      {persona}
    </span>
  );
}
