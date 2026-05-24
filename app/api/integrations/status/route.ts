import { NextResponse } from "next/server";
import type { IntegrationStatus } from "@/lib/types";
import { normalizeAdsIntegrationReadiness } from "@/lib/providers/integration-readiness";
import { adsProviderStatus } from "@/lib/providers/ads-provider";

export async function GET() {
  const ads = normalizeAdsIntegrationReadiness();
  const adsProvider = adsProviderStatus(process.env);

  const googleReadiness = ads.providers["google_ads"];
  const metaReadiness = ads.providers["meta_ads"];

  const status: IntegrationStatus = {
    website: { readable: true },
    google_ads: {
      connected: googleReadiness?.connected ?? false,
      readable: googleReadiness?.readable ?? false,
    },
    meta_ads: {
      connected: metaReadiness?.connected ?? false,
      readable: metaReadiness?.readable ?? false,
    },
    slack: { connected: false },
    full_audit_ready: ads.full_audit_ready,
  };

  return NextResponse.json({
    ...status,
    ads_readiness: ads,
    ads_provider: adsProvider,
    generated_at: new Date().toISOString(),
  });
}
