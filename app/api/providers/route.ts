import { NextResponse } from "next/server";
import { providerExecutionStackStatus, listProviderExecutionActions } from "@/lib/providers/registry";
import { adsProviderStatus } from "@/lib/providers/ads-provider";

export async function GET() {
  try {
    const status = providerExecutionStackStatus();
    const actions = listProviderExecutionActions();
    const ads_provider = adsProviderStatus(process.env);
    return NextResponse.json({ status, actions, ads_provider });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
