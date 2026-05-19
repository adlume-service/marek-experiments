"use client";

import { useState, useRef, useEffect } from "react";
import type { ChatMessage } from "@/lib/types";

const QUICK_PROMPTS = [
  { label: "First fix?", prompt: "What should I fix first?" },
  { label: "Missing data?", prompt: "What data is missing?" },
  { label: "Budget ready?", prompt: "Can I make budget decisions from this audit?" },
];

const CANNED: Record<string, string> = {
  "what should i fix first": "Start with tracking — without a tracking script, campaign performance is invisible. After that, fix the CTA clarity so visitors have a clear next step.",
  "what data is missing": "Google Ads and Meta Ads data is not connected yet. Connect those to unlock spend efficiency, campaign health, and conversion path analysis.",
  "can i make budget decisions from this audit": "Not yet — ad account data is missing. Run a full audit with Google Ads or Meta Ads connected to get spend-level insights.",
};

export default function FloatingChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "lumy", content: "Ask what to fix first, what data is missing, or whether this audit is enough for budget decisions.", timestamp: "" },
  ]);
  const [input, setInput] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [messages]);

  function sendMessage(text: string) {
    if (!text.trim()) return;
    const userMsg: ChatMessage = { role: "user", content: text, timestamp: new Date().toISOString() };

    const key = text.toLowerCase().replace(/[^a-z\s]/g, "").trim();
    const reply =
      CANNED[key] ??
      Object.entries(CANNED).find(([k]) => key.includes(k.split(" ").slice(0, 4).join(" ")))?.[1] ??
      "Good question. Connect your ad accounts first to give me enough data to answer that with confidence.";

    const lumyMsg: ChatMessage = { role: "lumy", content: reply, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg, lumyMsg]);
    setInput("");
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 10,
      }}
      aria-live="polite"
    >
      {open && (
        <aside
          style={{
            width: 340,
            background: "var(--night-2)",
            border: "1px solid var(--line)",
            borderRadius: 16,
            boxShadow: "var(--shadow)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
          aria-label="Ask Lumy"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "14px 16px",
              borderBottom: "1px solid var(--soft-line)",
            }}
          >
            <div>
              <span style={{ fontSize: "0.6875rem", color: "var(--muted-2)" }}>Discuss</span>
              <strong style={{ display: "block", fontSize: "0.9375rem" }}>Ask Lumy</strong>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              style={{ background: "none", border: "none", color: "var(--muted)", fontSize: "0.875rem", padding: "4px 8px" }}
            >
              Close
            </button>
          </div>

          <div style={{ display: "flex", gap: 6, padding: "10px 14px", flexWrap: "wrap" }}>
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.label}
                type="button"
                onClick={() => sendMessage(qp.prompt)}
                style={{
                  padding: "4px 10px",
                  borderRadius: 20,
                  fontSize: "0.75rem",
                  background: "var(--glass)",
                  border: "1px solid var(--soft-line)",
                  color: "var(--muted)",
                }}
              >
                {qp.label}
              </button>
            ))}
          </div>

          <div
            ref={feedRef}
            style={{ flex: 1, overflowY: "auto", padding: "0 14px 10px", display: "flex", flexDirection: "column", gap: 8, maxHeight: 300 }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  fontSize: "0.875rem",
                  background: msg.role === "lumy" ? "var(--glass)" : "var(--green-glass)",
                  border: `1px solid ${msg.role === "lumy" ? "var(--soft-line)" : "rgba(134,255,29,0.2)"}`,
                  alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                }}
              >
                {msg.content}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
            style={{
              display: "flex",
              gap: 8,
              padding: "10px 14px",
              borderTop: "1px solid var(--soft-line)",
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this audit"
              style={{
                flex: 1,
                background: "var(--glass-strong)",
                border: "1px solid var(--soft-line)",
                borderRadius: 8,
                padding: "8px 12px",
                color: "var(--white)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
            <button
              type="submit"
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                background: "var(--chartreuse)",
                color: "#111",
                fontWeight: 600,
                fontSize: "0.8125rem",
                border: "none",
              }}
            >
              Send
            </button>
          </form>
        </aside>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="floating-chat-panel"
        style={{
          padding: "10px 20px",
          borderRadius: 999,
          background: "var(--chartreuse)",
          color: "#111",
          fontWeight: 600,
          fontSize: "0.875rem",
          border: "none",
          boxShadow: "0 4px 20px rgba(134,255,29,0.35)",
        }}
      >
        Ask Lumy
      </button>
    </div>
  );
}
