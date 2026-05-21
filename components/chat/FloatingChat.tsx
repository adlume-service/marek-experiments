"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

const QUICK_PROMPTS = [
  { label: "First fix?",    prompt: "What should I fix first?" },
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

    setMessages((prev) => [...prev, userMsg, { role: "lumy", content: reply, timestamp: new Date().toISOString() }]);
    setInput("");
  }

  return (
    <div
      className="fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-[10px]"
      aria-live="polite"
    >
      {open && (
        <aside
          className="w-[340px] border border-[var(--line)] rounded-2xl bg-surface-2 shadow-panel flex flex-col overflow-hidden"
          aria-label="Ask Lumy"
          id="floating-chat-panel"
        >
          {/* Header */}
          <div className="flex justify-between items-center px-4 py-[14px] border-b border-[var(--soft-line)]">
            <div>
              <span className="text-[0.6875rem] text-muted-2">Discuss</span>
              <strong className="block text-[0.9375rem]">Ask Lumy</strong>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="bg-transparent border-0 text-muted text-[0.875rem] px-2 py-1 cursor-pointer hover:text-primary-two transition-colors"
            >
              Close
            </button>
          </div>

          {/* Quick prompts */}
          <div className="flex gap-[6px] px-[14px] py-[10px] flex-wrap">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp.label}
                type="button"
                onClick={() => sendMessage(qp.prompt)}
                className="px-[10px] py-1 rounded-full text-[0.75rem] bg-[var(--glass)] border border-[var(--soft-line)] text-muted cursor-pointer hover:text-primary-two hover:border-primary-three/30 transition-colors"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {/* Message feed */}
          <div
            ref={feedRef}
            className="flex-1 overflow-y-auto px-[14px] pb-[10px] flex flex-col gap-2 max-h-[300px]"
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "px-3 py-[10px] rounded-[10px] text-[0.875rem] max-w-[88%]",
                  msg.role === "lumy"
                    ? "bg-[var(--glass)] border border-[var(--soft-line)] self-start"
                    : "bg-[var(--green-glass)] border border-primary-three/[0.2] self-end"
                )}
              >
                {msg.content}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
            className="flex gap-2 px-[14px] py-[10px] border-t border-[var(--soft-line)]"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this audit"
              className="flex-1 bg-[var(--glass-strong)] border border-[var(--soft-line)] rounded-lg px-3 py-2 text-primary-two text-[0.875rem] outline-none focus:border-primary-three/40 transition-colors"
            />
            <button
              type="submit"
              className="px-[14px] py-2 rounded-lg bg-primary-three text-surface font-[600] text-[0.8125rem] cursor-pointer hover:bg-primary-three/90 transition-colors"
            >
              Send
            </button>
          </form>
        </aside>
      )}

      {/* Toggle button */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="floating-chat-panel"
        className="px-5 py-[10px] rounded-full bg-primary-three text-surface font-[600] text-[0.875rem] border-0 shadow-[0_4px_20px_rgba(134,255,29,0.35)] cursor-pointer hover:bg-primary-three/90 hover:-translate-y-px transition-all"
      >
        Ask Lumy
      </button>
    </div>
  );
}
