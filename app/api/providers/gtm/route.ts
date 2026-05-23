import { NextRequest, NextResponse } from "next/server";
import { executeGtmAction, listGtmCapabilities } from "@/lib/providers/gtm";
import type { GtmRequest } from "@/lib/providers/gtm";

export async function GET() {
  return NextResponse.json({ capabilities: listGtmCapabilities() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GtmRequest;
    const result = await executeGtmAction(body);
    const status = result.ok ? 200 : result.requires_approval ? 202 : 400;
    return NextResponse.json(result, { status });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
