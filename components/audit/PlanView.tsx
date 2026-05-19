"use client";

import { useState } from "react";
import type { AuditTask } from "@/lib/types";

interface Props {
  tasks: AuditTask[];
  auditId: string;
}

const WORKFLOW = [
  { n: "01", title: "Select", desc: "Choose the checks Lumy should work on." },
  { n: "02", title: "Approve", desc: "Create safe tasks and local artifacts." },
  { n: "03", title: "Prepare", desc: "Lumy drafts checklists and follow-up work." },
  { n: "04", title: "Review", desc: "You decide what gets marked done or blocked." },
];

export default function PlanView({ tasks, auditId }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(tasks.map((t) => t.id)));
  const [approved, setApproved] = useState(false);
  const [approving, setApproving] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleApprove() {
    setApproving(true);
    await new Promise((r) => setTimeout(r, 800));
    setApproved(true);
    setApproving(false);
  }

  const selectedTasks = tasks.filter((t) => selected.has(t.id));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Workflow strip */}
      <div style={{ display: "flex", gap: 8 }}>
        {WORKFLOW.map((step, i) => (
          <div
            key={step.n}
            className={`workflow-step${i === (approved ? 3 : 0) ? " active" : ""}`}
          >
            <span style={{ fontSize: "0.6875rem", color: "var(--muted-2)", display: "block", marginBottom: 4 }}>{step.n}</span>
            <strong style={{ fontSize: "0.8125rem", display: "block", marginBottom: 4 }}>{step.title}</strong>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--muted)" }}>{step.desc}</p>
          </div>
        ))}
      </div>

      {/* Task list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {tasks.length === 0 ? (
          <p style={{ color: "var(--muted-2)", fontSize: "0.875rem" }}>No tasks generated — all checks passed.</p>
        ) : (
          tasks.map((task, i) => {
            const isSelected = selected.has(task.id);
            return (
              <details
                key={task.id}
                open={i === 0}
                style={{
                  background: isSelected ? "var(--green-glass)" : "var(--glass)",
                  border: `1px solid ${isSelected ? "rgba(134,255,29,0.3)" : "var(--soft-line)"}`,
                  borderRadius: 12,
                  overflow: "hidden",
                  transition: "border-color 0.15s",
                }}
              >
                <summary
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "14px 16px",
                    cursor: "pointer",
                    listStyle: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(task.id)}
                    onClick={(e) => e.stopPropagation()}
                    style={{ accentColor: "var(--chartreuse)", width: 16, height: 16, flexShrink: 0, cursor: "pointer" }}
                  />
                  <span
                    style={{
                      fontSize: "0.6875rem",
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: 6,
                      background: "rgba(134,255,29,0.12)",
                      color: "var(--chartreuse)",
                      flexShrink: 0,
                    }}
                  >
                    {task.id}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: "0.875rem", display: "block" }}>{task.title}</strong>
                  </div>
                  <span style={{ fontSize: "0.75rem", color: "var(--muted-2)", flexShrink: 0 }}>{task.effort}</span>
                </summary>
                <div style={{ padding: "0 16px 14px 16px", borderTop: "1px solid var(--soft-line)" }}>
                  <p style={{ margin: "10px 0 4px", fontSize: "0.8125rem", color: "var(--muted)" }}>
                    <strong style={{ color: "var(--muted)" }}>Why: </strong>{task.why}
                  </p>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--muted)" }}>
                    <strong style={{ color: "var(--muted)" }}>Outcome: </strong>{task.outcome}
                  </p>
                </div>
              </details>
            );
          })
        )}
      </div>

      {/* Approval gate */}
      {!approved ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "16px",
            background: "var(--glass-strong)",
            border: "1px solid var(--line)",
            borderRadius: 12,
          }}
        >
          <div>
            <span style={{ fontSize: "0.6875rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-2)" }}>
              Approval gate
            </span>
            <strong style={{ display: "block", marginTop: 2 }}>
              {selectedTasks.length === 0 ? "Select fixes to approve" : `Approve ${selectedTasks.length} fix${selectedTasks.length === 1 ? "" : "es"}`}
            </strong>
            <p style={{ margin: "2px 0 0", fontSize: "0.8125rem", color: "var(--muted)" }}>
              Creates a task board and local artifacts. No ad account writes.
            </p>
          </div>
          <button
            onClick={handleApprove}
            disabled={selectedTasks.length === 0 || approving}
            style={{
              padding: "10px 20px",
              borderRadius: 8,
              background: selectedTasks.length > 0 ? "var(--chartreuse)" : "var(--glass)",
              color: selectedTasks.length > 0 ? "#111" : "var(--muted-2)",
              fontWeight: 600,
              fontSize: "0.875rem",
              border: "none",
              cursor: selectedTasks.length > 0 ? "pointer" : "not-allowed",
              transition: "background 0.15s",
              flexShrink: 0,
            }}
          >
            {approving ? "Approving…" : "Approve fixes"}
          </button>
        </div>
      ) : (
        <div
          style={{
            padding: "16px",
            background: "var(--green-glass)",
            border: "1px solid rgba(134,255,29,0.3)",
            borderRadius: 12,
            textAlign: "center",
          }}
        >
          <strong style={{ color: "var(--chartreuse)" }}>Plan approved</strong>
          <p style={{ margin: "4px 0 0", fontSize: "0.8125rem", color: "var(--muted)" }}>
            {selectedTasks.length} task{selectedTasks.length === 1 ? "" : "s"} queued. No ad account changes made.
          </p>
        </div>
      )}
    </div>
  );
}
