import { NextRequest, NextResponse } from "next/server";
import { runHeuristicAudit } from "@/lib/audit";
import { saveAudit } from "@/lib/storage";

export async function POST(request: NextRequest) {
  let url: string;
  try {
    const body = await request.json() as { url?: string };
    url = body.url?.trim() ?? "";
    new URL(url); // validate
  } catch {
    return NextResponse.json({ error: "Invalid or missing URL" }, { status: 400 });
  }

  const audit = await runHeuristicAudit(url);
  await saveAudit(audit);

  return NextResponse.json({ audit_id: audit.audit_id, url: audit.url, overall_score: audit.overall_score });
}
