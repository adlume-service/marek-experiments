import { NextResponse } from "next/server";
import type { IntegrationStatus } from "@/lib/types";

export async function GET() {
  const status: IntegrationStatus = {
    website: { readable: true },
    google_ads: { connected: false, readable: false },
    meta_ads: { connected: false, readable: false },
    slack: { connected: false },
    full_audit_ready: false,
  };
  return NextResponse.json(status);
}
