const GOOGLE_ADS_PROXY_TARGET = "https://googleads.m.pipedream.net";
const DEFAULT_GOOGLE_ADS_API_VERSION = "v22";
const DEFAULT_META_GRAPH_VERSION = "v25.0";

interface PipedreamClient {
  listAccounts(args: { app: string; externalUserId: string }): Promise<unknown>;
  proxyRequest(args: {
    externalUserId: string;
    accountId: string;
    url: string;
    method: string;
    body?: unknown;
  }): Promise<unknown>;
}

interface PipedreamProviderClients {
  pipedream?: PipedreamClient;
  pipedream_external_user_id?: string;
  [key: string]: unknown;
}

function cleanString(value: unknown, fallback = ""): string {
  const cleaned = String(value ?? "").trim();
  return cleaned || fallback;
}

function stripCustomerId(value: unknown): string {
  return cleanString(value).replace(/^customers\//i, "").replace(/-/g, "");
}

function responseData(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const obj = payload as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") return obj.data;
  if (obj.body && typeof obj.body === "object") return obj.body;
  if (obj.response && typeof obj.response === "object") return obj.response;
  return payload;
}

function accountsFrom(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  const obj = payload as Record<string, unknown>;
  if (Array.isArray(obj?.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj?.accounts)) return obj.accounts as Record<string, unknown>[];
  return [];
}

function accountId(account: Record<string, unknown> = {}): string {
  return cleanString(account.id ?? account.account_id ?? account.accountId);
}

function normalizeMetaAccountId(value: unknown): string {
  return cleanString(value).replace(/^act_/i, "");
}

function firstCustomerId(accessiblePayload: unknown, env: NodeJS.ProcessEnv = process.env): string {
  const explicit = stripCustomerId(
    env.LUMY_PIPEDREAM_GOOGLE_ADS_CUSTOMER_ID ?? env.LUMY_GOOGLE_ADS_CUSTOMER_ID,
  );
  if (explicit) return explicit;
  const data = responseData(accessiblePayload) as Record<string, unknown>;
  const names = Array.isArray(data?.resourceNames)
    ? (data.resourceNames as string[])
    : Array.isArray(data?.resource_names)
      ? (data.resource_names as string[])
      : [];
  return stripCustomerId(names[0]);
}

function googleRows(payload: unknown): Record<string, unknown>[] {
  const data = responseData(payload);
  const chunks = Array.isArray(data) ? (data as unknown[]) : [data];
  return chunks.flatMap((chunk) => {
    const c = chunk as Record<string, unknown>;
    return Array.isArray(c?.results) ? (c.results as Record<string, unknown>[]) : [];
  });
}

function googleAdsQuery(env: NodeJS.ProcessEnv = process.env): string {
  return (
    cleanString(env.LUMY_PIPEDREAM_GOOGLE_ADS_GAQL ?? env.LUMY_GOOGLE_ADS_GAQL) ||
    [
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
    ].join(" ")
  );
}

function metaReadsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (String(env.LUMY_PIPEDREAM_ADS_READS_ENABLED ?? "").toLowerCase() === "true") return true;
  return String(env.LUMY_PIPEDREAM_META_ADS_READS_ENABLED ?? "").toLowerCase() === "true";
}

export function hasPipedreamAdsClient(providerClients: PipedreamProviderClients = {}): boolean {
  return Boolean(
    providerClients.pipedream &&
      typeof providerClients.pipedream.listAccounts === "function" &&
      typeof providerClients.pipedream.proxyRequest === "function" &&
      cleanString(providerClients.pipedream_external_user_id),
  );
}

function pipedreamAppSlugForProvider(provider: string, env: NodeJS.ProcessEnv = process.env): string {
  if (provider === "google") {
    return cleanString(env.LUMY_PIPEDREAM_GOOGLE_ADS_APP_SLUG, "google_ads");
  }
  if (provider === "meta") {
    return cleanString(env.LUMY_PIPEDREAM_META_ADS_APP_SLUG, "facebook_ads");
  }
  return "";
}

async function firstPipedreamAccount(
  provider: string,
  env: NodeJS.ProcessEnv,
  providerClients: PipedreamProviderClients,
): Promise<{ account: Record<string, unknown> | null; missing: string }> {
  const client = providerClients.pipedream!;
  const app = pipedreamAppSlugForProvider(provider, env);
  if (!app) return { account: null, missing: `${provider} Pipedream app slug is not configured` };

  const payload = await client.listAccounts({
    app,
    externalUserId: providerClients.pipedream_external_user_id!,
  });
  const account = accountsFrom(payload).find((item) => accountId(item)) ?? null;
  if (!account) {
    return { account: null, missing: `${provider} Pipedream account is not connected for this tester` };
  }
  return { account, missing: "" };
}

export async function fetchPipedreamGoogleAdsSnapshot(
  env: NodeJS.ProcessEnv = process.env,
  providerClients: PipedreamProviderClients = {},
): Promise<Record<string, unknown>> {
  if (!hasPipedreamAdsClient(providerClients)) {
    throw new Error("Pipedream Google Ads client or tester scope is not configured.");
  }
  const client = providerClients.pipedream!;
  const { account, missing } = await firstPipedreamAccount("google", env, providerClients);
  if (!account) throw new Error(missing);

  const pdAccountId = accountId(account);
  const version = cleanString(env.LUMY_GOOGLE_ADS_API_VERSION, DEFAULT_GOOGLE_ADS_API_VERSION);

  const accessible = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id!,
    accountId: pdAccountId,
    url: GOOGLE_ADS_PROXY_TARGET,
    method: "POST",
    body: { method: "get", url: `/${version}/customers:listAccessibleCustomers` },
  });

  const customerId = firstCustomerId(accessible, env);
  if (!customerId) throw new Error("Google Ads returned no accessible customer IDs for this tester.");

  const result = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id!,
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

  return {
    provider: "google_ads",
    customer_id: customerId,
    campaigns: rows,
    fetched_at: new Date().toISOString(),
  };
}

export async function fetchPipedreamMetaAdsSnapshot(
  env: NodeJS.ProcessEnv = process.env,
  providerClients: PipedreamProviderClients = {},
): Promise<Record<string, unknown>> {
  if (!metaReadsEnabled(env)) {
    throw new Error("Pipedream Meta Ads reads are disabled until ads_read scope is validated.");
  }
  if (!hasPipedreamAdsClient(providerClients)) {
    throw new Error("Pipedream Meta Ads client or tester scope is not configured.");
  }
  const client = providerClients.pipedream!;
  const { account, missing } = await firstPipedreamAccount("meta", env, providerClients);
  if (!account) throw new Error(missing);

  const pdAccountId = accountId(account);
  const version = cleanString(env.LUMY_META_GRAPH_VERSION, DEFAULT_META_GRAPH_VERSION);
  const graphBase = `https://graph.facebook.com/${version}`;

  const accountListUrl = new URL(`${graphBase}/me/adaccounts`);
  accountListUrl.searchParams.set("fields", "id,account_id,name,currency,account_status");
  accountListUrl.searchParams.set("limit", cleanString(env.LUMY_META_ADS_ACCOUNT_LIMIT, "100"));

  const accountsPayload = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id!,
    accountId: pdAccountId,
    url: accountListUrl.toString(),
    method: "GET",
  });

  const allAccounts = accountsFrom(
    (responseData(accountsPayload) as Record<string, unknown>)?.data ?? accountsPayload,
  );
  const requestedId = normalizeMetaAccountId(
    env.LUMY_PIPEDREAM_META_ADS_ACCOUNT_ID ?? env.LUMY_META_ADS_ACCOUNT_ID,
  );
  const selected = requestedId
    ? allAccounts.find((a) => normalizeMetaAccountId(a.id ?? a.account_id) === requestedId)
    : allAccounts[0];

  const selectedAccountId = normalizeMetaAccountId((selected as Record<string, unknown>)?.id ?? (selected as Record<string, unknown>)?.account_id);
  if (!selectedAccountId) throw new Error("Meta Graph returned no readable ad accounts for this tester.");

  const insightsUrl = new URL(`${graphBase}/act_${selectedAccountId}/insights`);
  insightsUrl.searchParams.set("fields", "campaign_id,campaign_name,spend,impressions,clicks,actions");
  insightsUrl.searchParams.set("date_preset", cleanString(env.LUMY_META_ADS_DATE_PRESET, "last_14d"));
  insightsUrl.searchParams.set("level", "campaign");
  insightsUrl.searchParams.set("limit", cleanString(env.LUMY_META_ADS_LIMIT, "20"));

  const insights = await client.proxyRequest({
    externalUserId: providerClients.pipedream_external_user_id!,
    accountId: pdAccountId,
    url: insightsUrl.toString(),
    method: "GET",
  });

  return {
    provider: "meta_ads",
    account_id: selectedAccountId,
    currency: (selected as Record<string, unknown>)?.currency ?? null,
    campaigns: accountsFrom((responseData(insights) as Record<string, unknown>)?.data ?? insights),
    fetched_at: new Date().toISOString(),
  };
}

export async function fetchPipedreamPaidAdsSnapshots(
  providers: string[] = [],
  env: NodeJS.ProcessEnv = process.env,
  providerClients: PipedreamProviderClients = {},
): Promise<Record<string, unknown>> {
  const output: Record<string, unknown> = {};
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
