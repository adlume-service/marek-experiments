import { readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import type { AuditResult } from "./types";

const STATE_DIR = path.join(process.cwd(), "demo", "state");
const AUDITS_DIR = path.join(STATE_DIR, "audits");

async function ensureDir(dir: string) {
  if (!existsSync(dir)) await mkdir(dir, { recursive: true });
}

export async function saveAudit(audit: AuditResult): Promise<void> {
  await ensureDir(AUDITS_DIR);
  const file = path.join(AUDITS_DIR, `${audit.audit_id}.json`);
  await writeFile(file, JSON.stringify(audit, null, 2), "utf-8");
  const latestFile = path.join(STATE_DIR, "latest_audit.json");
  await writeFile(latestFile, JSON.stringify({ audit_id: audit.audit_id, url: audit.url }, null, 2), "utf-8");
}

export async function loadAudit(auditId: string): Promise<AuditResult | null> {
  const file = path.join(AUDITS_DIR, `${auditId}.json`);
  if (!existsSync(file)) return null;
  const raw = await readFile(file, "utf-8");
  return JSON.parse(raw) as AuditResult;
}

export async function loadLatestAuditId(): Promise<string | null> {
  const latestFile = path.join(STATE_DIR, "latest_audit.json");
  if (!existsSync(latestFile)) return null;
  const raw = await readFile(latestFile, "utf-8");
  const data = JSON.parse(raw) as { audit_id: string };
  return data.audit_id ?? null;
}
