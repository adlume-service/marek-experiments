type AdsProviderStrategy = "auto" | "mock" | "pipedream" | "pipeboard" | "adweave" | "flyweel" | "direct" | "snapshot";

const PROVIDER_STRATEGIES = new Set<AdsProviderStrategy>([
  "auto", "mock", "pipedream", "pipeboard", "adweave", "flyweel", "direct", "snapshot",
]);

function cleanString(value: unknown, fallback = ""): string {
  const cleaned = String(value ?? "").trim();
  return cleaned || fallback;
}

export function requestedAdsProvider(env: NodeJS.ProcessEnv = process.env): AdsProviderStrategy {
  const requested = cleanString(env.LUMY_ADS_PROVIDER, "auto").toLowerCase() as AdsProviderStrategy;
  return PROVIDER_STRATEGIES.has(requested) ? requested : "auto";
}

export function adsProviderOrder(env: NodeJS.ProcessEnv = process.env): AdsProviderStrategy[] {
  const requested = requestedAdsProvider(env);
  if (requested === "mock")      return ["mock"];
  if (requested === "pipedream") return ["pipedream"];
  if (requested === "pipeboard") return ["pipeboard"];
  if (requested === "adweave")   return ["adweave"];
  if (requested === "flyweel")   return ["flyweel"];
  if (requested === "direct")    return ["direct"];
  if (requested === "snapshot")  return ["snapshot"];
  return ["pipeboard", "pipedream", "adweave", "flyweel", "direct", "snapshot"];
}

export function isForcedAdsProvider(env: NodeJS.ProcessEnv = process.env): boolean {
  return requestedAdsProvider(env) !== "auto";
}

export interface AdsProviderStatus {
  requested: AdsProviderStrategy;
  order: AdsProviderStrategy[];
  forced: boolean;
}

export function adsProviderStatus(env: NodeJS.ProcessEnv = process.env): AdsProviderStatus {
  return {
    requested: requestedAdsProvider(env),
    order: adsProviderOrder(env),
    forced: isForcedAdsProvider(env),
  };
}
