import { NextRequest, NextResponse } from "next/server";
import { loadAudit, saveAudit } from "@/lib/storage";
import type { BoardStatus } from "@/lib/types";

const VALID_STATUSES: BoardStatus[] = ["to_do", "in_progress", "needs_action", "done"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      audit_id?: string;
      task_id?: string;
      action?: "start" | "finish" | "block" | "approve";
    };

    const { audit_id, task_id, action } = body;
    if (!audit_id || !task_id || !action) {
      return NextResponse.json({ error: "audit_id, task_id, and action are required" }, { status: 400 });
    }

    const audit = await loadAudit(audit_id);
    if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

    const task = audit.tasks.find((t) => t.id === task_id);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const next: Record<string, BoardStatus> = {
      start: "in_progress",
      finish: "done",
      block: "needs_action",
      approve: "in_progress",
    };

    const newStatus = next[action];
    if (!newStatus || !VALID_STATUSES.includes(newStatus)) {
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }

    task.board_status = newStatus;
    await saveAudit(audit);

    return NextResponse.json({ ok: true, task_id, board_status: newStatus });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
