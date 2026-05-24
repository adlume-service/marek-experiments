import type { AuditTask } from "@/lib/types";

interface Props {
  task: AuditTask;
  onClick: () => void;
}

export default function TaskCard({ task, onClick }: Props) {
  return (
    <article className="task-card" role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === "Enter" && onClick()}>
      <strong>{task.title}</strong>
      <p>{task.why}</p>
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
        <span className="task-type-badge">{task.type}</span>
        {task.effort && <span className="task-effort-badge">{task.effort}</span>}
      </div>
    </article>
  );
}
