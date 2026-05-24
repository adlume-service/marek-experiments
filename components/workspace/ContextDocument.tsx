"use client";

import { useState, useEffect } from "react";

interface Question {
  id: string;
  label: string;
  question: string;
  status: "confirmed" | "inferred" | "missing";
  answer: string;
  inferred_answer: string;
  evidence: { source: string; text: string }[];
}

interface Completion {
  total: number;
  answered: number;
  confirmed: number;
  missing: number;
}

const DEFAULT_QUESTIONS: Question[] = [
  { id: "offer",              label: "Offer",          question: "What does this company sell?",                                               status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "persona",            label: "Persona",        question: "Who is the primary customer?",                                              status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "usp",                label: "USP",            question: "Why should that customer choose this company?",                             status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "primary_conversion", label: "Conversion",     question: "What is the primary conversion event?",                                    status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "meta_event_mapping", label: "Event mapping",  question: "Which ad-platform event most likely represents the primary business conversion?", status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "pricing_model",      label: "Pricing",        question: "What pricing, trial, or commercial model is visible?",                     status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "market",             label: "Market",         question: "Which geography or segment appears targeted?",                             status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "active_channels",    label: "Channels",       question: "Which acquisition channels are active or connected?",                      status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "budget",             label: "Budget",         question: "What paid-media budget or spend is visible?",                              status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "campaign_focus",     label: "Campaign focus", question: "What campaign objective or message is being pushed?",                      status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "tracking_stack",     label: "Tracking",       question: "Which tracking and analytics sources are visible?",                        status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "proof",              label: "Proof",          question: "What proof, guarantees, or trust signals are visible?",                    status: "missing", answer: "", inferred_answer: "", evidence: [] },
  { id: "constraints",        label: "Constraints",    question: "What should Lumy avoid changing without separate approval?",               status: "missing", answer: "", inferred_answer: "", evidence: [] },
];

export default function ContextDocument() {
  const [questions, setQuestions] = useState<Question[]>(DEFAULT_QUESTIONS);
  const [completion, setCompletion] = useState<Completion>({ total: 13, answered: 0, confirmed: 0, missing: 13 });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/context")
      .then((r) => r.json())
      .then((data: { answers?: Record<string, string> }) => {
        const savedAnswers = data?.answers ?? {};
        const loaded = DEFAULT_QUESTIONS.map((q) => {
          const userAnswer = String(savedAnswers[q.id] ?? "").trim();
          const status: Question["status"] = userAnswer ? "confirmed" : "missing";
          return { ...q, answer: userAnswer, status };
        });
        setQuestions(loaded);
        setCompletion(recalcCompletion(loaded));
      })
      .catch(() => {});
  }, []);

  function handleChange(id: string, value: string) {
    setSaved(false);
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const newStatus = value.trim()
          ? "confirmed"
          : q.inferred_answer
          ? "inferred"
          : "missing";
        return { ...q, answer: value, status: newStatus };
      }),
    );
  }

  function recalcCompletion(qs: Question[]): Completion {
    return {
      total: qs.length,
      answered: qs.filter((q) => q.status !== "missing").length,
      confirmed: qs.filter((q) => q.status === "confirmed").length,
      missing: qs.filter((q) => q.status === "missing").length,
    };
  }

  async function handleSave() {
    setSaving(true);
    const answers: Record<string, string> = {};
    questions.forEach((q) => {
      if (q.answer.trim()) answers[q.id] = q.answer.trim();
    });
    try {
      await fetch("/api/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const updated = questions.map((q) => ({
        ...q,
        status: q.answer.trim()
          ? ("confirmed" as const)
          : q.inferred_answer
          ? ("inferred" as const)
          : ("missing" as const),
      }));
      setQuestions(updated);
      setCompletion(recalcCompletion(updated));
      setSaved(true);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="company-context-panel">
      <div className="company-context-summary">
        <strong>
          {completion.answered}/{completion.total} answered
        </strong>
        <span>
          {completion.confirmed} confirmed · {completion.missing} missing
        </span>
      </div>

      <div className="company-context-grid">
        {questions.map((q) => (
          <div
            key={q.id}
            className={`company-question-card ${q.status}`}
            data-question-id={q.id}
          >
            <div className="company-question-head">
              <span>{q.label}</span>
              <em data-state={q.status}>
                {q.status === "confirmed" ? "Confirmed" : q.status === "inferred" ? "Inferred" : "Missing"}
              </em>
            </div>

            <strong>{q.question}</strong>

            <textarea
              value={q.answer}
              placeholder={q.status === "missing" ? "Needs client input." : q.inferred_answer}
              onChange={(e) => handleChange(q.id, e.target.value)}
            />

            {q.evidence.length > 0 && (
              <p className="company-question-evidence">
                {q.evidence.map((ev) => `${ev.source}: ${ev.text}`).join(" · ")}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="company-context-actions">
        <span>Changes are local until saved.</span>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            minHeight: 40,
            padding: "0 20px",
            border: "1px solid rgba(134,255,29,0.3)",
            borderRadius: 999,
            background: saved ? "rgba(134,255,29,0.15)" : "rgba(134,255,29,0.08)",
            color: saved ? "var(--chartreuse)" : "var(--white)",
            fontSize: 13,
            fontWeight: 900,
            cursor: saving ? "default" : "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save context"}
        </button>
      </div>
    </div>
  );
}
