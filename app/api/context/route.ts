import { NextRequest, NextResponse } from "next/server";
import { readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import type { CompanyContext } from "@/lib/types";

const STATE_DIR = path.join(process.cwd(), "demo", "state");
const CONTEXT_FILE = path.join(STATE_DIR, "company_context.json");

async function ensureDir() {
  if (!existsSync(STATE_DIR)) await mkdir(STATE_DIR, { recursive: true });
}

export async function GET() {
  try {
    await ensureDir();
    if (!existsSync(CONTEXT_FILE)) {
      return NextResponse.json({} as CompanyContext);
    }
    const raw = await readFile(CONTEXT_FILE, "utf-8");
    return NextResponse.json(JSON.parse(raw) as CompanyContext);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CompanyContext;
    await ensureDir();
    await writeFile(CONTEXT_FILE, JSON.stringify(body, null, 2), "utf-8");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
