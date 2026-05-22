import { googleRowsToSnapshot, normalizeMetaAccountId } from "./live-ads-readonly.mjs";

const DEFAULT_PROTOCOL_VERSION = "2025-06-18";
const DEFAULT_ENDPOINTS = {
  meta: "https://meta-ads.mcp.pipeboard.co/",
  google: "https://google-ads.mcp.pipeboard.co/",
};

const META_READ_ONLY_TOOLS = new Set([
  "get_ad_accounts",
  "get_account_info",
  "get_campaigns",
  "get_adsets",
  "get_ads",
  "get_insights",
  "bulk_get_insights",
]);

const GOOGLE_READ_ONLY_TOOLS = new Set([
  "execute_google_ads_gaql_query",
  "get_google_ads_account_info",
  "get_google_ads_ad_group_metrics",
  "get_google_ads_ad_groups",
  "get_google_ads_ad_metrics",
  "get_google_ads_ads",
  "get_google_ads_auction_insights",
  "get_google_ads_audiences",
  "get_google_ads_bidding_strategy_report",
  "get_google_ads_campaign_metrics",
  "get_google_ads_campaigns",
  "get_google_ads_device_performance",
  "get_google_ads_extensions",
  "get_google_ads_geo_performance",
  "get_google_ads_hour_of_day_performance",
  "get_google_ads_keyword_metrics",
  "get_google_ads_keywords",
  "get_google_ads_negative_keywords",
  "get_google_ads_pmax_asset_groups",
  "get_google_ads_search_terms_report",
  "list_google_ads_assets",
  "list_google_ads_customers",
  "list_google_ads_email_reports",
  "query_google_ads_api_docs",
]);

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function stripGoogleCustomerId(value) {
  return cleanString(value).replace(/^customers\//i, "").replace(/-/g, "");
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

function pipeboardReadError(payload, fallback = "Pipeboard read failed") {
  const raw = payload?.meta_raw_error || payload?.error || payload?.message || payload?.raw;
  if (!raw && payload?.success !== false) return null;
  const message = typeof raw === "object" ? raw.message || raw.error || JSON.stringify(raw) : raw || payload?.status || "success=false";
  const code = payload?.code || payload?.meta_raw_error?.code || payload?.error?.code;
  const suffix = code ? ` (code ${code})` : "";
  return new Error(`${fallback}: ${String(message).slice(0, 180)}${suffix}`);
}

function normalizeToolPayloadOrThrow(result = {}, toolName = "tool") {
  const payload = normalizeToolPayload(result);
  if (payload && typeof payload === "object") {
    const error = pipeboardReadError(payload, `${toolName} failed`);
    if (error) throw error;
  }
  return payload;
}

function endpointAuthTokenPresent(endpoint = "") {
  try {
    const url = new URL(endpoint);
    return url.searchParams.has("token");
  } catch {
    return false;
  }
}

export function redactPipeboardEndpoint(endpoint = "") {
  try {
    const url = new URL(endpoint);
    for (const key of [...url.searchParams.keys()]) {
      if (/token|secret|key|authorization/i.test(key)) {
        url.searchParams.set(key, "[REDACTED]");
      }
    }
    return url.toString();
  } catch {
    return String(endpoint || "").replace(/(token=)[^&\s]+/gi, "$1[REDACTED]");
  }
}

export function pipeboardEndpointFor(platform = "meta", env = process.env) {
  if (platform === "google") {
    return cleanString(env.LUMY_PIPEBOARD_GOOGLE_MCP_URL || env.PIPEBOARD_GOOGLE_MCP_URL, DEFAULT_ENDPOINTS.google);
  }
  return cleanString(env.LUMY_PIPEBOARD_META_MCP_URL || env.PIPEBOARD_META_MCP_URL, DEFAULT_ENDPOINTS.meta);
}

export function pipeboardTokenFor(platform = "meta", env = process.env) {
  const generic = cleanString(env.LUMY_PIPEBOARD_MCP_API_TOKEN || env.PIPEBOARD_API_TOKEN);
  if (platform === "google") {
    return cleanString(env.LUMY_PIPEBOARD_GOOGLE_MCP_API_TOKEN || env.PIPEBOARD_GOOGLE_API_TOKEN, generic);
  }
  return cleanString(env.LUMY_PIPEBOARD_META_MCP_API_TOKEN || env.PIPEBOARD_META_API_TOKEN, generic);
}

export function pipeboardMetaStatus(env = process.env) {
  return pipeboardStatus("meta", env);
}

export function pipeboardGoogleStatus(env = process.env) {
  return pipeboardStatus("google", env);
}

function pipeboardReadToolsFor(platform = "meta") {
  return platform === "google" ? GOOGLE_READ_ONLY_TOOLS : META_READ_ONLY_TOOLS;
}

function pipeboardStatus(platform = "meta", env = process.env) {
  const endpoint = pipeboardEndpointFor(platform, env);
  let host = "";
  try {
    host = new URL(endpoint).host;
  } catch {
    host = "invalid-url";
  }
  const tokenConfigured = Boolean(pipeboardTokenFor(platform, env) || endpointAuthTokenPresent(endpoint));
  return {
    configured: tokenConfigured,
    mode: tokenConfigured ? "remote_mcp_http" : "not_configured",
    endpoint: redactPipeboardEndpoint(endpoint),
    host,
    auth_configured: tokenConfigured,
    account_id_configured: platform === "google"
      ? Boolean(stripGoogleCustomerId(env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_ID || env.LUMY_GOOGLE_ADS_CUSTOMER_ID))
      : Boolean(cleanString(env.LUMY_PIPEBOARD_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID)),
    read_tools: [...pipeboardReadToolsFor(platform)].sort(),
  };
}

export function hasPipeboardConfig(env = process.env) {
  return pipeboardMetaStatus(env).configured;
}

export function createPipeboardAdsMcpClient(env = process.env, fetchImpl = globalThis.fetch, platform = "meta") {
  const endpoint = pipeboardEndpointFor(platform, env);
  const token = pipeboardTokenFor(platform, env);
  const endpointHasToken = endpointAuthTokenPresent(endpoint);
  if (!token && !endpointHasToken) return null;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  const protocolVersion = cleanString(env.MCP_PROTOCOL_VERSION, DEFAULT_PROTOCOL_VERSION);
  let requestId = 1;
  let sessionId = "";
  let initialized = false;

  async function jsonRpc(method, params = {}) {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
        "mcp-protocol-version": protocolVersion,
        ...(token && !endpointHasToken ? { authorization: `Bearer ${token}` } : {}),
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
        name: "adlume-pipeboard-ads-readonly",
        version: "0.1.0",
      },
    });
    initialized = true;
  }

  async function callTool(name, args = {}) {
    const readOnlyTools = pipeboardReadToolsFor(platform);
    if (!readOnlyTools.has(name)) {
      throw new Error(`Pipeboard MCP tool ${name} is not allowlisted for read-only execution.`);
    }
    await initialize();
    const result = await jsonRpc("tools/call", {
      name,
      arguments: args,
    });
    return normalizeToolPayloadOrThrow(result, name);
  }

  return {
    endpoint: redactPipeboardEndpoint(endpoint),
    platform,
    async listTools() {
      await initialize();
      return jsonRpc("tools/list", {});
    },
    callTool,
    async getAdAccounts(args = {}) {
      return callTool("get_ad_accounts", args);
    },
    async getAccountInfo(args = {}) {
      return callTool("get_account_info", args);
    },
    async getCampaigns(args = {}) {
      return callTool("get_campaigns", args);
    },
    async getAdsets(args = {}) {
      return callTool("get_adsets", args);
    },
    async getAds(args = {}) {
      return callTool("get_ads", args);
    },
    async getInsights(args = {}) {
      return callTool("get_insights", args);
    },
    async getBulkInsights(args = {}) {
      return callTool("bulk_get_insights", args);
    },
    async listGoogleCustomers(args = {}) {
      return callTool("list_google_ads_customers", args);
    },
    async getGoogleAccountInfo(args = {}) {
      return callTool("get_google_ads_account_info", args);
    },
    async getGoogleCampaigns(args = {}) {
      return callTool("get_google_ads_campaigns", args);
    },
    async getGoogleCampaignMetrics(args = {}) {
      return callTool("get_google_ads_campaign_metrics", args);
    },
    async executeGoogleAdsGaqlQuery(args = {}) {
      return callTool("execute_google_ads_gaql_query", args);
    },
  };
}

export function hasPipeboardClient(providerClients = {}) {
  return typeof providerClients.pipeboard?.getAdAccounts === "function"
    && typeof providerClients.pipeboard?.getBulkInsights === "function";
}

export function hasPipeboardGoogleClient(providerClients = {}) {
  return typeof providerClients.pipeboard_google?.listGoogleCustomers === "function"
    && typeof providerClients.pipeboard_google?.executeGoogleAdsGaqlQuery === "function";
}

export function rowsFromPipeboardPayload(payload, preferredKeys = []) {
  const value = parseMaybeJson(payload);
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  for (const key of preferredKeys) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested;
    if (nested && typeof nested === "object") {
      const rows = rowsFromPipeboardPayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
    if (typeof nested === "string") {
      const rows = rowsFromPipeboardPayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
  }
  for (const key of ["data", "result", "results", "accounts", "ad_accounts", "campaigns", "insights"]) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested;
    if (nested && typeof nested === "object") {
      const rows = rowsFromPipeboardPayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
    if (typeof nested === "string") {
      const rows = rowsFromPipeboardPayload(nested, preferredKeys);
      if (rows.length) return rows;
    }
  }
  return [];
}

export function pipeboardAccountId(account = {}) {
  if (!account || typeof account !== "object") return "";
  return normalizeMetaAccountId(account.id || account.account_id || account.accountId || account.ad_account_id);
}

function pipeboardAccountName(account = {}) {
  if (!account || typeof account !== "object") return "";
  return cleanString(account.name || account.account_name || account.business_name || account.label);
}

export function selectPipeboardMetaAccount(accounts = [], env = process.env) {
  const requested = normalizeMetaAccountId(env.LUMY_PIPEBOARD_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID);
  if (requested) {
    return accounts.find((account) => pipeboardAccountId(account) === requested) || null;
  }
  return accounts.find((account) => pipeboardAccountId(account)) || null;
}

function actionTypeCount(actions = [], types = []) {
  if (!Array.isArray(actions)) return null;
  const accepted = new Set(types);
  let total = 0;
  for (const action of actions) {
    if (!accepted.has(action?.action_type)) continue;
    const value = numberOrNull(action?.value);
    if (value !== null) total += value;
  }
  return total > 0 ? total : null;
}

function actionValuesSum(actionValues = [], types = []) {
  return actionTypeCount(actionValues, types);
}

function metaActionCount(actions = []) {
  if (!Array.isArray(actions)) return null;
  const preferredTypes = [
    "lead",
    "onsite_conversion.lead_grouped",
    "offsite_conversion.fb_pixel_lead",
    "complete_registration",
    "offsite_conversion.fb_pixel_complete_registration",
    "purchase",
    "offsite_conversion.fb_pixel_purchase",
  ];
  const preferred = actionTypeCount(actions, preferredTypes);
  if (preferred !== null) return preferred;
  const fallback = actions.reduce((total, action) => total + (numberOrNull(action?.value) || 0), 0);
  return fallback > 0 ? fallback : null;
}

function rowPurchases(row = {}) {
  return numberOrNull(row.purchases)
    ?? numberOrNull(row.purchase_conversions)
    ?? actionTypeCount(row.actions, ["purchase", "offsite_conversion.fb_pixel_purchase", "omni_purchase"]);
}

function rowLeads(row = {}) {
  return numberOrNull(row.leads)
    ?? actionTypeCount(row.actions, ["lead", "onsite_conversion.lead_grouped", "offsite_conversion.fb_pixel_lead"]);
}

function rowRegistration(row = {}) {
  return numberOrNull(row.registration)
    ?? numberOrNull(row.complete_registration)
    ?? actionTypeCount(row.actions, ["complete_registration", "offsite_conversion.fb_pixel_complete_registration"]);
}

function rowAddToCart(row = {}) {
  return numberOrNull(row.add_to_cart)
    ?? actionTypeCount(row.actions, ["add_to_cart", "offsite_conversion.fb_pixel_add_to_cart", "omni_add_to_cart"]);
}

function rowInitiateCheckout(row = {}) {
  return numberOrNull(row.initiate_checkout)
    ?? actionTypeCount(row.actions, ["initiate_checkout", "offsite_conversion.fb_pixel_initiate_checkout", "omni_initiated_checkout"]);
}

function rowConversions(row = {}) {
  return numberOrNull(row.conversions)
    ?? numberOrNull(row.results)
    ?? rowLeads(row)
    ?? rowPurchases(row)
    ?? metaActionCount(row.actions);
}

function rowRevenue(row = {}) {
  return numberOrNull(row.conversion_value)
    ?? numberOrNull(row.purchase_value)
    ?? numberOrNull(row.purchase_conversion_value)
    ?? numberOrNull(row.revenue)
    ?? actionValuesSum(row.action_values, ["purchase", "offsite_conversion.fb_pixel_purchase", "omni_purchase"]);
}

function actionValueTotal(actions = []) {
  if (!Array.isArray(actions)) return null;
  const total = actions.reduce((sum, action) => sum + (numberOrNull(action?.value) || 0), 0);
  return total > 0 ? total : null;
}

function insightRowsFromPipeboard(payload) {
  const value = parseMaybeJson(payload);
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];

  const results = rowsFromPipeboardPayload(value, ["results", "data"]);
  const rows = [];
  for (const result of results) {
    const accountPatch = {
      account_id: result?.account_id || result?.id,
      account_name: result?.account_name || result?.name,
      currency: result?.currency,
    };
    if (Array.isArray(result?.insights)) {
      rows.push(...result.insights.map((row) => ({ ...accountPatch, ...row })));
      continue;
    }
    if (result?.insights && typeof result.insights === "object") {
      const nestedRows = rowsFromPipeboardPayload(result.insights, ["data", "insights", "results"]);
      if (nestedRows.length) rows.push(...nestedRows.map((row) => ({ ...accountPatch, ...row })));
      else rows.push({ ...accountPatch, ...result.insights });
      continue;
    }
    if (result && typeof result === "object") rows.push(result);
  }
  if (rows.length) return rows;
  return rowsFromPipeboardPayload(value, ["insights", "data", "results"]);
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

function campaignsFromInsights(rows = []) {
  return rows.map((row) => {
    const spend = numberOrNull(row.spend);
    const conversions = rowConversions(row);
    const clicks = numberOrNull(row.clicks);
    const impressions = numberOrNull(row.impressions);
    return {
      campaign: cleanString(row.campaign_name || row.campaign || row.name, row.campaign_id || "Unnamed campaign"),
      campaign_id: cleanString(row.campaign_id || row.id) || null,
      objective: cleanString(row.objective) || null,
      spend,
      clicks,
      impressions,
      conversions,
      leads: rowLeads(row),
      purchases: rowPurchases(row),
      registration: rowRegistration(row),
      add_to_cart: rowAddToCart(row),
      initiate_checkout: rowInitiateCheckout(row),
      revenue: rowRevenue(row),
      cpa: safeDivide(spend, conversions),
      ctr: numberOrNull(row.ctr) ?? safeDivide(clicks, impressions),
      cpc: numberOrNull(row.cpc) ?? safeDivide(spend, clicks),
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

function totalsFromRows(rows = []) {
  return rows.reduce((acc, row) => {
    acc.spend += numberOrNull(row.spend) || 0;
    acc.clicks += numberOrNull(row.clicks) || 0;
    acc.impressions += numberOrNull(row.impressions) || 0;
    acc.conversions += rowConversions(row) || 0;
    acc.leads += rowLeads(row) || 0;
    acc.purchases += rowPurchases(row) || 0;
    acc.registration += rowRegistration(row) || 0;
    acc.add_to_cart += rowAddToCart(row) || 0;
    acc.initiate_checkout += rowInitiateCheckout(row) || 0;
    acc.revenue += rowRevenue(row) || 0;
    acc.actions += actionValueTotal(row.actions) || numberOrNull(row.actions) || 0;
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
    revenue: 0,
    actions: 0,
  });
}

function conversionBreakdownFromRows(rows = []) {
  const totals = totalsFromRows(rows);
  return {
    conversions: totals.conversions,
    purchases: totals.purchases,
    leads: totals.leads,
    registration: totals.registration,
    add_to_cart: totals.add_to_cart,
    initiate_checkout: totals.initiate_checkout,
    actions: totals.actions,
  };
}

function timeRangeFromEnv(env = {}) {
  return cleanString(env.LUMY_PIPEBOARD_META_TIME_RANGE || env.LUMY_META_ADS_DATE_PRESET, "last_7d");
}

function dateRangeFromRows(rows = [], env = {}, resolvedPreset = "") {
  const row = rows.find((item) => item?.date_start || item?.date_stop) || {};
  const start = cleanString(env.LUMY_PROVIDER_START_DATE || row.date_start);
  const end = cleanString(env.LUMY_PROVIDER_END_DATE || row.date_stop);
  if (start || end) return { start_date: start || null, end_date: end || null };
  return {
    preset: cleanString(resolvedPreset, timeRangeFromEnv(env)),
  };
}

function snapshotFromPipeboardRows({ selectedAccount, accountInsightRows, campaignInsightRows, campaignRows, env = {}, resolvedTimeRange = "" }) {
  const campaigns = campaignsFromInsights(campaignInsightRows);
  const campaignInventory = campaignInventoryRows(campaignRows);
  const accountTotals = totalsFromRows(accountInsightRows);
  const campaignTotals = totalsFromRows(campaignInsightRows);
  const hasAccountInsights = accountInsightRows.length > 0;
  const hasCampaignInsights = campaignInsightRows.length > 0;
  const totals = hasAccountInsights ? accountTotals : campaignTotals;
  const accountId = pipeboardAccountId(selectedAccount);
  const accountName = pipeboardAccountName(selectedAccount);
  const currency = cleanString(
    selectedAccount.currency
      || selectedAccount.account_currency
      || accountInsightRows.find((row) => row.currency)?.currency
      || campaignInsightRows.find((row) => row.currency)?.currency
      || env.LUMY_META_ADS_CURRENCY,
  );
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
        campaign_count: campaigns.length || campaignInventory.length,
        spend: hasAccountInsights || hasCampaignInsights ? totals.spend : null,
        conversions: hasAccountInsights || hasCampaignInsights ? totals.conversions : null,
      }] : [],
      filter: cleanString(env.LUMY_PIPEBOARD_META_AD_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID) || null,
    },
    currency,
    date_range: dateRangeFromRows(accountInsightRows.length ? accountInsightRows : campaignInsightRows, env, resolvedTimeRange),
    insights: {
      requested_time_range: timeRangeFromEnv(env),
      resolved_time_range: cleanString(resolvedTimeRange, timeRangeFromEnv(env)),
      fallback_used: false,
      account_row_count: accountInsightRows.length,
      campaign_row_count: campaignInsightRows.length,
      row_count: accountInsightRows.length + campaignInsightRows.length,
    },
    metrics: {
      spend: hasAccountInsights || hasCampaignInsights ? totals.spend : null,
      clicks: hasAccountInsights || hasCampaignInsights ? totals.clicks : null,
      impressions: hasAccountInsights || hasCampaignInsights ? totals.impressions : null,
      results: hasAccountInsights || hasCampaignInsights ? totals.conversions : null,
      conversions: hasAccountInsights || hasCampaignInsights ? totals.conversions : null,
      leads: hasAccountInsights || hasCampaignInsights ? totals.leads : null,
      purchases: hasAccountInsights || hasCampaignInsights ? totals.purchases : null,
      registration: hasAccountInsights || hasCampaignInsights ? totals.registration : null,
      add_to_cart: hasAccountInsights || hasCampaignInsights ? totals.add_to_cart : null,
      initiate_checkout: hasAccountInsights || hasCampaignInsights ? totals.initiate_checkout : null,
      conversion_value: hasAccountInsights || hasCampaignInsights ? totals.revenue : null,
      cost_per_result: hasAccountInsights || hasCampaignInsights ? safeDivide(totals.spend, totals.conversions) : null,
      cpa: hasAccountInsights || hasCampaignInsights ? safeDivide(totals.spend, totals.conversions) : null,
      cpc: hasAccountInsights || hasCampaignInsights ? safeDivide(totals.spend, totals.clicks) : null,
      ctr: hasAccountInsights || hasCampaignInsights ? safeDivide(totals.clicks, totals.impressions) : null,
    },
    objective_summary: objectiveSummaryFromCampaigns(campaignObjectives),
    conversion_breakdown: hasAccountInsights || hasCampaignInsights
      ? conversionBreakdownFromRows(hasAccountInsights ? accountInsightRows : campaignInsightRows)
      : undefined,
    top_campaigns: (campaigns.length ? campaigns : campaignInventory).slice(0, 5),
    exported_at: new Date().toISOString(),
  };
}

function accountLimitFromEnv(env = {}) {
  return Number(env.LUMY_PIPEBOARD_META_ACCOUNT_LIMIT || env.LUMY_META_ADS_ACCOUNT_LIMIT || 50);
}

function rowLimitFromEnv(env = {}) {
  return Number(env.LUMY_PIPEBOARD_META_LIMIT || env.LUMY_META_ADS_LIMIT || 20);
}

function pipeboardInsightArgs(accountId, level, env = {}) {
  const timeRange = timeRangeFromEnv(env);
  const limit = rowLimitFromEnv(env);
  return {
    account_ids: [accountId],
    level,
    time_range: timeRange,
    date_preset: timeRange,
    limit,
    compact: true,
    use_cache: true,
  };
}

function pipeboardGoogleAdsQuery(env = {}) {
  return cleanString(env.LUMY_PIPEBOARD_GOOGLE_ADS_GAQL || env.LUMY_GOOGLE_ADS_GAQL) || [
    "SELECT",
    "campaign.id,",
    "campaign.name,",
    "campaign.status,",
    "metrics.cost_micros,",
    "metrics.clicks,",
    "metrics.impressions,",
    "metrics.conversions",
    "FROM campaign",
    "WHERE segments.date DURING LAST_14_DAYS",
    "ORDER BY metrics.cost_micros DESC",
    "LIMIT 20",
  ].join(" ");
}

function pipeboardGoogleCustomerId(customer = {}) {
  if (typeof customer === "string") return stripGoogleCustomerId(customer);
  if (!customer || typeof customer !== "object") return "";
  return stripGoogleCustomerId(
    customer.id
      || customer.customer_id
      || customer.customerId
      || customer.resource_name
      || customer.resourceName
      || customer.name
  );
}

function selectPipeboardGoogleCustomer(customers = [], env = process.env) {
  const requested = stripGoogleCustomerId(env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_ID || env.LUMY_GOOGLE_ADS_CUSTOMER_ID);
  if (requested) {
    return customers.find((customer) => pipeboardGoogleCustomerId(customer) === requested) || requested;
  }
  return customers.find((customer) => pipeboardGoogleCustomerId(customer)) || null;
}

function googleRowsFromPipeboardPayload(payload = {}) {
  return rowsFromPipeboardPayload(payload, ["results", "rows", "data"]);
}

export async function fetchPipeboardGoogleAdsSnapshot(env = process.env, providerClients = {}) {
  if (!hasPipeboardGoogleClient(providerClients)) {
    throw new Error("Pipeboard Google Ads MCP client is not available in this runtime.");
  }

  const explicitCustomerId = stripGoogleCustomerId(env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_ID || env.LUMY_GOOGLE_ADS_CUSTOMER_ID);
  let customerId = explicitCustomerId;
  if (!customerId) {
    const customerPayload = await providerClients.pipeboard_google.listGoogleCustomers({
      limit: Number(env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_LIMIT || env.LUMY_GOOGLE_ADS_CUSTOMER_LIMIT || 50),
    });
    const customers = rowsFromPipeboardPayload(customerPayload, ["customers", "customer_ids", "resourceNames", "resource_names", "data", "results"]);
    const selectedCustomer = selectPipeboardGoogleCustomer(customers, env);
    customerId = pipeboardGoogleCustomerId(selectedCustomer);
  }
  if (!customerId) {
    throw new Error("Pipeboard returned no readable Google Ads customers. Reconnect Google Ads in Pipeboard and rerun the check.");
  }

  const loginCustomerId = stripGoogleCustomerId(env.LUMY_PIPEBOARD_GOOGLE_ADS_LOGIN_CUSTOMER_ID || env.LUMY_GOOGLE_ADS_LOGIN_CUSTOMER_ID);
  const args = {
    customer_id: customerId,
    customerId,
    query: pipeboardGoogleAdsQuery(env),
  };
  if (loginCustomerId) {
    args.login_customer_id = loginCustomerId;
    args.loginCustomerId = loginCustomerId;
  }
  const result = await providerClients.pipeboard_google.executeGoogleAdsGaqlQuery(args);
  const rows = googleRowsFromPipeboardPayload(result);
  if (!rows.length) throw new Error("Pipeboard Google Ads GAQL read returned no campaign rows.");
  return googleRowsToSnapshot(rows, {
    ...env,
    LUMY_GOOGLE_ADS_CUSTOMER_ID: customerId,
  });
}

export async function fetchPipeboardMetaAdsSnapshot(env = process.env, providerClients = {}) {
  if (!hasPipeboardClient(providerClients)) {
    throw new Error("Pipeboard MCP client is not available in this runtime.");
  }

  const accountPayload = await providerClients.pipeboard.getAdAccounts({
    limit: accountLimitFromEnv(env),
  });
  const accounts = rowsFromPipeboardPayload(accountPayload, ["accounts", "ad_accounts", "data", "results"]);
  const selectedAccount = selectPipeboardMetaAccount(accounts, env);
  if (!selectedAccount) {
    throw new Error("Pipeboard returned no readable Meta ad accounts. Reconnect Meta in Pipeboard and rerun the check.");
  }

  const accountId = pipeboardAccountId(selectedAccount);
  const timeRange = timeRangeFromEnv(env);
  const [accountInsightsPayload, campaignInsightsPayload, campaignsPayload] = await Promise.all([
    providerClients.pipeboard.getBulkInsights(pipeboardInsightArgs(accountId, "account", env)),
    providerClients.pipeboard.getBulkInsights(pipeboardInsightArgs(accountId, "campaign", env)),
    providerClients.pipeboard.getCampaigns({
      account_id: accountId,
      limit: rowLimitFromEnv(env),
    }).catch(() => ({})),
  ]);

  return snapshotFromPipeboardRows({
    selectedAccount,
    accountInsightRows: insightRowsFromPipeboard(accountInsightsPayload),
    campaignInsightRows: insightRowsFromPipeboard(campaignInsightsPayload),
    campaignRows: rowsFromPipeboardPayload(campaignsPayload, ["campaigns", "data", "results"]),
    resolvedTimeRange: timeRange,
    env,
  });
}

export async function fetchPipeboardPaidAdsSnapshots(providers = [], env = process.env, providerClients = {}) {
  const output = {};
  if (providers.includes("Google Ads")) {
    output["Google Ads"] = await fetchPipeboardGoogleAdsSnapshot(env, providerClients);
  }
  if (providers.includes("Meta Ads")) {
    output["Meta Ads"] = await fetchPipeboardMetaAdsSnapshot(env, providerClients);
  }
  return output;
}
