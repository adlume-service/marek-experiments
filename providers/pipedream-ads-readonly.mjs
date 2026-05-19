import { googleRowsToSnapshot, metaInsightsToSnapshot, normalizeMetaAccountId } from "./live-ads-readonly.mjs";
import { pipedreamAppSlugForProvider } from "./pipedream-connect-client.mjs";

const GOOGLE_ADS_PROXY_TARGET = "https://googleads.m.pipedream.net";
const DEFAULT_GOOGLE_ADS_API_VERSION = "v22";
const DEFAULT_META_GRAPH_VERSION = "v25.0";

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function stripCustomerId(value) {
  return cleanString(value).replace(/^customers\//i, "").replace(/-/g, "");
}

function responseData(payload) {
  if (!payload || typeof payload !== "object") return payload;
  if (payload.data && typeof payload.data === "object") return payload.data;
  if (payload.body && typeof payload.body === "object") return payload.body;
  if (payload.response && typeof payload.response === "object") return payload.response;
  return payload;
}

function accountsFrom(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.accounts)) return payload.accounts;
  return [];
}

function accountId(account = {}) {
  return cleanString(account.id || account.account_id || account.accountId);
}

function firstCustomerId(accessiblePayload, env = {}) {
  const explicit = stripCustomerId(env.LUMY_PIPEDREAM_GOOGLE_ADS_CUSTOMER_ID || env.LUMY_GOOGLE_ADS_CUSTOMER_ID);
  if (explicit) return explicit;
  const data = responseData(accessiblePayload);
  const names = Array.isArray(data?.resourceNames)
    ? data.resourceNames
    : Array.isArray(data?.resource_names)
      ? data.resource_names
      : [];
  return stripCustomerId(names[0]);
}

function googleRows(payload) {
  const data = responseData(payload);
  const chunks = Array.isArray(data) ? data : [data];
  return chunks.flatMap((chunk) => Array.isArray(chunk?.results) ? chunk.results : []);
}

function googleAdsQuery(env = {}) {
  return cleanString(env.LUMY_PIPEDREAM_GOOGLE_ADS_GAQL || env.LUMY_GOOGLE_ADS_GAQL) || [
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

function metaReadsEnabled(env = {}) {
  if (String(env.LUMY_PIPEDREAM_ADS_READS_ENABLED || "").toLowerCase() === "true") return true;
  return String(env.LUMY_PIPEDREAM_META_ADS_READS_ENABLED || "").toLowerCase() === "true";
}

export function hasPipedreamAdsClient(providerClients = {}) {
  return Boolean(
    providerClients.pipedream
    && typeof providerClients.pipedream.listAccounts === "function"
    && typeof providerClients.pipedream.proxyRequest === "function"
    && cleanString(providerClients.pipedream_external_user_id),
  );
}

async function firstPipedreamAccount(provider, env, providerClients) {
  const client = providerClients.pipedream;
  const app = pipedreamAppSlugForProvider(provider, env);
  if (!app) return { account: null, missing: `${provider} Pipedream app slug is not configured` };
  const payload = await client.listAccounts({
    app,
    externalUserId: providerClients.pipedream_external_user_id,
  });
  const account = accountsFrom(payload).find((item) => accountId(item));
  if (!account) return { account: null, missing: `${provider} Pipedream account is not connected for this tester` };
  return { account, missing: "" };
}

export async function fetchPipedreamGoogleAdsSnapshot(env = process.env, providerClients = {}) {
  if (!hasPipedreamAdsClient(providerClients)) {
    throw new Error("Pipedream Google Ads client or tester scope is not configured.");
  }
  const client = providerClients.pipedream;
  const { account, missing } = await firstPipedreamAccount("google", env, providerClients);
  if (!account) throw new Error(missing);
  const pdAccountId = accountId(account);
  const version = cleanString(env.LUMY_GOOGLE_ADS_API_VERSION, DEFAULT_GOOGLE_ADS_API_VERSION);

  const accessible = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id,
    accountId: pdAccountId,
    url: GOOGLE_ADS_PROXY_TARGET,
    method: "POST",
    body: {
      method: "get",
      url: `/${version}/customers:listAccessibleCustomers`,
    },
  });
  const customerId = firstCustomerId(accessible, env);
  if (!customerId) throw new Error("Google Ads returned no accessible customer IDs for this tester.");

  const result = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id,
    accountId: pdAccountId,
    url: GOOGLE_ADS_PROXY_TARGET,
    method: "POST",
    body: {
      method: "post",
      url: `/${version}/customers/${customerId}/googleAds:search`,
      data: { query: googleAdsQuery(env) },
    },
  });
  const rows = googleRows(result);
  if (!rows.length) throw new Error("Google Ads proxy read returned no campaign rows.");
  return googleRowsToSnapshot(rows, {
    ...env,
    LUMY_GOOGLE_ADS_CUSTOMER_ID: customerId,
  });
}

function metaGraphUrl(path, env = {}) {
  const version = cleanString(env.LUMY_META_GRAPH_VERSION, DEFAULT_META_GRAPH_VERSION);
  return `https://graph.facebook.com/${version}${path.startsWith("/") ? path : `/${path}`}`;
}

function metaAccounts(payload) {
  const data = responseData(payload);
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.data) ? data.data : [];
}

function selectMetaAccount(accounts = [], env = {}) {
  const requested = normalizeMetaAccountId(env.LUMY_PIPEDREAM_META_ADS_ACCOUNT_ID || env.LUMY_META_ADS_ACCOUNT_ID);
  if (requested) {
    return accounts.find((account) => normalizeMetaAccountId(account.id || account.account_id) === requested) || null;
  }
  return accounts.find((account) => normalizeMetaAccountId(account.id || account.account_id)) || null;
}

export async function fetchPipedreamMetaAdsSnapshot(env = process.env, providerClients = {}) {
  if (!metaReadsEnabled(env)) {
    throw new Error("Pipedream Meta Ads reads are disabled until ads_read scope is validated.");
  }
  if (!hasPipedreamAdsClient(providerClients)) {
    throw new Error("Pipedream Meta Ads client or tester scope is not configured.");
  }
  const client = providerClients.pipedream;
  const { account, missing } = await firstPipedreamAccount("meta", env, providerClients);
  if (!account) throw new Error(missing);
  const pdAccountId = accountId(account);

  const accountListUrl = new URL(metaGraphUrl("/me/adaccounts", env));
  accountListUrl.searchParams.set("fields", "id,account_id,name,currency,account_status");
  accountListUrl.searchParams.set("limit", cleanString(env.LUMY_META_ADS_ACCOUNT_LIMIT, "100"));
  const accountsPayload = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id,
    accountId: pdAccountId,
    url: accountListUrl.toString(),
    method: "GET",
  });
  const selected = selectMetaAccount(metaAccounts(accountsPayload), env);
  const selectedAccountId = normalizeMetaAccountId(selected?.id || selected?.account_id);
  if (!selectedAccountId) throw new Error("Meta Graph returned no readable ad accounts for this tester.");

  const insightsUrl = new URL(metaGraphUrl(`/${selectedAccountId}/insights`, env));
  insightsUrl.searchParams.set("fields", "campaign_id,campaign_name,spend,impressions,clicks,actions");
  insightsUrl.searchParams.set("date_preset", cleanString(env.LUMY_META_ADS_DATE_PRESET, "last_14d"));
  insightsUrl.searchParams.set("level", "campaign");
  insightsUrl.searchParams.set("limit", cleanString(env.LUMY_META_ADS_LIMIT, "20"));
  const insights = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id,
    accountId: pdAccountId,
    url: insightsUrl.toString(),
    method: "GET",
  });
  return metaInsightsToSnapshot(insights, selected, {
    ...env,
    LUMY_META_ADS_ACCOUNT_ID: selectedAccountId,
    LUMY_META_ADS_CURRENCY: selected?.currency || env.LUMY_META_ADS_CURRENCY,
  });
}

export async function fetchPipedreamPaidAdsSnapshots(providers = [], env = process.env, providerClients = {}) {
  const output = {};
  for (const provider of providers) {
    if (provider === "Google Ads") {
      output[provider] = await fetchPipedreamGoogleAdsSnapshot(env, providerClients);
    } else if (provider === "Meta Ads") {
      if (!metaReadsEnabled(env)) continue;
      output[provider] = await fetchPipedreamMetaAdsSnapshot(env, providerClients);
    }
  }
  return output;
}
