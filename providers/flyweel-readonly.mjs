const CHANNEL_TO_PROVIDER = {
  google: "Google Ads",
  "google ads": "Google Ads",
  meta: "Meta Ads",
  "meta ads": "Meta Ads",
  facebook: "Meta Ads",
  "facebook ads": "Meta Ads",
};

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
  const left = numberOrNull(numerator);
  const right = numberOrNull(denominator);
  if (left === null || right === null || right === 0) return null;
  return left / right;
}

function normalizeProvider(value) {
  return CHANNEL_TO_PROVIDER[cleanString(value).toLowerCase()] || "";
}

function normalizeFilterList(value) {
  return String(value || "")
    .split(",")
    .map((item) => cleanString(item).toLowerCase())
    .filter(Boolean);
}

function providerAccountFilters(provider, env = {}) {
  const providerKey = provider === "Meta Ads" ? "META" : provider === "Google Ads" ? "GOOGLE" : "";
  return [
    ...normalizeFilterList(env.LUMY_FLYWEEL_ACCOUNT_FILTER),
    ...normalizeFilterList(providerKey ? env[`LUMY_${providerKey}_FLYWEEL_ACCOUNT_FILTER`] : ""),
    ...normalizeFilterList(providerKey ? env[`LUMY_${providerKey}_ADS_ACCOUNT_FILTER`] : ""),
  ];
}

function rowMatchesAccountFilters(row = {}, filters = []) {
  if (!filters.length) return true;
  const accountText = [
    row.account,
    row.account_id,
    row.account_name,
    row.ad_account_id,
  ].map((value) => cleanString(value).toLowerCase()).filter(Boolean).join(" ");
  return filters.some((filter) => accountText.includes(filter));
}

function envDateRange(env = {}) {
  return {
    preset: cleanString(env.LUMY_FLYWEEL_DATE_PRESET, "last_14_days"),
    start: cleanString(env.LUMY_PROVIDER_START_DATE) || undefined,
    end: cleanString(env.LUMY_PROVIDER_END_DATE) || undefined,
  };
}

export function hasFlyweelClient(providerClients = {}) {
  return typeof providerClients.flyweel?.queryMetrics === "function";
}

export function buildFlyweelAdsQuery(env = {}) {
  const range = envDateRange(env);
  return {
    dataSource: "ads",
    metrics: [
      "spend",
      "impressions",
      "clicks",
      "conversions",
      "conversion_rate",
      "ctr",
      "cpc",
      "cost_per_conversion",
      "purchase_roas",
      "actions",
      "action_values",
      "cost_per_action_type",
      "leads",
      "purchases",
      "registration",
      "add_to_cart",
      "initiate_checkout",
    ],
    dimensions: [
      "channel",
      "account",
      "campaign",
      "objective",
      "currency",
    ],
    dateRange: range.start && range.end
      ? { start: range.start, end: range.end }
      : { preset: range.preset },
    orderBy: { column: "spend", direction: "desc" },
    limit: Number(env.LUMY_FLYWEEL_QUERY_LIMIT || 50),
  };
}

function responseRows(response) {
  const first = Array.isArray(response?.results) ? response.results.find((result) => result?.success) : null;
  return Array.isArray(first?.data?.data) ? first.data.data : [];
}

function dateRangeFromEnv(env = {}) {
  const range = envDateRange(env);
  if (range.start && range.end) return { start_date: range.start, end_date: range.end };
  return { preset: range.preset };
}

function rowConversions(row = {}) {
  return numberOrNull(row.conversions)
    ?? numberOrNull(row.leads)
    ?? numberOrNull(row.purchases);
}

function conversionBreakdownFromRow(row = {}) {
  return {
    conversions: numberOrNull(row.conversions),
    purchases: numberOrNull(row.purchases),
    leads: numberOrNull(row.leads),
    registration: numberOrNull(row.registration),
    add_to_cart: numberOrNull(row.add_to_cart),
    initiate_checkout: numberOrNull(row.initiate_checkout),
    actions: numberOrNull(row.actions),
    action_values: numberOrNull(row.action_values),
  };
}

function accountSummaryFromCampaigns(campaigns = [], filters = []) {
  const accountMap = campaigns.reduce((acc, row) => {
    const account = cleanString(row.account);
    if (!account) return acc;
    if (!acc.has(account)) acc.set(account, { account, campaign_count: 0, spend: 0, conversions: 0 });
    const item = acc.get(account);
    item.campaign_count += 1;
    item.spend += row.spend || 0;
    item.conversions += row.conversions || 0;
    return acc;
  }, new Map());
  const accounts = [...accountMap.values()].sort((a, b) => (b.spend || 0) - (a.spend || 0));
  const status = filters.length
    ? "filtered"
    : accounts.length > 1
      ? "mixed_accounts"
      : accounts.length === 1
        ? "single_account"
        : "unknown";
  return {
    status,
    account_count: accounts.length,
    accounts: accounts.slice(0, 8),
    filter: filters.length ? filters.join(",") : null,
  };
}

function snapshotFromRows(provider, rows, env = {}, options = {}) {
  const accountFilters = options.accountFilters || [];
  const campaigns = rows
    .map((row) => {
      const spend = numberOrNull(row.spend);
      const conversions = rowConversions(row);
      const purchases = numberOrNull(row.purchases);
      const leads = numberOrNull(row.leads);
      return {
        campaign: cleanString(row.campaign, row.campaign_id || "Unnamed campaign"),
        campaign_id: cleanString(row.campaign_id) || null,
        account: cleanString(row.account) || null,
        objective: cleanString(row.objective) || null,
        spend,
        impressions: numberOrNull(row.impressions),
        clicks: numberOrNull(row.clicks),
        conversions,
        leads,
        purchases,
        registration: numberOrNull(row.registration),
        add_to_cart: numberOrNull(row.add_to_cart),
        initiate_checkout: numberOrNull(row.initiate_checkout),
        actions: numberOrNull(row.actions),
        action_values: numberOrNull(row.action_values),
        cpa: numberOrNull(row.cost_per_conversion),
        roas: numberOrNull(row.purchase_roas),
        conversion_breakdown: conversionBreakdownFromRow(row),
      };
    })
    .filter((row) => row.spend !== null || row.clicks !== null || row.impressions !== null || row.conversions !== null)
    .sort((a, b) => (b.spend || 0) - (a.spend || 0));

  const accountScope = accountSummaryFromCampaigns(campaigns, accountFilters);
  const totals = campaigns.reduce((acc, row) => {
    acc.spend += row.spend || 0;
    acc.impressions += row.impressions || 0;
    acc.clicks += row.clicks || 0;
    acc.conversions += row.conversions || 0;
    acc.leads += row.leads || 0;
    acc.purchases += row.purchases || 0;
    acc.registration += row.registration || 0;
    acc.add_to_cart += row.add_to_cart || 0;
    acc.initiate_checkout += row.initiate_checkout || 0;
    acc.actions += row.actions || 0;
    acc.action_values += row.action_values || 0;
    return acc;
  }, {
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    leads: 0,
    purchases: 0,
    registration: 0,
    add_to_cart: 0,
    initiate_checkout: 0,
    actions: 0,
    action_values: 0,
  });

  const currency = cleanString(campaigns.find((row) => row.currency)?.currency)
    || cleanString(rows.find((row) => row.currency)?.currency)
    || cleanString(env.LUMY_FLYWEEL_CURRENCY);
  const objectiveCounts = campaigns.reduce((acc, row) => {
    if (!row.objective) return acc;
    acc[row.objective] = (acc[row.objective] || 0) + 1;
    return acc;
  }, {});

  return {
    account_id: accountScope.accounts[0]?.account || provider,
    account_name: accountScope.accounts[0]?.account || null,
    account_scope: accountScope,
    currency,
    date_range: dateRangeFromEnv(env),
    metrics: {
      spend: totals.spend,
      impressions: totals.impressions,
      clicks: totals.clicks,
      conversions: totals.conversions,
      leads: totals.leads,
      purchases: totals.purchases,
      registration: totals.registration,
      add_to_cart: totals.add_to_cart,
      initiate_checkout: totals.initiate_checkout,
      actions: totals.actions,
      action_values: totals.action_values,
      cpa: safeDivide(totals.spend, totals.conversions),
      cost_per_purchase: safeDivide(totals.spend, totals.purchases),
      conversion_rate: safeDivide(totals.conversions * 100, totals.clicks),
    },
    objective_summary: Object.entries(objectiveCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([objective, count]) => ({ objective, campaign_count: count })),
    conversion_breakdown: {
      conversions: totals.conversions,
      purchases: totals.purchases,
      leads: totals.leads,
      registration: totals.registration,
      add_to_cart: totals.add_to_cart,
      initiate_checkout: totals.initiate_checkout,
      actions: totals.actions,
      action_values: totals.action_values,
    },
    top_campaigns: campaigns.slice(0, 5),
    exported_at: new Date().toISOString(),
  };
}

export async function fetchFlyweelPaidAdsSnapshots(requestedProviders = [], env = {}, providerClients = {}) {
  if (!hasFlyweelClient(providerClients)) {
    throw new Error("Flyweel MCP client is not available in this runtime.");
  }

  const response = await providerClients.flyweel.queryMetrics({
    queries: [buildFlyweelAdsQuery(env)],
  });
  const requested = new Set(requestedProviders);
  const grouped = new Map();
  for (const row of responseRows(response)) {
    const provider = normalizeProvider(row.channel);
    if (!provider || !requested.has(provider)) continue;
    const filters = providerAccountFilters(provider, env);
    if (!rowMatchesAccountFilters(row, filters)) continue;
    if (!grouped.has(provider)) grouped.set(provider, []);
    grouped.get(provider).push(row);
  }

  const snapshots = {};
  for (const provider of requested) {
    const rows = grouped.get(provider) || [];
    if (rows.length) {
      snapshots[provider] = snapshotFromRows(provider, rows, env, {
        accountFilters: providerAccountFilters(provider, env),
      });
    }
  }
  return snapshots;
}
