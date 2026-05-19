const DEFAULT_GRAPH_VERSION = "v25.0";
const DEFAULT_SCOPES = ["ads_read"];

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function splitScopes(value) {
  const raw = cleanString(value);
  if (!raw) return DEFAULT_SCOPES;
  const scopes = raw.split(/[,\s]+/).map((scope) => scope.trim()).filter(Boolean);
  return scopes.length ? scopes : DEFAULT_SCOPES;
}

function numberOrNull(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

async function jsonFetch(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, options);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!response.ok || json?.error) {
    const message = json?.error?.message || json?.error_description || json?.raw || `HTTP ${response.status}`;
    throw new Error(String(message).slice(0, 240));
  }
  return json;
}

export function metaGraphVersion(env = process.env) {
  return cleanString(env.LUMY_META_GRAPH_VERSION, DEFAULT_GRAPH_VERSION);
}

export function hasMetaOAuthConfig(env = process.env) {
  return Boolean(cleanString(env.LUMY_META_APP_ID) && cleanString(env.LUMY_META_APP_SECRET));
}

export function metaOAuthStatus(env = process.env) {
  return {
    configured: hasMetaOAuthConfig(env),
    graph_version: metaGraphVersion(env),
    scopes: splitScopes(env.LUMY_META_OAUTH_SCOPES),
  };
}

export function buildMetaOAuthUrl({ state, redirectUri, env = process.env } = {}) {
  const appId = cleanString(env.LUMY_META_APP_ID);
  const cleanState = cleanString(state);
  const cleanRedirectUri = cleanString(redirectUri || env.LUMY_META_REDIRECT_URI);
  if (!appId) throw new Error("Meta App ID is not configured.");
  if (!cleanState) throw new Error("Meta OAuth state is required.");
  if (!cleanRedirectUri) throw new Error("Meta OAuth redirect URI is required.");
  const url = new URL(`https://www.facebook.com/${metaGraphVersion(env)}/dialog/oauth`);
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", cleanRedirectUri);
  url.searchParams.set("state", cleanState);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", splitScopes(env.LUMY_META_OAUTH_SCOPES).join(","));
  return url.toString();
}

export async function exchangeMetaCode({ code, redirectUri, env = process.env, fetchImpl = globalThis.fetch } = {}) {
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");
  const appId = cleanString(env.LUMY_META_APP_ID);
  const appSecret = cleanString(env.LUMY_META_APP_SECRET);
  const cleanCode = cleanString(code);
  const cleanRedirectUri = cleanString(redirectUri || env.LUMY_META_REDIRECT_URI);
  if (!appId || !appSecret) throw new Error("Meta OAuth app credentials are not configured.");
  if (!cleanCode) throw new Error("Meta OAuth code is missing.");
  if (!cleanRedirectUri) throw new Error("Meta OAuth redirect URI is required.");

  const tokenUrl = new URL(`https://graph.facebook.com/${metaGraphVersion(env)}/oauth/access_token`);
  tokenUrl.searchParams.set("client_id", appId);
  tokenUrl.searchParams.set("client_secret", appSecret);
  tokenUrl.searchParams.set("redirect_uri", cleanRedirectUri);
  tokenUrl.searchParams.set("code", cleanCode);
  const shortToken = await jsonFetch(fetchImpl, tokenUrl);

  const shortAccessToken = cleanString(shortToken.access_token);
  if (!shortAccessToken) throw new Error("Meta OAuth response did not include an access token.");

  const exchangeUrl = new URL(`https://graph.facebook.com/${metaGraphVersion(env)}/oauth/access_token`);
  exchangeUrl.searchParams.set("grant_type", "fb_exchange_token");
  exchangeUrl.searchParams.set("client_id", appId);
  exchangeUrl.searchParams.set("client_secret", appSecret);
  exchangeUrl.searchParams.set("fb_exchange_token", shortAccessToken);
  try {
    const longToken = await jsonFetch(fetchImpl, exchangeUrl);
    return {
      access_token: cleanString(longToken.access_token, shortAccessToken),
      token_type: cleanString(longToken.token_type, shortToken.token_type || "bearer"),
      expires_in: numberOrNull(longToken.expires_in) ?? numberOrNull(shortToken.expires_in),
      source: "long_lived_exchange",
    };
  } catch {
    return {
      access_token: shortAccessToken,
      token_type: cleanString(shortToken.token_type, "bearer"),
      expires_in: numberOrNull(shortToken.expires_in),
      source: "short_lived_token",
    };
  }
}

export async function fetchMetaUser(accessToken, env = process.env, fetchImpl = globalThis.fetch) {
  const token = cleanString(accessToken);
  if (!token) throw new Error("Meta access token is missing.");
  const url = new URL(`https://graph.facebook.com/${metaGraphVersion(env)}/me`);
  url.searchParams.set("fields", "id,name");
  return jsonFetch(fetchImpl, url, {
    headers: {
      authorization: `Bearer ${token}`,
    },
  });
}

export async function fetchMetaAdAccounts(accessToken, env = process.env, fetchImpl = globalThis.fetch) {
  const token = cleanString(accessToken);
  if (!token) throw new Error("Meta access token is missing.");
  const url = new URL(`https://graph.facebook.com/${metaGraphVersion(env)}/me/adaccounts`);
  url.searchParams.set("fields", "id,account_id,name,currency,account_status,timezone_name,business{name}");
  url.searchParams.set("limit", cleanString(env.LUMY_META_ADS_ACCOUNT_LIMIT, "100"));
  const json = await jsonFetch(fetchImpl, url, {
    headers: {
      authorization: `Bearer ${token}`,
    },
  });
  return Array.isArray(json.data) ? json.data : [];
}

export function normalizeMetaOAuthAccount(account = {}) {
  const id = cleanString(account.id);
  const accountId = cleanString(account.account_id);
  const normalizedId = id || (accountId ? `act_${accountId}` : "");
  return {
    id: normalizedId,
    account_id: accountId || normalizedId.replace(/^act_/, ""),
    name: cleanString(account.name, normalizedId || "Meta ad account"),
    currency: cleanString(account.currency),
    account_status: numberOrNull(account.account_status),
    timezone_name: cleanString(account.timezone_name),
    business_name: cleanString(account.business?.name),
  };
}

export function chooseMetaAdAccount(accounts = [], preferredAccountId = "") {
  const normalized = accounts.map(normalizeMetaOAuthAccount).filter((account) => account.id);
  const preferred = cleanString(preferredAccountId);
  if (preferred) {
    const match = normalized.find((account) => account.id === preferred || account.account_id === preferred.replace(/^act_/, ""));
    if (match) return match;
  }
  return normalized.find((account) => account.account_status === 1) || normalized[0] || null;
}
