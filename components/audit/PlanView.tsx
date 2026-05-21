"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AuditTask } from "@/lib/types";

interface Props {
  tasks: AuditTask[];
  auditId: string;
}

const WORKFLOW = [
  { n: "01", title: "Select",  desc: "Choose the checks Lumy should work on." },
  { n: "02", title: "Approve", desc: "Create safe tasks and local artifacts." },
  { n: "03", title: "Prepare", desc: "Lumy drafts checklists and follow-up work." },
  { n: "04", title: "Review",  desc: "You decide what gets marked done or blocked." },
];

export default function PlanView({ tasks, auditId: _auditId }: Props) {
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
    <div className="flex flex-col gap-4">
      {/* Workflow strip */}
      <div className="grid gap-[10px]" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
        {WORKFLOW.map((step, i) => (
          <div
            key={step.n}
            className={cn(
              "min-w-0 p-3 border rounded-xl",
              i === (approved ? 3 : 0)
                ? "border-primary-three/[0.28] bg-primary-three/[0.065]"
                : "border-white/[0.1] bg-white/[0.035]"
            )}
          >
            <span className="block min-w-0 overflow-wrap-anywhere text-primary-three text-[11px] font-[900]">{step.n}</span>
            <strong className="block min-w-0 overflow-wrap-anywhere mt-[5px] text-primary-two text-[14px] leading-[1.1]">{step.title}</strong>
            <p className="m-0 mt-[5px] min-w-0 overflow-wrap-anywhere text-muted text-[12px] leading-[1.35]">{step.desc}</p>
          </div>
        ))}
      </div>

      {/* Task list */}
      <div className="flex flex-col gap-2">
        {tasks.length === 0 ? (
          <p className="text-muted-2 text-[0.875rem]">No tasks generated — all checks passed.</p>
        ) : (
          tasks.map((task, i) => {
            const isSelected = selected.has(task.id);
            return (
              <details
                key={task.id}
                open={i === 0}
                className={cn(
                  "rounded-xl overflow-hidden transition-colors",
                  isSelected
                    ? "bg-[var(--green-glass)] border border-primary-three/[0.3]"
                    : "bg-[var(--glass)] border border-[var(--soft-line)]"
                )}
              >
                <summary className="flex items-center gap-3 px-4 py-[14px] cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(task.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 flex-shrink-0 cursor-pointer accent-primary-three"
                  />
                  <span className="text-[0.6875rem] font-[600] px-2 py-[2px] rounded-[6px] bg-primary-three/[0.12] text-primary-three flex-shrink-0">
                    {task.id}
                  </span>
                  <div className="flex-1 min-w-0">
                    <strong className="block text-[0.875rem]">{task.title}</strong>
                  </div>
                  <span className="text-[0.75rem] text-muted-2 flex-shrink-0">{task.effort}</span>
                </summary>
                <div className="px-4 pb-[14px] border-t border-[var(--soft-line)]">
                  <p className="mt-[10px] mb-1 text-[0.8125rem] text-muted">
                    <strong className="text-muted">Why: </strong>{task.why}
                  </p>
                  <p className="m-0 text-[0.8125rem] text-muted">
                    <strong className="text-muted">Outcome: </strong>{task.outcome}
                  </p>
                </div>
              </details>
            );
          })
        )}
      </div>

      {/* Approval gate */}
      {!approved ? (
        <div className="flex justify-between items-center gap-4 p-4 border border-[var(--line)] rounded-xl bg-[var(--glass-strong)] backdrop-blur-[16px]">
          <div>
            <span className="text-[0.6875rem] uppercase tracking-[0.06em] text-muted-2">Approval gate</span>
            <strong className="block mt-[2px]">
              {selectedTasks.length === 0
                ? "Select fixes to approve"
                : `Approve ${selectedTasks.length} fix${selectedTasks.length === 1 ? "" : "es"}`}
            </strong>
            <p className="mt-[2px] mb-0 text-[0.8125rem] text-muted">
              Creates a task board and local artifacts. No ad account writes.
            </p>
          </div>
          <button
            onClick={handleApprove}
            disabled={selectedTasks.length === 0 || approving}
            className={cn(
              "flex-shrink-0 px-5 py-[10px] rounded-lg text-[0.875rem] font-[600] border-0 transition-colors",
              selectedTasks.length > 0
                ? "bg-primary-three text-surface cursor-pointer hover:bg-primary-three/90"
                : "bg-[var(--glass)] text-muted-2 cursor-not-allowed"
            )}
          >
            {approving ? "Approving…" : "Approve fixes"}
          </button>
        </div>
      ) : (
        <div className="p-4 border border-primary-three/[0.3] rounded-xl bg-[var(--green-glass)] text-center">
          <strong className="text-primary-three">Plan approved</strong>
          <p className="mt-1 mb-0 text-[0.8125rem] text-muted">
            {selectedTasks.length} task{selectedTasks.length === 1 ? "" : "s"} queued. No ad account changes made.
          </p>
        </div>
      )}
    </div>
  );
}
