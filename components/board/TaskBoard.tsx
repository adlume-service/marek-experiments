"use client";

import { useState } from "react";
import type { AuditTask, BoardStatus } from "@/lib/types";
import TaskCard from "./TaskCard";
import TaskModal from "./TaskModal";

const COLUMNS: { status: BoardStatus; label: string }[] = [
  { status: "to_do",        label: "To Do" },
  { status: "in_progress",  label: "In Progress" },
  { status: "needs_action", label: "Needs Action" },
  { status: "done",         label: "Done" },
];

interface Props {
  tasks: AuditTask[];
  auditId: string;
}

export default function TaskBoard({ tasks: initialTasks, auditId }: Props) {
  const [tasks, setTasks] = useState<AuditTask[]>(initialTasks);
  const [activeTask, setActiveTask] = useState<AuditTask | null>(null);

  function handleStatusChange(taskId: string, newStatus: BoardStatus) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, board_status: newStatus } : t))
    );
  }

  return (
    <>
      <div className="task-board">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.board_status === col.status);
          return (
            <div key={col.status} className="task-column">
              <div className="task-column-head">
                <strong>{col.label}</strong>
                <em>{colTasks.length}</em>
              </div>
              {colTasks.map((task) => (
                <TaskCard key={task.id} task={task} onClick={() => setActiveTask(task)} />
              ))}
              {colTasks.length === 0 && (
                <p style={{ color: "var(--muted)", fontSize: "13px", textAlign: "center", padding: "20px 0" }}>
                  Empty
                </p>
              )}
            </div>
          );
        })}
      </div>

      {activeTask && (
        <TaskModal
          task={activeTask}
          auditId={auditId}
          onClose={() => setActiveTask(null)}
          onStatusChange={(id, status) => {
            handleStatusChange(id, status);
            setActiveTask((prev) => (prev?.id === id ? { ...prev, board_status: status } : prev));
          }}
        />
      )}
    </>
  );
}
