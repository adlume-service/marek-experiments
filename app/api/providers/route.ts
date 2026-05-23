import { NextResponse } from "next/server";
import { providerExecutionStackStatus, listProviderExecutionActions } from "@/lib/providers/registry";

export async function GET() {
  try {
    const status = providerExecutionStackStatus();
    const actions = listProviderExecutionActions();
    return NextResponse.json({ status, actions });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
