import { readFile } from "node:fs/promises";
import { adsProviderOrder, adsProviderStatus, isForcedAdsProvider } from "./ads-provider.mjs";
import { fetchAdweavePaidAdsSnapshots, hasAdweaveClient } from "./adweave-meta-readonly.mjs";
import { fetchFlyweelPaidAdsSnapshots, hasFlyweelClient } from "./flyweel-readonly.mjs";
import { fetchPipeboardPaidAdsSnapshots, hasPipeboardClient, hasPipeboardGoogleClient } from "./pipeboard-ads-readonly.mjs";
import { fetchPipedreamPaidAdsSnapshots, hasPipedreamAdsClient } from "./pipedream-ads-readonly.mjs";
import {
  fetchGoogleAdsSnapshot,
  fetchMetaAdsSnapshot,
  hasGoogleAdsLiveConfig,
  hasMetaAdsLiveConfig,
} from "./live-ads-readonly.mjs";

const SOURCE_CONFIG = {
  "Google Ads": {
    envPath: "LUMY_GOOGLE_ADS_SNAPSHOT_PATH",
    adapter: "google_ads_manual_snapshot",
    liveAdapter: "google_ads_api_readonly",
    flyweelAdapter: "flyweel_mcp_ads_readonly",
    pipeboardAdapter: "pipeboard_mcp_google_ads_readonly",
    pipedreamAdapter: "pipedream_connect_proxy_readonly",
    scopes: ["https://www.googleapis.com/auth/adwords"],
    scopeNote: "Google Ads API uses a broad adwords OAuth scope plus developer token; live access needs approval.",
  },
  "Meta Ads": {
    envPath: "LUMY_META_ADS_SNAPSHOT_PATH",
    adapter: "meta_ads_manual_snapshot",
    liveAdapter: "meta_marketing_api_readonly",
    adweaveAdapter: "adweave_mcp_meta_ads_readonly",
    pipeboardAdapter: "pipeboard_mcp_meta_ads_readonly",
    flyweelAdapter: "flyweel_mcp_ads_readonly",
    pipedreamAdapter: "pipedream_connect_proxy_readonly",
    scopes: ["ads_read", "read_insights"],
    scopeNote: "Meta Marketing API permissions must be verified before live OAuth; manual snapshot has no token.",
  },
  GA4: {
    envPath: "LUMY_GA4_SNAPSHOT_PATH",
    adapter: "ga4_manual_snapshot",
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
    scopeNote: "GA4 is supporting measurement proof, not the first business data source.",
  },
};

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function firstNumber(object, keys) {
  for (const key of keys) {
    const value = numberOrNull(object?.[key]);
    if (value !== null) return value;
  }
  return null;
}

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function cleanRows(rows, labelKeys, metricKeys, limit = 5) {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      const label = cleanString(labelKeys.map((key) => row?.[key]).find(Boolean));
      if (!label) return null;
      const item = { label };
      for (const [outputKey, sourceKeys] of Object.entries(metricKeys)) {
        item[outputKey] = firstNumber(row, sourceKeys);
      }
      return item;
    })
    .filter(Boolean)
    .slice(0, limit);
}

function readDateRange(snapshot = {}) {
  const dateRange = snapshot.date_range || {};
  const startDate = cleanString(dateRange.start_date || snapshot.start_date || dateRange.since);
  const endDate = cleanString(dateRange.end_date || snapshot.end_date || dateRange.until);
  const preset = cleanString(dateRange.preset || snapshot.date_preset);
  return { startDate, endDate, preset };
}

function cleanBreakdown(value) {
  if (!value || typeof value !== "object") return null;
  const output = {};
  for (const [key, raw] of Object.entries(value)) {
    const numeric = numberOrNull(raw);
    if (numeric !== null) output[key] = numeric;
  }
  return Object.keys(output).length ? output : null;
}

function objectiveSummary(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      objective: cleanString(item?.objective),
      campaign_count: numberOrNull(item?.campaign_count),
    }))
    .filter((item) => item.objective);
}

function periodText(startDate, endDate, preset = "") {
  if (startDate && endDate) return ` from ${startDate} to ${endDate}`;
  if (preset) return ` for ${preset.replace(/_/g, " ")}`;
  return "";
}

export function summarizePaidAdsSnapshot(provider, snapshot = {}, options = {}) {
  const config = SOURCE_CONFIG[provider];
  const metrics = snapshot.metrics || {};
  const insights = snapshot.insights && typeof snapshot.insights === "object" ? snapshot.insights : {};
  const { startDate, endDate, preset } = readDateRange(snapshot);
  const sourceLabel = cleanString(options.sourceLabel, `${provider} manual snapshot`);
  const conversionNeedsValidation = Boolean(options.conversionNeedsValidation);
  const conversionConfidence = cleanString(options.conversionConfidence, conversionNeedsValidation ? "low" : "medium");
  const conversionBreakdown = cleanBreakdown(snapshot.conversion_breakdown || metrics.conversion_breakdown);
  const objectives = objectiveSummary(snapshot.objective_summary);
  const accountScope = snapshot.account_scope && typeof snapshot.account_scope === "object" ? snapshot.account_scope : null;
  const accountId = cleanString(snapshot.account_id || snapshot.customer_id || snapshot.ad_account_id || snapshot.account);
  const currency = cleanString(snapshot.currency || metrics.currency);
  const spend = firstNumber(metrics, ["spend", "cost", "cost_micros"]);
  const impressions = firstNumber(metrics, ["impressions"]);
  const clicks = firstNumber(metrics, ["clicks"]);
  const conversions = firstNumber(metrics, ["conversions", "leads", "purchases", "results"]);
  const revenue = firstNumber(metrics, ["conversion_value", "revenue", "purchase_value", "value"]);
  const ctr = firstNumber(metrics, ["ctr"]);
  const cpc = firstNumber(metrics, ["cpc", "average_cpc"]);
  const cpa = firstNumber(metrics, ["cpa", "cost_per_conversion", "cost_per_result"]);
  const roas = firstNumber(metrics, ["roas", "return_on_ad_spend"]);
  const campaigns = cleanRows(
    snapshot.top_campaigns || snapshot.campaigns,
    ["campaign", "campaign_name", "name", "label"],
    {
      spend: ["spend", "cost"],
      conversions: ["conversions", "leads", "purchases", "results"],
      clicks: ["clicks"],
      impressions: ["impressions"],
      cpa: ["cpa", "cost_per_conversion", "cost_per_result"],
    }
  );

  const missingFields = [];
  if ((!startDate || !endDate) && !preset) missingFields.push("date_range.start_date/end_date");
  if (!accountId) missingFields.push("account_id");
  if (spend === null && impressions === null && clicks === null) missingFields.push("metrics.spend_or_clicks_or_impressions");
  if (conversions === null) missingFields.push("metrics.conversions_or_results");
  if (conversionNeedsValidation && conversions !== null) missingFields.push("meta_ads.conversion_mapping_validation");
  if (provider === "Meta Ads" && accountScope?.status === "mixed_accounts") missingFields.push("meta_ads.account_scope_validation");
  if (provider === "Meta Ads" && insights.fallback_used) missingFields.push("meta_ads.recent_insights_empty_used_fallback_time_range");
  if (!campaigns.length) missingFields.push("top_campaigns");

  const claims = [];
  const period = periodText(startDate, endDate, preset);
  const spendText = spend !== null ? `${spend}${currency ? ` ${currency}` : ""} spend` : null;
  const trafficParts = [spendText, clicks !== null ? `${clicks} clicks` : null, impressions !== null ? `${impressions} impressions` : null].filter(Boolean);
  if (trafficParts.length) {
    claims.push({
      source: sourceLabel,
      text: `${provider} reports ${trafficParts.join(", ")}${period}.`,
      confidence: "medium",
    });
  }
  if (conversions !== null) {
    const efficiencyParts = conversionNeedsValidation
      ? []
      : [cpa !== null ? `CPA ${cpa}${currency ? ` ${currency}` : ""}` : null, roas !== null ? `ROAS ${roas}` : null].filter(Boolean);
    const objectiveText = objectives[0]?.objective ? ` Objective: ${objectives[0].objective}.` : "";
    const breakdownText = conversionBreakdown && conversionNeedsValidation
      ? ` Provider event breakdown is present, but the business goal is not confirmed.`
      : "";
    claims.push({
      source: sourceLabel,
      text: conversionNeedsValidation
        ? `${provider} reports ${conversions} conversions/results${period}; conversion event mapping needs validation before CPA/ROAS budget decisions.${objectiveText}${breakdownText}`
        : `${provider} reports ${conversions} conversions/results${efficiencyParts.length ? ` with ${efficiencyParts.join(" and ")}` : ""}${period}.`,
      confidence: conversionConfidence,
    });
  }
  if (campaigns[0]) {
    const metric = campaigns[0].conversions ?? campaigns[0].clicks ?? campaigns[0].impressions ?? campaigns[0].spend;
    claims.push({
      source: sourceLabel,
      text: `${campaigns[0].label} is the top ${provider} campaign${metric !== null && metric !== undefined ? ` with ${metric} reported results/clicks/impressions/spend` : ""}.`,
      confidence: "low",
    });
  }

  return {
    provider,
    adapter: config.adapter,
    status: claims.length ? (missingFields.length ? "partial" : "available") : "invalid",
    read_only: true,
    scopes: config.scopes,
    scope_note: config.scopeNote,
    account_id: accountId || null,
    date_range: startDate || endDate || preset ? { start_date: startDate || null, end_date: endDate || null, preset: preset || null } : null,
    metrics: {
      spend,
      currency: currency || null,
      impressions,
      clicks,
      conversions,
      leads: firstNumber(metrics, ["leads"]),
      purchases: firstNumber(metrics, ["purchases"]),
      registration: firstNumber(metrics, ["registration"]),
      add_to_cart: firstNumber(metrics, ["add_to_cart"]),
      initiate_checkout: firstNumber(metrics, ["initiate_checkout"]),
      actions: firstNumber(metrics, ["actions"]),
      revenue,
      ctr,
      cpc,
      cpa,
      roas,
    },
    data_quality: {
      conversion_mapping: conversionNeedsValidation ? "needs_validation" : "not_flagged",
      account_scope: accountScope,
      objective_summary: objectives,
      conversion_breakdown: conversionBreakdown,
      efficiency_claims: conversionNeedsValidation ? "blocked_until_mapping_validated" : "allowed",
      notes: conversionNeedsValidation ? [
        cleanString(options.conversionValidationNote, "Validate which business event provider conversions represent before using CPA/ROAS for budget decisions."),
        insights.fallback_used
          ? `No rows were returned for ${cleanString(insights.requested_time_range, "the requested range")}; Lumy used ${cleanString(insights.resolved_time_range, "a fallback range")} as historical context.`
          : "",
      ].filter(Boolean) : [],
    },
    top_campaigns: campaigns,
    exported_at: cleanString(snapshot.exported_at) || null,
    claims,
    missing_fields: missingFields,
  };
}

export function summarizeGa4Snapshot(snapshot = {}) {
  const metrics = snapshot.metrics || {};
  const { startDate, endDate, preset } = readDateRange(snapshot);
  const propertyId = cleanString(snapshot.property_id || snapshot.property || snapshot.ga4_property_id);
  const activeUsers = firstNumber(metrics, ["active_users", "activeUsers", "users", "totalUsers"]);
  const sessions = firstNumber(metrics, ["sessions", "session_count"]);
  const keyEvents = firstNumber(metrics, ["key_events", "keyEvents", "conversions", "conversion_count"]);
  const topChannels = cleanRows(
    snapshot.top_channels || snapshot.channels,
    ["channel", "sessionDefaultChannelGroup", "default_channel_group", "label"],
    {
      sessions: ["sessions", "session_count"],
      key_events: ["key_events", "keyEvents", "conversions"],
      views: ["views", "screenPageViews"],
    }
  );
  const topPages = cleanRows(
    snapshot.top_pages || snapshot.pages,
    ["path", "pagePath", "page_path", "landingPage", "label"],
    {
      sessions: ["sessions", "session_count"],
      key_events: ["key_events", "keyEvents", "conversions"],
      views: ["views", "screenPageViews", "page_views"],
    }
  );

  const missingFields = [];
  if ((!startDate || !endDate) && !preset) missingFields.push("date_range.start_date/end_date");
  if (!propertyId) missingFields.push("property_id");
  if (activeUsers === null && sessions === null) missingFields.push("metrics.active_users_or_sessions");
  if (keyEvents === null) missingFields.push("metrics.key_events");
  if (!topChannels.length) missingFields.push("top_channels");
  if (!topPages.length) missingFields.push("top_pages");

  const claims = [];
  const period = periodText(startDate, endDate, preset);
  if (activeUsers !== null || sessions !== null) {
    const parts = [];
    if (activeUsers !== null) parts.push(`${activeUsers} active users`);
    if (sessions !== null) parts.push(`${sessions} sessions`);
    claims.push({
      source: "GA4 manual snapshot",
      text: `GA4 reports ${parts.join(" and ")}${period}.`,
      confidence: "medium",
    });
  }
  if (keyEvents !== null) {
    claims.push({
      source: "GA4 manual snapshot",
      text: `GA4 reports ${keyEvents} key events${period}.`,
      confidence: "medium",
    });
  }

  return {
    provider: "GA4",
    adapter: SOURCE_CONFIG.GA4.adapter,
    status: claims.length ? (missingFields.length ? "partial" : "available") : "invalid",
    read_only: true,
    scopes: SOURCE_CONFIG.GA4.scopes,
    scope_note: SOURCE_CONFIG.GA4.scopeNote,
    property_id: propertyId || null,
    date_range: startDate || endDate || preset ? { start_date: startDate || null, end_date: endDate || null, preset: preset || null } : null,
    metrics: {
      active_users: activeUsers,
      sessions,
      key_events: keyEvents,
    },
    top_channels: topChannels,
    top_pages: topPages,
    exported_at: cleanString(snapshot.exported_at) || null,
    claims,
    missing_fields: missingFields,
  };
}

async function loadSnapshot(provider, filePath) {
  const json = JSON.parse(await readFile(filePath, "utf8"));
  if (provider === "GA4") return summarizeGa4Snapshot(json);
  return summarizePaidAdsSnapshot(provider, json);
}

async function loadLiveSnapshot(provider, env, fetchImpl) {
  if (provider === "Google Ads") return summarizePaidAdsSnapshot(provider, await fetchGoogleAdsSnapshot(env, fetchImpl), {
    sourceLabel: "Google Ads API read-only",
  });
  if (provider === "Meta Ads") return summarizePaidAdsSnapshot(provider, await fetchMetaAdsSnapshot(env, fetchImpl), {
    sourceLabel: "Meta Marketing API read-only",
  });
  throw new Error(`${provider} live API adapter is not implemented yet`);
}

function hasLiveConfig(provider, env) {
  if (provider === "Google Ads") return hasGoogleAdsLiveConfig(env);
  if (provider === "Meta Ads") return hasMetaAdsLiveConfig(env);
  return false;
}

function isPaidAdsProvider(provider) {
  return provider === "Google Ads" || provider === "Meta Ads";
}

function missingProvider(provider, reason) {
  const config = SOURCE_CONFIG[provider] || {};
  return {
    provider,
    adapter: "not_configured",
    status: "requested_not_connected",
    read_only: true,
    scopes: config.scopes || [],
    scope_note: config.scopeNote || "",
    claims: [],
    missing_fields: [reason],
  };
}

function pipedreamMissingProvider(provider, reason) {
  const config = SOURCE_CONFIG[provider] || {};
  return {
    ...missingProvider(provider, reason),
    adapter: config.pipedreamAdapter || "pipedream_connect_proxy_readonly",
    source_type: "managed_oauth_proxy",
    scope_note: "Pipedream owns OAuth; Lumy reads through the Connect proxy for the current tester only.",
  };
}

function adweaveMissingProvider(provider, reason) {
  const config = SOURCE_CONFIG[provider] || {};
  return {
    ...missingProvider(provider, reason),
    adapter: config.adweaveAdapter || "adweave_mcp_meta_ads_readonly",
    source_type: "managed_mcp",
    scope_note: "AdWeave owns OAuth; Lumy uses an MCP read-only allowlist and blocks mutating tools.",
  };
}

function pipeboardMissingProvider(provider, reason) {
  const config = SOURCE_CONFIG[provider] || {};
  return {
    ...missingProvider(provider, reason),
    adapter: config.pipeboardAdapter || "pipeboard_mcp_meta_ads_readonly",
    source_type: "managed_mcp",
    scope_note: "Pipeboard owns OAuth; Lumy uses an MCP read-only allowlist and blocks mutating tools.",
  };
}

function mockHandoffProvider(provider) {
  const config = SOURCE_CONFIG[provider] || {};
  return {
    ...missingProvider(provider, "Real connector implementation is pending; Lumy is running the communication-first MVP on demo context."),
    adapter: "mock_ads_handoff",
    source_type: "mock_handoff",
    scopes: config.scopes || [],
    scope_note: "No external ad provider was called. Google Ads and Meta Ads are parked for product implementation handoff.",
  };
}

function hasAvailableProviderItem(items = [], provider) {
  return items.some((item) => item.provider === provider && ["available", "partial"].includes(item.status));
}

function combineStatus(items) {
  if (!items.length) return "not_requested";
  if (items.every((item) => item.status === "available")) return "available";
  if (items.some((item) => ["available", "partial", "invalid"].includes(item.status))) return "partial";
  return "requested_not_connected";
}

export async function collectProviderEvidence(auditOptions = {}, env = process.env, fetchImpl = globalThis.fetch) {
  const requested = auditOptions.mode === "full" ? auditOptions.marketing_sources || [] : [];
  const items = [];
  const handled = new Set();
  const strategy = adsProviderStatus(env);
  const order = adsProviderOrder(env);
  const providerClients = auditOptions.provider_clients || {};
  const selfServiceConnect = auditOptions.self_service_connect === true
    || cleanString(env.LUMY_CONNECT_AUTH_PROVIDER || env.LUMY_ADS_AUTH_PROVIDER).toLowerCase() === "pipedream";
  const directReadyProviders = new Set(
    requested.filter((provider) => order.includes("direct") && hasLiveConfig(provider, env))
  );
  const pipeboardReadyForMeta = order.includes("pipeboard") && hasPipeboardClient(providerClients);
  const pipeboardReadyForGoogle = order.includes("pipeboard") && hasPipeboardGoogleClient(providerClients);
  const adweaveReadyForMeta = order.includes("adweave") && hasAdweaveClient(providerClients);
  const flyweelReadyForMeta = order.includes("flyweel") && hasFlyweelClient(providerClients);

  if (order.includes("mock")) {
    for (const provider of requested.filter(isPaidAdsProvider)) {
      items.push(mockHandoffProvider(provider));
      handled.add(provider);
    }
  }

  if (order.includes("pipedream")) {
    const pipedreamRequested = requested
      .filter(isPaidAdsProvider)
      .filter((provider) => !directReadyProviders.has(provider))
      .filter((provider) => !(provider === "Google Ads" && pipeboardReadyForGoogle))
      .filter((provider) => !(provider === "Meta Ads" && pipeboardReadyForMeta));
    if (pipedreamRequested.length && hasPipedreamAdsClient(providerClients)) {
      try {
        const snapshots = await fetchPipedreamPaidAdsSnapshots(pipedreamRequested, env, providerClients);
        for (const provider of pipedreamRequested) {
          const config = SOURCE_CONFIG[provider];
          if (snapshots[provider]) {
            items.push({
              ...summarizePaidAdsSnapshot(provider, snapshots[provider], {
                sourceLabel: `${provider} via Pipedream Connect`,
                conversionNeedsValidation: provider === "Meta Ads",
                conversionConfidence: provider === "Meta Ads" ? "low" : "medium",
                conversionValidationNote: "Pipedream returned Meta conversion metrics, but the business event behind conversions must be validated before CPA/ROAS budget advice.",
              }),
              adapter: config.pipedreamAdapter,
              source_type: "managed_oauth_proxy",
              read_only: true,
            });
          } else if (provider === "Meta Ads") {
            if (!pipeboardReadyForMeta && !adweaveReadyForMeta && !flyweelReadyForMeta) {
              items.push(pipedreamMissingProvider(provider, "Pipedream Meta Ads read adapter is disabled until ads_read scope is validated"));
            }
          } else if (isForcedAdsProvider(env) || selfServiceConnect) {
            items.push(missingProvider(provider, `Pipedream Connect did not return data for ${provider}`));
          }
          const pipedreamShouldHandle = snapshots[provider]
            || isForcedAdsProvider(env)
            || (selfServiceConnect && provider !== "Meta Ads")
            || (provider === "Meta Ads" && !pipeboardReadyForMeta && !adweaveReadyForMeta && !flyweelReadyForMeta);
          if (pipedreamShouldHandle) handled.add(provider);
      }
    } catch (error) {
      if (isForcedAdsProvider(env) || selfServiceConnect) {
        for (const provider of pipedreamRequested) {
          if (
            provider === "Meta Ads"
            && !isForcedAdsProvider(env)
            && (pipeboardReadyForMeta || adweaveReadyForMeta || flyweelReadyForMeta)
          ) {
            continue;
          }
          const config = SOURCE_CONFIG[provider];
          items.push({
              provider,
              adapter: config.pipedreamAdapter,
              source_type: "managed_oauth_proxy",
              status: "requested_not_connected",
              read_only: true,
              scopes: config.scopes,
              scope_note: "Pipedream owns OAuth; Lumy reads through the Connect proxy for the current tester only.",
              claims: [],
              missing_fields: [`Pipedream read failed: ${String(error.message || error).slice(0, 180)}`],
            });
            handled.add(provider);
          }
        }
      }
    } else if (pipedreamRequested.length && (isForcedAdsProvider(env) || selfServiceConnect)) {
      for (const provider of pipedreamRequested) {
        items.push(pipedreamMissingProvider(provider, "Pipedream Connect account is not connected for this tester"));
        handled.add(provider);
      }
    }
  }

  if (order.includes("pipeboard")) {
    const pipeboardRequested = requested
      .filter(isPaidAdsProvider)
      .filter((provider) => !directReadyProviders.has(provider))
      .filter((provider) => !hasAvailableProviderItem(items, provider))
      .filter((provider) => {
        if (provider === "Google Ads") return pipeboardReadyForGoogle || isForcedAdsProvider(env);
        if (provider === "Meta Ads") return pipeboardReadyForMeta || isForcedAdsProvider(env);
        return false;
      });
    if (pipeboardRequested.length && (pipeboardReadyForMeta || pipeboardReadyForGoogle)) {
      for (const provider of pipeboardRequested) {
        const config = SOURCE_CONFIG[provider];
        try {
          const snapshots = await fetchPipeboardPaidAdsSnapshots([provider], env, providerClients);
          if (snapshots[provider]) {
            items.push({
              ...summarizePaidAdsSnapshot(provider, snapshots[provider], {
                sourceLabel: `${provider} via Pipeboard MCP`,
                conversionNeedsValidation: provider === "Meta Ads",
                conversionConfidence: provider === "Meta Ads" ? "low" : "medium",
                conversionValidationNote: "Pipeboard returned conversion metrics, but the business event behind conversions must be validated before CPA/ROAS budget advice.",
              }),
              adapter: config.pipeboardAdapter,
              source_type: "managed_mcp",
              read_only: true,
            });
          } else if (isForcedAdsProvider(env)) {
            items.push(pipeboardMissingProvider(provider, "Pipeboard MCP did not return data for this provider"));
          }
          if (snapshots[provider] || isForcedAdsProvider(env)) handled.add(provider);
        } catch (error) {
          const fallbackReady = provider === "Meta Ads" && (adweaveReadyForMeta || flyweelReadyForMeta);
          if (isForcedAdsProvider(env) || !fallbackReady) {
            items.push({
              provider,
              adapter: config.pipeboardAdapter,
              source_type: "managed_mcp",
              status: "invalid",
              read_only: true,
              scopes: config.scopes,
              scope_note: "Pipeboard owns OAuth; Lumy uses an MCP read-only allowlist and blocks mutating tools.",
              claims: [],
              missing_fields: [`Pipeboard MCP read failed: ${String(error.message || error).slice(0, 180)}`],
            });
            handled.add(provider);
          }
        }
      }
    } else if (pipeboardRequested.length && isForcedAdsProvider(env)) {
      for (const provider of pipeboardRequested) {
        items.push(pipeboardMissingProvider(provider, "Pipeboard MCP client is not available in this runtime"));
        handled.add(provider);
      }
    }
  }

  if (order.includes("adweave")) {
    const adweaveRequested = requested
      .filter((provider) => provider === "Meta Ads")
      .filter((provider) => !directReadyProviders.has(provider))
      .filter((provider) => !hasAvailableProviderItem(items, provider));
    if (adweaveRequested.length && hasAdweaveClient(providerClients)) {
      try {
        const snapshots = await fetchAdweavePaidAdsSnapshots(adweaveRequested, env, providerClients);
        for (const provider of adweaveRequested) {
          const config = SOURCE_CONFIG[provider];
          if (snapshots[provider]) {
            items.push({
              ...summarizePaidAdsSnapshot(provider, snapshots[provider], {
                sourceLabel: `${provider} via AdWeave MCP`,
                conversionNeedsValidation: true,
                conversionConfidence: "low",
                conversionValidationNote: "AdWeave returned Meta conversion metrics, but the business event behind conversions must be validated before CPA/ROAS budget advice.",
              }),
              adapter: config.adweaveAdapter,
              source_type: "managed_mcp",
              read_only: true,
            });
          } else if (isForcedAdsProvider(env)) {
            items.push(adweaveMissingProvider(provider, "AdWeave MCP did not return data for this provider"));
          }
          if (snapshots[provider] || isForcedAdsProvider(env)) handled.add(provider);
        }
      } catch (error) {
        if (isForcedAdsProvider(env) || !flyweelReadyForMeta) {
          for (const provider of adweaveRequested) {
            const config = SOURCE_CONFIG[provider];
            items.push({
              provider,
              adapter: config.adweaveAdapter,
              source_type: "managed_mcp",
              status: "invalid",
              read_only: true,
              scopes: config.scopes,
              scope_note: "AdWeave owns OAuth; Lumy uses an MCP read-only allowlist and blocks mutating tools.",
              claims: [],
              missing_fields: [`AdWeave MCP read failed: ${String(error.message || error).slice(0, 180)}`],
            });
            handled.add(provider);
          }
        }
      }
    } else if (adweaveRequested.length && isForcedAdsProvider(env)) {
      for (const provider of adweaveRequested) {
        items.push(adweaveMissingProvider(provider, "AdWeave MCP client is not available in this runtime"));
        handled.add(provider);
      }
    }
  }

  if (order.includes("flyweel")) {
    const flyweelRequested = requested
      .filter(isPaidAdsProvider)
      .filter((provider) => !directReadyProviders.has(provider))
      .filter((provider) => !handled.has(provider) || provider === "Meta Ads")
      .filter((provider) => !hasAvailableProviderItem(items, provider));
    if (flyweelRequested.length && hasFlyweelClient(providerClients)) {
      try {
        const snapshots = await fetchFlyweelPaidAdsSnapshots(flyweelRequested, env, providerClients);
        for (const provider of flyweelRequested) {
          const config = SOURCE_CONFIG[provider];
          if (snapshots[provider]) {
            const metaFlyweelConversionsValidated = String(env.LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED || "").toLowerCase() === "true";
            items.push({
              ...summarizePaidAdsSnapshot(provider, snapshots[provider], {
                sourceLabel: `${provider} via Flyweel MCP`,
                conversionNeedsValidation: provider === "Meta Ads" && !metaFlyweelConversionsValidated,
                conversionConfidence: provider === "Meta Ads" && !metaFlyweelConversionsValidated ? "low" : "medium",
                conversionValidationNote: "Flyweel returned Meta conversion metrics, but the business event behind conversions must be validated before CPA/ROAS budget advice.",
              }),
              adapter: config.flyweelAdapter,
              source_type: "managed_mcp",
              read_only: true,
            });
          } else if (isForcedAdsProvider(env)) {
            items.push(missingProvider(provider, "Flyweel MCP did not return data for this provider"));
          }
          if (snapshots[provider] || isForcedAdsProvider(env)) handled.add(provider);
        }
      } catch (error) {
        if (isForcedAdsProvider(env)) {
          for (const provider of flyweelRequested) {
            const config = SOURCE_CONFIG[provider];
            items.push({
              provider,
              adapter: config.flyweelAdapter,
              source_type: "managed_mcp",
              status: "invalid",
              read_only: true,
              scopes: config.scopes,
              scope_note: "Flyweel owns OAuth and sync; Lumy consumes normalized read-only metrics.",
              claims: [],
              missing_fields: [`Flyweel MCP read failed: ${String(error.message || error).slice(0, 180)}`],
            });
            handled.add(provider);
          }
        }
      }
    } else if (flyweelRequested.length && isForcedAdsProvider(env)) {
      for (const provider of flyweelRequested) {
        items.push(missingProvider(provider, "Flyweel MCP client is not available in this runtime"));
        handled.add(provider);
      }
    }
  }

  for (const provider of requested) {
    if (handled.has(provider)) continue;
    const config = SOURCE_CONFIG[provider];
    if (!config) {
      items.push(missingProvider(provider, `${provider} read adapter is not implemented yet`));
      continue;
    }
    if (order.includes("direct") && hasLiveConfig(provider, env)) {
      try {
        const liveItem = await loadLiveSnapshot(provider, env, fetchImpl);
        items.push({
          ...liveItem,
          adapter: config.liveAdapter || liveItem.adapter,
          source_type: "live_api",
          read_only: true,
        });
        continue;
      } catch (error) {
        items.push({
          provider,
          adapter: config.liveAdapter || "live_api_readonly",
          source_type: "live_api",
          status: "invalid",
          read_only: true,
          scopes: config.scopes,
          scope_note: config.scopeNote,
          claims: [],
          missing_fields: [`Live ${provider} API read failed: ${String(error.message || error).slice(0, 180)}`],
        });
        continue;
      }
    }
    if (!order.includes("snapshot")) {
      items.push(missingProvider(provider, `${strategy.requested} provider is selected and no data was returned for ${provider}`));
      continue;
    }
    const snapshotPath = cleanString(env[config.envPath]);
    if (!snapshotPath) {
      items.push(missingProvider(provider, `${config.envPath} is not configured`));
      continue;
    }
    try {
      items.push(await loadSnapshot(provider, snapshotPath));
    } catch (error) {
      items.push({
        provider,
        adapter: config.adapter,
        status: "invalid",
        read_only: true,
        scopes: config.scopes,
        scope_note: config.scopeNote,
        claims: [],
        missing_fields: [`${config.envPath} could not be read or parsed: ${String(error.message || error).slice(0, 160)}`],
      });
    }
  }

  const claims = items.flatMap((item) => item.claims || []);
  const missingFields = items.flatMap((item) => (item.missing_fields || []).map((field) => `${item.provider}: ${field}`));

  return {
    status: combineStatus(items),
    requested_sources: requested,
    available_sources: items.filter((item) => ["available", "partial"].includes(item.status)).map((item) => item.provider),
    read_only: true,
    write_policy: "no_write_tools",
    provider_strategy: strategy,
    claims,
    missing_fields: missingFields,
    items,
  };
}
