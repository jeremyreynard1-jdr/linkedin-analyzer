"use client";

import { useState, useRef, useMemo, useEffect } from "react";

export default function ChatPanel({ analysis, profileText, activityText }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const firstName = analysis?.name?.split(" ")[0] || "them";

  const suggestions = useMemo(() => {
    const s = [];
    if (analysis?.activity) s.push("What do they post about?");
    if (analysis?.talking_points?.length) s.push("How should I approach them?");
    s.push(`What should I know before meeting ${firstName}?`);
    return s.slice(0, 3);
  }, [analysis, firstName]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  async function handleSend(text) {
    const content = text || input.trim();
    if (!content || streaming) return;

    const newMessages = [...messages, { role: "user", content }];
    setMessages(newMessages);
    setInput("");
    setStreaming(true);
    setStreamingText("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.slice(-20),
          analysisContext: { analysis, profileText, activityText },
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Chat failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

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
            fullText += data.text;
            setStreamingText(fullText);
          } else if (data.type === "done") {
            setMessages((prev) => [...prev, { role: "assistant", content: data.text }]);
          } else if (data.type === "error") {
            setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${data.error}` }]);
          }
        }
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setStreaming(false);
      setStreamingText("");
      inputRef.current?.focus();
    }
  }

  // Find unused suggestions (ones the user hasn't already asked)
  const askedQuestions = new Set(messages.filter(m => m.role === "user").map(m => m.content));
  const remainingSuggestions = suggestions.filter(s => !askedQuestions.has(s));
  const lastIsAssistant = messages.length > 0 && messages[messages.length - 1].role === "assistant";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 7rem)",
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: "0.75rem",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "0.75rem 1rem",
          borderBottom: "1px solid var(--border)",
          flexShrink: 0,
        }}
      >
        <h3
          style={{
            fontSize: "0.85rem",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--section-label)",
            margin: 0,
          }}
        >
          Ask about {firstName}
        </h3>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        {messages.length === 0 && !streaming && (
          <div
            style={{
              color: "var(--muted)",
              fontSize: "0.88rem",
              textAlign: "center",
              marginTop: "2rem",
            }}
          >
            <p style={{ marginBottom: "1rem" }}>
              Ask anything about {firstName}&apos;s background, activity, or career.
            </p>
            <SuggestionChips suggestions={suggestions} onSelect={handleSend} />
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatBubble key={i} role={msg.role} content={msg.content} />
        ))}

        {streaming && streamingText && (
          <ChatBubble role="assistant" content={streamingText} isStreaming />
        )}

        {/* Show remaining suggestions after last assistant message */}
        {lastIsAssistant && !streaming && remainingSuggestions.length > 0 && (
          <SuggestionChips suggestions={remainingSuggestions} onSelect={handleSend} />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "0.75rem 1rem",
          borderTop: "1px solid var(--border)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask a question..."
            disabled={streaming}
            style={{
              flex: 1,
              padding: "0.5rem 0.75rem",
              borderRadius: "0.5rem",
              border: "1px solid var(--border)",
              background: "var(--background)",
              color: "var(--foreground)",
              fontSize: "0.88rem",
              outline: "none",
            }}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || streaming}
            style={{
              padding: "0.5rem 0.85rem",
              borderRadius: "0.5rem",
              background: "var(--accent-bg)",
              color: "var(--accent-text)",
              fontSize: "0.85rem",
              fontWeight: 500,
              border: "none",
              opacity: !input.trim() || streaming ? 0.4 : 1,
            }}
          >
            {streaming ? (
              <svg
                className="animate-spin"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SuggestionChips({ suggestions, onSelect }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.4rem",
        alignItems: "flex-start",
      }}
    >
      {suggestions.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          style={{
            padding: "0.35rem 0.7rem",
            borderRadius: "9999px",
            fontSize: "0.78rem",
            background: "var(--tag-bg)",
            color: "var(--tag-text)",
            border: "1px solid var(--border)",
            cursor: "pointer",
            transition: "all 0.15s ease",
            textAlign: "left",
          }}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function ChatBubble({ role, content, isStreaming }) {
  const isUser = role === "user";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
      }}
    >
      <div
        style={{
          maxWidth: "85%",
          padding: "0.6rem 0.85rem",
          borderRadius: isUser
            ? "0.75rem 0.75rem 0.2rem 0.75rem"
            : "0.75rem 0.75rem 0.75rem 0.2rem",
          background: isUser ? "var(--accent-bg)" : "var(--background)",
          color: isUser ? "var(--accent-text)" : "var(--foreground)",
          fontSize: "0.88rem",
          lineHeight: 1.6,
          border: isUser ? "none" : "1px solid var(--border)",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {content}
        {isStreaming && (
          <span
            className="animate-pulse"
            style={{ opacity: 0.5, marginLeft: "2px" }}
          >
            |
          </span>
        )}
      </div>
    </div>
  );
}
