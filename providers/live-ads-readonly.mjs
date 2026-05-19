const GOOGLE_ADS_API_VERSION = "v22";
const META_GRAPH_VERSION = "v25.0";

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function sumNumbers(items, reader) {
  return items.reduce((total, item) => {
    const value = numberOrNull(reader(item));
    return value === null ? total : total + value;
  }, 0);
}

function safeDivide(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return null;
  return numerator / denominator;
}

function stripCustomerId(value) {
  return cleanString(value).replace(/-/g, "");
}

export function normalizeMetaAccountId(value) {
  const accountId = cleanString(value);
  if (!accountId) return "";
  return accountId.startsWith("act_") ? accountId : `act_${accountId}`;
}

function envDateRange(env = {}) {
  return {
    start_date: cleanString(env.LUMY_PROVIDER_START_DATE) || null,
    end_date: cleanString(env.LUMY_PROVIDER_END_DATE) || null,
  };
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

async function jsonFetch(fetchImpl, url, options) {
  const response = await fetchImpl(url, options);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!response.ok) {
    const message = json?.error?.message || json?.error_description || json?.raw || `HTTP ${response.status}`;
    throw new Error(String(message).slice(0, 240));
  }
  return json;
}

function bearerAuthOptions(token) {
  return {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };
}

export function hasGoogleAdsLiveConfig(env = {}) {
  const hasToken = Boolean(cleanString(env.LUMY_GOOGLE_ADS_ACCESS_TOKEN))
    || Boolean(cleanString(env.LUMY_GOOGLE_ADS_REFRESH_TOKEN)
      && cleanString(env.LUMY_GOOGLE_ADS_CLIENT_ID)
      && cleanString(env.LUMY_GOOGLE_ADS_CLIENT_SECRET));
  return Boolean(
    cleanString(env.LUMY_GOOGLE_ADS_DEVELOPER_TOKEN)
    && stripCustomerId(env.LUMY_GOOGLE_ADS_CUSTOMER_ID)
    && hasToken
  );
}

export function hasMetaAdsLiveConfig(env = {}) {
  return Boolean(cleanString(env.LUMY_META_ADS_ACCESS_TOKEN) && normalizeMetaAccountId(env.LUMY_META_ADS_ACCOUNT_ID));
}

async function googleAdsAccessToken(env, fetchImpl) {
  const directToken = cleanString(env.LUMY_GOOGLE_ADS_ACCESS_TOKEN);
  if (directToken) return directToken;

  const refreshToken = cleanString(env.LUMY_GOOGLE_ADS_REFRESH_TOKEN);
  const clientId = cleanString(env.LUMY_GOOGLE_ADS_CLIENT_ID);
  const clientSecret = cleanString(env.LUMY_GOOGLE_ADS_CLIENT_SECRET);
  if (!refreshToken || !clientId || !clientSecret) {
    throw new Error("Google Ads OAuth token is not configured.");
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const json = await jsonFetch(fetchImpl, "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!json.access_token) throw new Error("Google OAuth response did not include an access token.");
  return json.access_token;
}

function googleRows(responseJson) {
  const chunks = Array.isArray(responseJson) ? responseJson : [responseJson];
  return chunks.flatMap((chunk) => Array.isArray(chunk?.results) ? chunk.results : []);
}

function metricValue(metrics = {}, key) {
  return numberOrNull(metrics[key]) ?? numberOrNull(metrics[key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())]);
}

export function googleRowsToSnapshot(rows, env = {}) {
  const campaigns = rows.map((row) => {
    const metrics = row.metrics || {};
    const costMicros = metricValue(metrics, "cost_micros");
    const spend = costMicros === null ? null : costMicros / 1000000;
    const conversions = metricValue(metrics, "conversions");
    const clicks = metricValue(metrics, "clicks");
    return {
      campaign: cleanString(row.campaign?.name, row.campaign?.id || "Unnamed campaign"),
      spend,
      conversions,
      clicks,
      impressions: metricValue(metrics, "impressions"),
      cpa: safeDivide(spend, conversions),
    };
  }).sort((a, b) => (b.spend || 0) - (a.spend || 0));

  const spend = sumNumbers(campaigns, (row) => row.spend);
  const clicks = sumNumbers(campaigns, (row) => row.clicks);
  const impressions = sumNumbers(campaigns, (row) => row.impressions);
  const conversions = sumNumbers(campaigns, (row) => row.conversions);
  const dateRange = envDateRange(env);

  return {
    customer_id: cleanString(env.LUMY_GOOGLE_ADS_CUSTOMER_ID),
    currency: cleanString(env.LUMY_GOOGLE_ADS_CURRENCY),
    date_range: dateRange.start_date || dateRange.end_date ? dateRange : undefined,
    metrics: {
      spend,
      clicks,
      impressions,
      conversions,
      cpa: safeDivide(spend, conversions),
      cpc: safeDivide(spend, clicks),
      ctr: safeDivide(clicks, impressions),
    },
    top_campaigns: campaigns.slice(0, 5),
    exported_at: new Date().toISOString(),
  };
}

export async function fetchGoogleAdsSnapshot(env = process.env, fetchImpl = globalThis.fetch) {
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");
  const customerId = stripCustomerId(env.LUMY_GOOGLE_ADS_CUSTOMER_ID);
  const developerToken = cleanString(env.LUMY_GOOGLE_ADS_DEVELOPER_TOKEN);
  if (!customerId || !developerToken) throw new Error("Google Ads customer ID or developer token is missing.");

  const accessToken = await googleAdsAccessToken(env, fetchImpl);
  const version = cleanString(env.LUMY_GOOGLE_ADS_API_VERSION, GOOGLE_ADS_API_VERSION);
  const url = `https://googleads.googleapis.com/${version}/customers/${customerId}/googleAds:search`;
  const headers = {
    authorization: `Bearer ${accessToken}`,
    "content-type": "application/json",
    "developer-token": developerToken,
  };
  const loginCustomerId = stripCustomerId(env.LUMY_GOOGLE_ADS_LOGIN_CUSTOMER_ID);
  if (loginCustomerId) headers["login-customer-id"] = loginCustomerId;

  const query = cleanString(env.LUMY_GOOGLE_ADS_GAQL) || [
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

  const json = await jsonFetch(fetchImpl, url, {
    method: "POST",
    headers,
    body: JSON.stringify({ query }),
  });
  return googleRowsToSnapshot(googleRows(json), env);
}

export function metaInsightsToSnapshot(insightsJson, accountJson = {}, env = {}) {
  const rows = Array.isArray(insightsJson?.data) ? insightsJson.data : [];
  const campaigns = rows.map((row) => {
    const spend = numberOrNull(row.spend);
    const results = metaActionCount(row.actions);
    const clicks = numberOrNull(row.clicks);
    return {
      campaign: cleanString(row.campaign_name, row.campaign_id || "Unnamed campaign"),
      spend,
      conversions: results,
      clicks,
      impressions: numberOrNull(row.impressions),
      cpa: safeDivide(spend, results),
    };
  }).sort((a, b) => (b.spend || 0) - (a.spend || 0));

  const spend = sumNumbers(campaigns, (row) => row.spend);
  const clicks = sumNumbers(campaigns, (row) => row.clicks);
  const impressions = sumNumbers(campaigns, (row) => row.impressions);
  const conversions = sumNumbers(campaigns, (row) => row.conversions);
  const dateRange = envDateRange(env);

  return {
    ad_account_id: normalizeMetaAccountId(env.LUMY_META_ADS_ACCOUNT_ID),
    currency: cleanString(accountJson.currency || env.LUMY_META_ADS_CURRENCY),
    date_range: dateRange.start_date || dateRange.end_date ? dateRange : undefined,
    metrics: {
      spend,
      clicks,
      impressions,
      results: conversions,
      cost_per_result: safeDivide(spend, conversions),
      cpc: safeDivide(spend, clicks),
      ctr: safeDivide(clicks, impressions),
    },
    top_campaigns: campaigns.slice(0, 5),
    exported_at: new Date().toISOString(),
  };
}

export async function fetchMetaAdsSnapshot(env = process.env, fetchImpl = globalThis.fetch) {
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");
  const accessToken = cleanString(env.LUMY_META_ADS_ACCESS_TOKEN);
  const accountId = normalizeMetaAccountId(env.LUMY_META_ADS_ACCOUNT_ID);
  if (!accessToken || !accountId) throw new Error("Meta Ads access token or ad account ID is missing.");

  const version = cleanString(env.LUMY_META_GRAPH_VERSION, META_GRAPH_VERSION);
  const base = `https://graph.facebook.com/${version}`;
  const accountUrl = new URL(`${base}/${accountId}`);
  accountUrl.searchParams.set("fields", "currency");

  let accountJson = {};
  try {
    accountJson = await jsonFetch(fetchImpl, accountUrl, bearerAuthOptions(accessToken));
  } catch {
    accountJson = {};
  }

  const insightsUrl = new URL(`${base}/${accountId}/insights`);
  insightsUrl.searchParams.set("fields", "campaign_id,campaign_name,spend,impressions,clicks,actions");
  insightsUrl.searchParams.set("date_preset", cleanString(env.LUMY_META_ADS_DATE_PRESET, "last_14d"));
  insightsUrl.searchParams.set("level", "campaign");
  insightsUrl.searchParams.set("limit", cleanString(env.LUMY_META_ADS_LIMIT, "20"));

  const json = await jsonFetch(fetchImpl, insightsUrl, bearerAuthOptions(accessToken));
  return metaInsightsToSnapshot(json, accountJson, env);
}
