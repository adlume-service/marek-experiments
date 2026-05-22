import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_PROTOCOL_VERSION = "2025-06-18";
const DEFAULT_ENDPOINTS = {
  meta: "https://meta-ads.mcp.pipeboard.co/",
  google: "https://google-ads.mcp.pipeboard.co/",
};

function clean(value, fallback = "") {
  const text = String(value || "").trim();
  return text || fallback;
}

function parsePlatformList(value = "both") {
  const raw = clean(value, "both").toLowerCase();
  if (raw === "both" || raw === "all") return ["meta", "google"];
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => Object.hasOwn(DEFAULT_ENDPOINTS, item));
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
      // Continue scanning. Some servers emit comments or non-JSON events.
    }
  }
  return null;
}

function endpointAuthTokenPresent(endpoint = "") {
  try {
    const url = new URL(endpoint);
    return url.searchParams.has("token");
  } catch {
    return false;
  }
}

function redactEndpoint(endpoint = "") {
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

async function readResponseJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return parseSseJson(text) || { raw: text.slice(0, 500) };
  }
}

function classifyToolName(name = "") {
  const parts = String(name || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const mutatingVerbs = new Set([
    "activate",
    "add",
    "adjust",
    "assign",
    "connect",
    "create",
    "delete",
    "disable",
    "duplicate",
    "enable",
    "launch",
    "mutate",
    "pause",
    "post",
    "publish",
    "remove",
    "schedule",
    "set",
    "update",
    "upload",
  ]);
  if (parts.some((part) => mutatingVerbs.has(part))) {
    return "write_candidate";
  }
  return "read_or_unknown";
}

function endpointFor(platform, options = {}) {
  if (platform === "meta") {
    return clean(
      options.metaEndpoint || process.env.LUMY_PIPEBOARD_META_MCP_URL || process.env.PIPEBOARD_META_MCP_URL,
      DEFAULT_ENDPOINTS.meta,
    );
  }
  return clean(
    options.googleEndpoint || process.env.LUMY_PIPEBOARD_GOOGLE_MCP_URL || process.env.PIPEBOARD_GOOGLE_MCP_URL,
    DEFAULT_ENDPOINTS.google,
  );
}

function tokenFor(platform, options = {}) {
  const generic = clean(options.token || process.env.LUMY_PIPEBOARD_MCP_API_TOKEN || process.env.PIPEBOARD_API_TOKEN);
  if (platform === "meta") {
    return clean(
      options.metaToken || process.env.LUMY_PIPEBOARD_META_MCP_API_TOKEN || process.env.PIPEBOARD_META_API_TOKEN,
      generic,
    );
  }
  return clean(
    options.googleToken || process.env.LUMY_PIPEBOARD_GOOGLE_MCP_API_TOKEN || process.env.PIPEBOARD_GOOGLE_API_TOKEN,
    generic,
  );
}

async function fetchEndpointStatus(endpoint, fetchImpl) {
  const response = await fetchImpl(endpoint, {
    method: "HEAD",
    headers: { accept: "application/json" },
  });
  return {
    ok: response.ok || response.status === 405 || response.status === 401,
    status: response.status,
    allow: response.headers.get("allow"),
    content_type: response.headers.get("content-type"),
    endpoint: redactEndpoint(endpoint),
  };
}

async function runPlatformSmoke(platform, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const endpoint = endpointFor(platform, options);
  const token = tokenFor(platform, options);
  const endpointHasToken = endpointAuthTokenPresent(endpoint);
  const protocolVersion = clean(options.protocolVersion || process.env.MCP_PROTOCOL_VERSION, DEFAULT_PROTOCOL_VERSION);

  const endpoint_status = await fetchEndpointStatus(endpoint, fetchImpl).catch((error) => ({
    ok: false,
    status: 0,
    endpoint: redactEndpoint(endpoint),
    error: error.message,
  }));

  // Token-scoped Pipeboard MCP URLs authenticate through the query string.
  if (!token && !endpointHasToken) {
    return {
      ok: false,
      platform,
      status: "token_missing",
      endpoint: redactEndpoint(endpoint),
      endpoint_status,
      next_step: "Create a scoped Pipeboard API token and run with PIPEBOARD_API_TOKEN set. Do not paste the token into source files.",
    };
  }

  if (token && /^https?:\/\//i.test(token)) {
    return {
      ok: false,
      platform,
      status: "token_looks_like_mcp_url",
      endpoint: redactEndpoint(endpoint),
      endpoint_status,
      next_step: "Copy the Pipeboard API Key, not the Meta Ads MCP or Google Ads MCP URL. The MCP URLs are already configured as endpoints.",
    };
  }

  let requestId = 1;
  let sessionId = "";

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
    const nextSessionId = response.headers.get("mcp-session-id");
    if (nextSessionId) sessionId = nextSessionId;
    const body = await readResponseJson(response);
    if (!response.ok || body?.error) {
      const message = body?.error?.message || body?.message || body?.raw || `HTTP ${response.status}`;
      throw new Error(`${platform} ${method} failed: ${String(message).slice(0, 240)}`);
    }
    return body.result || body;
  }

  const initialize = await jsonRpc("initialize", {
    protocolVersion,
    capabilities: {},
    clientInfo: {
      name: "adlume-pipeboard-readonly-smoke",
      version: "0.1.0",
    },
  });
  const toolsResult = await jsonRpc("tools/list", {});
  const tools = Array.isArray(toolsResult.tools) ? toolsResult.tools : [];
  const toolNames = tools.map((tool) => tool.name).filter(Boolean).sort();
  const writeCandidates = toolNames.filter((name) => classifyToolName(name) === "write_candidate");

  return {
    ok: true,
    platform,
    status: "tools_listed_read_only",
    endpoint: redactEndpoint(endpoint),
    endpoint_status,
    initialized_protocol: initialize.protocolVersion || protocolVersion,
    tool_count: tools.length,
    tool_names: toolNames,
    write_candidate_tool_count: writeCandidates.length,
    write_candidate_tool_names: writeCandidates,
    safety: {
      called_methods: ["initialize", "tools/list"],
      tool_calls_executed: 0,
      external_mutations: 0,
      token_printed: false,
    },
  };
}

export async function runPipeboardMcpSmoke(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  const platforms = parsePlatformList(options.platforms || process.env.PIPEBOARD_MCP_PLATFORM || "both");
  const results = [];
  for (const platform of platforms) {
    results.push(await runPlatformSmoke(platform, { ...options, fetchImpl }));
  }

  return {
    ok: results.length > 0 && results.every((result) => result.ok),
    status: results.every((result) => result.ok) ? "tools_listed_read_only" : "needs_token_or_auth",
    platforms,
    results,
    safety: {
      called_methods: results.flatMap((result) => result.safety?.called_methods || []),
      tool_calls_executed: 0,
      external_mutations: 0,
      token_printed: false,
    },
  };
}

async function main() {
  const result = await runPipeboardMcpSmoke();
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 2;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  });
}
