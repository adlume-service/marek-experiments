const PROVIDER_STRATEGIES = new Set(["auto", "mock", "pipedream", "pipeboard", "adweave", "flyweel", "direct", "snapshot"]);

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

export function requestedAdsProvider(env = process.env) {
  const requested = cleanString(env.LUMY_ADS_PROVIDER, "auto").toLowerCase();
  return PROVIDER_STRATEGIES.has(requested) ? requested : "auto";
}

export function adsProviderOrder(env = process.env) {
  const requested = requestedAdsProvider(env);
  if (requested === "mock") return ["mock"];
  if (requested === "pipedream") return ["pipedream"];
  if (requested === "pipeboard") return ["pipeboard"];
  if (requested === "adweave") return ["adweave"];
  if (requested === "flyweel") return ["flyweel"];
  if (requested === "direct") return ["direct"];
  if (requested === "snapshot") return ["snapshot"];
  return ["pipeboard", "pipedream", "adweave", "flyweel", "direct", "snapshot"];
}

export function isForcedAdsProvider(env = process.env) {
  return requestedAdsProvider(env) !== "auto";
}

export function adsProviderStatus(env = process.env) {
  return {
    requested: requestedAdsProvider(env),
    order: adsProviderOrder(env),
    forced: isForcedAdsProvider(env),
  };
}
