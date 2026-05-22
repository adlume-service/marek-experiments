import { normalizeMetaAccountId } from "./live-ads-readonly.mjs";

const DEFAULT_ENDPOINT = "https://mcp.adweave.ai/meta-ads-mcp";
const DEFAULT_PROTOCOL_VERSION = "2025-06-18";

const READ_ONLY_TOOLS = new Set([
  "tool_get_ad_accounts",
  "tool_get_account_info",
  "tool_get_campaigns",
  "tool_get_adsets",
  "tool_get_ads",
  "tool_get_insights",
]);

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function safeDivide(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  return numerator / denominator;
}

function parseFirstJsonBlock(text) {
  const source = String(text || "").trim();
  if (!source.startsWith("{") && !source.startsWith("[")) return null;
  const open = source[0];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === "\"") inString = false;
      continue;
    }
    if (char === "\"") {
      inString = true;
      continue;
    }
    if (char === open) depth += 1;
    if (char === close) depth -= 1;
    if (depth === 0) {
      try {
        return JSON.parse(source.slice(0, index + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function parseSseJson(text) {
  const lines = String(text || "").split(/\r?\n/);
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      return JSON.parse(payload);
    } catch {
      // Ignore non-JSON server-sent events.
    }
  }
  return null;
}

async function readResponseJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return parseSseJson(text) || parseFirstJsonBlock(text) || { raw: text.slice(0, 500) };
  }
}

function parseMaybeJson(value) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return parseFirstJsonBlock(trimmed) || value;
  }
}

function normalizeToolPayload(result = {}) {
  if (result?.structuredContent && typeof result.structuredContent === "object") {
    if (Object.hasOwn(result.structuredContent, "result")) {
      return parseMaybeJson(result.structuredContent.result);
    }
    return result.structuredContent;
  }

  if (Array.isArray(result?.content)) {
    const text = result.content
      .filter((item) => item?.type === "text" && item.text)
      .map((item) => item.text)
      .join("\n")
      .trim();
    return parseMaybeJson(text) || result;
  }

  return result;
}

function adweaveReadError(payload, fallback = "AdWeave Meta read failed") {
  const raw = payload?.meta_raw_error || payload?.error || payload?.message || payload?.raw;
  if (!raw) return null;
  const message = typeof raw === "object" ? raw.message || raw.error || JSON.stringify(raw) : raw;
  const code = payload?.code || payload?.meta_raw_error?.code || payload?.error?.code;
  const suffix = code ? ` (code ${code})` : "";
  return new Error(`${fallback}: ${String(message).slice(0, 180)}${suffix}`);
}

function normalizeToolPayloadOrThrow(result = {}, toolName = "tool") {
  const payload = normalizeToolPayload(result);
  if (payload && typeof payload === "object") {
    const error = adweaveReadError(payload, `${toolName} failed`);
    if (error) throw error;
  }
  return payload;
}

function envToken(env = {}) {
  return cleanString(env.LUMY_ADWEAVE_MCP_API_TOKEN || env.ADWEAVE_MCP_API_TOKEN);
}

export function adweaveMetaStatus(env = process.env) {
  const endpoint = cleanString(env.LUMY_ADWEAVE_MCP_URL, DEFAULT_ENDPOINT);
  let host = "";
  try {
    host = new URL(endpoint).host;
  } catch {
    host = "invalid-url";
  }
  const tokenConfigured = Boolean(envToken(env));
  return {
    configured: tokenConfigured,
    mode: tokenConfigured ? "remote_mcp_http" : "not_configured",
    endpoint,
    host,
    auth_configured: tokenConfigured,
    account_id_configured: Boolean(cleanString(env.LUMY_ADWEAVE_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID)),
    read_tools: [...READ_ONLY_TOOLS].sort(),
  };
}

export function hasAdweaveConfig(env = process.env) {
  return adweaveMetaStatus(env).configured;
}

export function createAdweaveMcpClient(env = process.env, fetchImpl = globalThis.fetch) {
  const token = envToken(env);
  if (!token) return null;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  const endpoint = cleanString(env.LUMY_ADWEAVE_MCP_URL, DEFAULT_ENDPOINT);
  const protocolVersion = cleanString(env.MCP_PROTOCOL_VERSION, DEFAULT_PROTOCOL_VERSION);
  let requestId = 1;
  let sessionId = "";
  let initialized = false;

  async function jsonRpc(method, params = {}) {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "mcp-protocol-version": protocolVersion,
        ...(sessionId ? { "mcp-session-id": sessionId } : {}),
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: requestId++,
        method,
        params,
      }),
    });
    const nextSessionId = response.headers?.get?.("mcp-session-id");
    if (nextSessionId) sessionId = nextSessionId;
    const body = await readResponseJson(response);
    if (!response.ok || body?.error) {
      const message = body?.error?.message || body?.message || body?.raw || `HTTP ${response.status}`;
      throw new Error(`${method} failed: ${String(message).slice(0, 240)}`);
    }
    return body.result || body;
  }

  async function initialize() {
    if (initialized) return;
    await jsonRpc("initialize", {
      protocolVersion,
      capabilities: {},
      clientInfo: {
        name: "adlume-adweave-meta-readonly",
        version: "0.1.0",
      },
    });
    initialized = true;
  }

  async function callTool(name, args = {}) {
    if (!READ_ONLY_TOOLS.has(name)) {
      throw new Error(`AdWeave MCP tool ${name} is not allowlisted for read-only execution.`);
    }
    await initialize();
    const result = await jsonRpc("tools/call", {
      name,
      arguments: args,
    });
    return normalizeToolPayloadOrThrow(result, name);
  }

  return {
    endpoint,
    async listTools() {
      await initialize();
      return jsonRpc("tools/list", {});
    },
    callTool,
    async getAdAccounts(args = {}) {
      return callTool("tool_get_ad_accounts", args);
    },
    async getAccountInfo(args = {}) {
      return callTool("tool_get_account_info", args);
    },
    async getCampaigns(args = {}) {
      return callTool("tool_get_campaigns", args);
    },
    async getAdsets(args = {}) {
      return callTool("tool_get_adsets", args);
    },
    async getAds(args = {}) {
      return callTool("tool_get_ads", args);
    },
    async getInsights(args = {}) {
      return callTool("tool_get_insights", args);
    },
  };
}

export function hasAdweaveClient(providerClients = {}) {
  return typeof providerClients.adweave?.getAdAccounts === "function"
    && typeof providerClients.adweave?.getInsights === "function";
}

export function rowsFromAdweavePayload(payload, preferredKeys = []) {
  const value = parseMaybeJson(payload);
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of preferredKeys) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested;
    if (nested && typeof nested === "object") {
      const rows = rowsFromAdweavePayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
  }
  for (const key of ["data", "result", "results", "accounts", "ad_accounts", "campaigns", "insights"]) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested;
    if (nested && typeof nested === "object") {
      const rows = rowsFromAdweavePayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
    if (typeof nested === "string") {
      const rows = rowsFromAdweavePayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
  }
  return [];
}

export function adweaveAccountId(account = {}) {
  return normalizeMetaAccountId(account.id || account.account_id || account.accountId || account.ad_account_id);
}

function adweaveAccountName(account = {}) {
  return cleanString(account.name || account.account_name || account.business_name || account.label);
}

export function selectAdweaveMetaAccount(accounts = [], env = process.env) {
  const requested = normalizeMetaAccountId(env.LUMY_ADWEAVE_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID);
  if (requested) {
    return accounts.find((account) => adweaveAccountId(account) === requested) || null;
  }
  return accounts.find((account) => adweaveAccountId(account)) || null;
}

function metaActionCount(actions = []) {
  if (!Array.isArray(actions)) return null;
  const preferredTypes = new Set([
    "lead",
    "onsite_conversion.lead_grouped",
    "offsite_conversion.fb_pixel_lead",
    "complete_registration",
    "offsite_conversion.fb_pixel_complete_registration",
    "purchase",
    "offsite_conversion.fb_pixel_purchase",
  ]);
  let preferred = 0;
  let fallback = 0;
  for (const action of actions) {
    const value = numberOrNull(action?.value);
    if (value === null) continue;
    fallback += value;
    if (preferredTypes.has(action?.action_type)) preferred += value;
  }
  if (preferred > 0) return preferred;
  return fallback > 0 ? fallback : null;
}

function rowConversions(row = {}) {
  return numberOrNull(row.conversions)
    ?? numberOrNull(row.results)
    ?? numberOrNull(row.leads)
    ?? numberOrNull(row.purchases)
    ?? metaActionCount(row.actions);
}

function conversionBreakdownFromRows(rows = []) {
  return rows.reduce((acc, row) => {
    acc.conversions += rowConversions(row) || 0;
    acc.purchases += numberOrNull(row.purchases) || 0;
    acc.leads += numberOrNull(row.leads) || 0;
    acc.registration += numberOrNull(row.registration) || numberOrNull(row.complete_registration) || 0;
    acc.add_to_cart += numberOrNull(row.add_to_cart) || 0;
    acc.initiate_checkout += numberOrNull(row.initiate_checkout) || 0;
    acc.actions += Array.isArray(row.actions) ? row.actions.length : (numberOrNull(row.actions) || 0);
    return acc;
  }, {
    conversions: 0,
    purchases: 0,
    leads: 0,
    registration: 0,
    add_to_cart: 0,
    initiate_checkout: 0,
    actions: 0,
  });
}

function objectiveSummaryFromCampaigns(campaigns = []) {
  const counts = campaigns.reduce((acc, row) => {
    const objective = cleanString(row.objective);
    if (!objective) return acc;
    acc[objective] = (acc[objective] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([objective, campaign_count]) => ({ objective, campaign_count }));
}

function timeRangeFromEnv(env = {}) {
  return cleanString(env.LUMY_ADWEAVE_META_TIME_RANGE || env.LUMY_META_ADS_DATE_PRESET, "last_14d");
}

function fallbackTimeRangesFromEnv(env = {}) {
  const configured = cleanString(env.LUMY_ADWEAVE_META_FALLBACK_TIME_RANGES, "last_month");
  return configured
    .split(",")
    .map((value) => cleanString(value))
    .filter(Boolean);
}

function timeRangeCandidatesFromEnv(env = {}) {
  const ranges = [timeRangeFromEnv(env), ...fallbackTimeRangesFromEnv(env)];
  return [...new Set(ranges.filter(Boolean))];
}

function dateRangeFromEnv(env = {}, resolvedPreset = "") {
  const start = cleanString(env.LUMY_PROVIDER_START_DATE);
  const end = cleanString(env.LUMY_PROVIDER_END_DATE);
  if (start || end) return { start_date: start || null, end_date: end || null };
  return {
    preset: cleanString(resolvedPreset, timeRangeFromEnv(env)),
  };
}

function campaignsFromInsights(rows = []) {
  return rows.map((row) => {
    const spend = numberOrNull(row.spend);
    const conversions = rowConversions(row);
    const clicks = numberOrNull(row.clicks);
    const impressions = numberOrNull(row.impressions);
    return {
      campaign: cleanString(row.campaign_name || row.campaign || row.name, row.campaign_id || "Unnamed campaign"),
      campaign_id: cleanString(row.campaign_id) || null,
      objective: cleanString(row.objective) || null,
      spend,
      clicks,
      impressions,
      conversions,
      leads: numberOrNull(row.leads),
      purchases: numberOrNull(row.purchases),
      registration: numberOrNull(row.registration) ?? numberOrNull(row.complete_registration),
      add_to_cart: numberOrNull(row.add_to_cart),
      initiate_checkout: numberOrNull(row.initiate_checkout),
      cpa: safeDivide(spend, conversions),
    };
  })
    .filter((row) => row.spend !== null || row.clicks !== null || row.impressions !== null || row.conversions !== null)
    .sort((a, b) => (b.spend || 0) - (a.spend || 0));
}

function campaignInventoryRows(rows = []) {
  return rows.map((row) => ({
    campaign: cleanString(row.name || row.campaign_name || row.campaign, row.id || "Unnamed campaign"),
    campaign_id: cleanString(row.id || row.campaign_id) || null,
    objective: cleanString(row.objective) || null,
    status: cleanString(row.status || row.effective_status) || null,
  })).filter((row) => row.campaign);
}

function snapshotFromAdweaveRows({ selectedAccount, insightRows, campaignRows, env = {}, requestedTimeRange = "", resolvedTimeRange = "" }) {
  const campaigns = campaignsFromInsights(insightRows);
  const campaignInventory = campaignInventoryRows(campaignRows);
  const totals = campaigns.reduce((acc, row) => {
    acc.spend += row.spend || 0;
    acc.clicks += row.clicks || 0;
    acc.impressions += row.impressions || 0;
    acc.conversions += row.conversions || 0;
    acc.leads += row.leads || 0;
    acc.purchases += row.purchases || 0;
    acc.registration += row.registration || 0;
    acc.add_to_cart += row.add_to_cart || 0;
    acc.initiate_checkout += row.initiate_checkout || 0;
    return acc;
  }, {
    spend: 0,
    clicks: 0,
    impressions: 0,
    conversions: 0,
    leads: 0,
    purchases: 0,
    registration: 0,
    add_to_cart: 0,
    initiate_checkout: 0,
  });
  const hasInsightRows = insightRows.length > 0;
  const accountId = adweaveAccountId(selectedAccount);
  const accountName = adweaveAccountName(selectedAccount);
  const currency = cleanString(selectedAccount.currency || selectedAccount.account_currency || env.LUMY_META_ADS_CURRENCY);
  const campaignObjectives = campaigns.length ? campaigns : campaignInventory;

  return {
    ad_account_id: accountId,
    account_id: accountId,
    account_name: accountName || null,
    account_scope: {
      status: "single_account",
      account_count: accountId ? 1 : 0,
      accounts: accountId ? [{
        account: accountName || accountId,
        account_id: accountId,
        campaign_count: campaigns.length,
        spend: totals.spend,
        conversions: totals.conversions,
      }] : [],
      filter: cleanString(env.LUMY_ADWEAVE_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID) || null,
    },
    currency,
    date_range: dateRangeFromEnv(env, resolvedTimeRange),
    insights: {
      requested_time_range: cleanString(requestedTimeRange) || null,
      resolved_time_range: cleanString(resolvedTimeRange) || null,
      fallback_used: Boolean(requestedTimeRange && resolvedTimeRange && requestedTimeRange !== resolvedTimeRange),
      row_count: insightRows.length,
    },
    metrics: {
      spend: hasInsightRows ? totals.spend : null,
      clicks: hasInsightRows ? totals.clicks : null,
      impressions: hasInsightRows ? totals.impressions : null,
      results: hasInsightRows ? totals.conversions : null,
      conversions: hasInsightRows ? totals.conversions : null,
      leads: hasInsightRows ? totals.leads : null,
      purchases: hasInsightRows ? totals.purchases : null,
      registration: hasInsightRows ? totals.registration : null,
      add_to_cart: hasInsightRows ? totals.add_to_cart : null,
      initiate_checkout: hasInsightRows ? totals.initiate_checkout : null,
      cost_per_result: hasInsightRows ? safeDivide(totals.spend, totals.conversions) : null,
      cpa: hasInsightRows ? safeDivide(totals.spend, totals.conversions) : null,
      cpc: hasInsightRows ? safeDivide(totals.spend, totals.clicks) : null,
      ctr: hasInsightRows ? safeDivide(totals.clicks, totals.impressions) : null,
    },
    objective_summary: objectiveSummaryFromCampaigns(campaignObjectives),
    conversion_breakdown: hasInsightRows ? conversionBreakdownFromRows(insightRows) : undefined,
    top_campaigns: (campaigns.length ? campaigns : campaignInventory).slice(0, 5),
    exported_at: new Date().toISOString(),
  };
}

export async function fetchAdweaveMetaAdsSnapshot(env = process.env, providerClients = {}) {
  if (!hasAdweaveClient(providerClients)) {
    throw new Error("AdWeave MCP client is not available in this runtime.");
  }

  const accountPayload = await providerClients.adweave.getAdAccounts({
    limit: Number(env.LUMY_ADWEAVE_META_ACCOUNT_LIMIT || env.LUMY_META_ADS_ACCOUNT_LIMIT || 50),
  });
  const accounts = rowsFromAdweavePayload(accountPayload, ["accounts", "ad_accounts", "data"]);
  const selectedAccount = selectAdweaveMetaAccount(accounts, env);
  if (!selectedAccount) {
    throw new Error("AdWeave returned no readable Meta ad accounts. Reconnect Meta in AdWeave and rerun the check.");
  }

  const accountId = adweaveAccountId(selectedAccount);
  const timeRanges = timeRangeCandidatesFromEnv(env);
  const level = cleanString(env.LUMY_ADWEAVE_META_INSIGHTS_LEVEL || env.LUMY_META_ADS_LEVEL, "campaign");
  const limit = Number(env.LUMY_ADWEAVE_META_LIMIT || env.LUMY_META_ADS_LIMIT || 20);
  const [insightsResult, campaignsPayload] = await Promise.all([
    (async () => {
      let lastError = null;
      for (const timeRange of timeRanges) {
        try {
          const payload = await providerClients.adweave.getInsights({
            object_id: accountId,
            time_range: timeRange,
            level,
            limit,
          });
          const rows = rowsFromAdweavePayload(payload, ["insights", "data", "results"]);
          if (rows.length || timeRange === timeRanges[timeRanges.length - 1]) {
            return { timeRange, rows };
          }
        } catch (error) {
          lastError = error;
        }
      }
      if (lastError) throw lastError;
      return { timeRange: timeRanges[0] || "", rows: [] };
    })(),
    providerClients.adweave.getCampaigns({
      account_id: accountId,
      limit,
    }).catch(() => ({})),
  ]);

  return snapshotFromAdweaveRows({
    selectedAccount,
    insightRows: insightsResult.rows,
    campaignRows: rowsFromAdweavePayload(campaignsPayload, ["campaigns", "data", "results"]),
    requestedTimeRange: timeRanges[0] || "",
    resolvedTimeRange: insightsResult.timeRange,
    env,
  });
}

export async function fetchAdweavePaidAdsSnapshots(providers = [], env = process.env, providerClients = {}) {
  const output = {};
  if (providers.includes("Meta Ads")) {
    output["Meta Ads"] = await fetchAdweaveMetaAdsSnapshot(env, providerClients);
  }
  return output;
}
