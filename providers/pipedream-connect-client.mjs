const DEFAULT_SCOPE = "connect:accounts:read connect:accounts:write connect:tokens:create connect:users:write";

const APP_SLUG_BY_PROVIDER = {
  google: "google_ads",
  meta: "facebook_graph_api",
  slack: "slack_v2",
};

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function environmentName(env = process.env) {
  const requested = cleanString(env.PIPEDREAM_ENVIRONMENT, "development").toLowerCase();
  return requested === "production" ? "production" : "development";
}

export function pipedreamExternalUserId(env = process.env, override = "") {
  return cleanString(override, cleanString(env.PIPEDREAM_EXTERNAL_USER_ID, "adlume-demo-tester"));
}

function apiBase(env = process.env) {
  return cleanString(env.PIPEDREAM_API_BASE_URL, "https://api.pipedream.com/v1").replace(/\/$/, "");
}

function connectBase(env = process.env) {
  return cleanString(env.PIPEDREAM_CONNECT_BASE_URL, "https://pipedream.com/_static/connect.html");
}

export function pipedreamAppSlugForProvider(provider, env = process.env) {
  const key = cleanString(provider).toLowerCase();
  return cleanString(env[`LUMY_PIPEDREAM_${key.toUpperCase()}_APP_SLUG`], APP_SLUG_BY_PROVIDER[key] || "");
}

export function hasPipedreamConnectConfig(env = process.env) {
  return Boolean(
    cleanString(env.PIPEDREAM_CLIENT_ID)
    && cleanString(env.PIPEDREAM_CLIENT_SECRET)
    && cleanString(env.PIPEDREAM_PROJECT_ID),
  );
}

export function pipedreamConnectStatus(env = process.env) {
  return {
    configured: hasPipedreamConnectConfig(env),
    environment: environmentName(env),
    project_id: cleanString(env.PIPEDREAM_PROJECT_ID) || null,
    external_user_id: pipedreamExternalUserId(env),
    google_ads_app_slug: pipedreamAppSlugForProvider("google", env) || null,
    meta_ads_app_slug: pipedreamAppSlugForProvider("meta", env) || null,
    slack_app_slug: pipedreamAppSlugForProvider("slack", env) || null,
  };
}

async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function assertFetch(fetchImpl) {
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");
}

function assertConfigured(env) {
  if (!hasPipedreamConnectConfig(env)) {
    throw new Error("Pipedream Connect is not configured.");
  }
}

async function requireOk(response, fallback) {
  const json = await readJsonResponse(response);
  if (!response.ok) {
    const message = json?.error_description || json?.error || json?.message || json?.raw || fallback;
    throw new Error(String(message).slice(0, 240));
  }
  return json;
}

export function createPipedreamConnectClient(env = process.env, fetchImpl = globalThis.fetch) {
  if (!hasPipedreamConnectConfig(env)) return null;
  assertFetch(fetchImpl);

  async function accessToken(scope = DEFAULT_SCOPE) {
    assertConfigured(env);
    const response = await fetchImpl(`${apiBase(env)}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: cleanString(env.PIPEDREAM_CLIENT_ID),
        client_secret: cleanString(env.PIPEDREAM_CLIENT_SECRET),
        scope,
      }),
    });
    const json = await requireOk(response, "Pipedream OAuth token request failed.");
    return json.access_token || json.token;
  }

  async function authHeaders(scope = DEFAULT_SCOPE) {
    const token = await accessToken(scope);
    return {
      authorization: `Bearer ${token}`,
      "x-pd-environment": environmentName(env),
    };
  }

  async function createConnectToken({
    externalUserId = "",
    successRedirectUri = "",
    errorRedirectUri = "",
    allowedOrigins = [],
    scope = "connect:accounts:read connect:accounts:write",
  } = {}) {
    const headers = await authHeaders("connect:tokens:create");
    const body = {
      external_user_id: pipedreamExternalUserId(env, externalUserId),
      scope,
    };
    if (successRedirectUri) body.success_redirect_uri = successRedirectUri;
    if (errorRedirectUri) body.error_redirect_uri = errorRedirectUri;
    if (allowedOrigins.length) body.allowed_origins = allowedOrigins;
    const response = await fetchImpl(`${apiBase(env)}/connect/${cleanString(env.PIPEDREAM_PROJECT_ID)}/tokens`, {
      method: "POST",
      headers: {
        ...headers,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    return requireOk(response, "Pipedream Connect token request failed.");
  }

  async function createConnectLink(provider, options = {}) {
    const appSlug = pipedreamAppSlugForProvider(provider, env);
    if (!appSlug) {
      throw new Error(`${provider} is not mapped to a Pipedream app slug.`);
    }
    const token = await createConnectToken(options);
    const link = new URL(token.connect_link_url || connectBase(env));
    link.searchParams.set("token", token.token);
    link.searchParams.set("connectLink", "true");
    link.searchParams.set("app", appSlug);
    if (options.oauthAppId) link.searchParams.set("oauthAppId", options.oauthAppId);
    return {
      ...token,
      provider,
      app_slug: appSlug,
      authorization_url: link.toString(),
    };
  }

  async function listAccounts({ app = "", externalUser = "", externalUserId = "" } = {}) {
    const headers = await authHeaders("connect:accounts:read");
    const url = new URL(`${apiBase(env)}/connect/${cleanString(env.PIPEDREAM_PROJECT_ID)}/accounts`);
    if (app) url.searchParams.set("app", app);
    const scopedUser = pipedreamExternalUserId(env, externalUser || externalUserId);
    if (scopedUser) url.searchParams.set("external_user_id", scopedUser);
    const response = await fetchImpl(url, { headers });
    return requireOk(response, "Pipedream account list request failed.");
  }

  async function listApps({ q = "", limit = 20 } = {}) {
    const headers = await authHeaders("connect:accounts:read");
    const url = new URL(`${apiBase(env)}/connect/apps`);
    if (q) url.searchParams.set("q", q);
    if (limit) url.searchParams.set("limit", String(limit));
    url.searchParams.set("sort_key", "featured_weight");
    url.searchParams.set("sort_direction", "desc");
    const response = await fetchImpl(url, { headers });
    return requireOk(response, "Pipedream app discovery request failed.");
  }

  async function deleteAccount(accountId) {
    const id = cleanString(accountId);
    if (!id) throw new Error("Pipedream account id is required.");
    const headers = await authHeaders("connect:accounts:write");
    const response = await fetchImpl(`${apiBase(env)}/connect/${cleanString(env.PIPEDREAM_PROJECT_ID)}/accounts/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers,
    });
    if (response.status === 204) return { ok: true, deleted: "account", account_id: id };
    await requireOk(response, "Pipedream account delete request failed.");
    return { ok: true, deleted: "account", account_id: id };
  }

  async function proxyRequest({
    externalUserId = "",
    accountId = "",
    url = "",
    method = "POST",
    body = {},
    headers: upstreamHeaders = {},
  } = {}) {
    const scopedUser = pipedreamExternalUserId(env, externalUserId);
    const account = cleanString(accountId);
    const target = cleanString(url);
    if (!scopedUser) throw new Error("Pipedream external user id is required.");
    if (!account) throw new Error("Pipedream account id is required.");
    if (!target) throw new Error("Pipedream proxy target URL is required.");
    const auth = await authHeaders("connect:proxy");
    const encodedTarget = Buffer.from(target).toString("base64url");
    const proxyUrl = new URL(`${apiBase(env)}/connect/${cleanString(env.PIPEDREAM_PROJECT_ID)}/proxy/${encodedTarget}`);
    proxyUrl.searchParams.set("external_user_id", scopedUser);
    proxyUrl.searchParams.set("account_id", account);
    const proxyHeaders = Object.fromEntries(
      Object.entries(upstreamHeaders || {})
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([key, value]) => [`x-pd-proxy-${key}`, String(value)]),
    );
    const init = {
      method,
      headers: {
        ...auth,
        ...proxyHeaders,
        "content-type": "application/json",
      },
    };
    if (!["GET", "HEAD"].includes(String(method).toUpperCase())) {
      init.body = JSON.stringify(body || {});
    }
    const response = await fetchImpl(proxyUrl, {
      ...init,
    });
    return requireOk(response, "Pipedream proxy request failed.");
  }

  async function deleteExternalUser(userId = pipedreamExternalUserId(env)) {
    const id = pipedreamExternalUserId(env, userId);
    if (!id) throw new Error("Pipedream external user id is required.");
    const headers = await authHeaders("connect:users:write");
    const response = await fetchImpl(`${apiBase(env)}/connect/${cleanString(env.PIPEDREAM_PROJECT_ID)}/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers,
    });
    if (response.status === 204) return { ok: true, deleted: "external_user", external_user_id: id };
    await requireOk(response, "Pipedream external user delete request failed.");
    return { ok: true, deleted: "external_user", external_user_id: id };
  }

  return {
    accessToken,
    createConnectToken,
    createConnectLink,
    listApps,
    listAccounts,
    proxyRequest,
    deleteAccount,
    deleteExternalUser,
  };
}
