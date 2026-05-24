import { NextRequest, NextResponse } from "next/server";
import { loadAudit, saveAudit } from "@/lib/storage";
import type { BoardStatus } from "@/lib/types";

const VALID_STATUSES: BoardStatus[] = ["to_do", "in_progress", "needs_action", "done"];

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      audit_id?: string;
      task_id?: string;
      board_status?: BoardStatus;
    };

    const { audit_id, task_id, board_status } = body;
    if (!audit_id || !task_id || !board_status) {
      return NextResponse.json({ error: "audit_id, task_id, and board_status are required" }, { status: 400 });
    }

    if (!VALID_STATUSES.includes(board_status)) {
      return NextResponse.json({ error: `Invalid board_status: ${board_status}` }, { status: 400 });
    }

    const audit = await loadAudit(audit_id);
    if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

    const task = audit.tasks.find((t) => t.id === task_id);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    task.board_status = board_status;
    await saveAudit(audit);

    return NextResponse.json({ ok: true, task_id, board_status });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
