"use client";

import { useState } from "react";
import type { AuditTask, BoardStatus } from "@/lib/types";

interface Props {
  task: AuditTask;
  auditId: string;
  onClose: () => void;
  onStatusChange: (taskId: string, status: BoardStatus) => void;
}

export default function TaskModal({ task, auditId, onClose, onStatusChange }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleAction(action: "start" | "finish" | "block" | "approve") {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit_id: auditId, task_id: task.id, action }),
      });
      const json = (await res.json()) as { board_status?: BoardStatus };
      if (json.board_status) onStatusChange(task.id, json.board_status);
    } finally {
      setLoading(false);
      onClose();
    }
  }

  return (
    <div className="task-modal-overlay" onClick={onClose}>
      <div className="task-modal" onClick={(e) => e.stopPropagation()}>
        <div className="task-modal-head">
          <h2>{task.title}</h2>
          <button
            type="button"
            className="task-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <dl>
          <div>
            <dt>Why</dt>
            <dd>{task.why}</dd>
          </div>
          <div>
            <dt>Outcome</dt>
            <dd>{task.outcome}</dd>
          </div>
          <div>
            <dt>Effort</dt>
            <dd>{task.effort}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{task.type}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{task.board_status.replace("_", " ")}</dd>
          </div>
        </dl>

        <div className="approval-gate">
          {task.board_status === "to_do" && (
            <button type="button" className="btn-approve" disabled={loading} onClick={() => handleAction("start")}>
              Start task
            </button>
          )}
          {task.board_status === "in_progress" && (
            <>
              <button type="button" className="btn-done" disabled={loading} onClick={() => handleAction("finish")}>
                Mark done
              </button>
              <button type="button" className="btn-block" disabled={loading} onClick={() => handleAction("block")}>
                Block
              </button>
            </>
          )}
          {task.board_status === "needs_action" && (
            <button type="button" className="btn-approve" disabled={loading} onClick={() => handleAction("approve")}>
              Approve &amp; resume
            </button>
          )}
          {task.board_status === "done" && (
            <button type="button" className="btn-block" disabled={loading} onClick={() => handleAction("start")}>
              Re-open
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
