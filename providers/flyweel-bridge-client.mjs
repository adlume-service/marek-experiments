import { createAdweaveMcpClient } from "./adweave-meta-readonly.mjs";
import { createPipeboardAdsMcpClient } from "./pipeboard-ads-readonly.mjs";

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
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

async function readJsonResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return parseFirstJsonBlock(text) || { raw: text };
  }
}

export function normalizeMcpToolResult(result = {}) {
  if (result?.structuredContent && typeof result.structuredContent === "object") {
    return result.structuredContent;
  }

  if (Array.isArray(result?.content)) {
    const text = result.content
      .filter((item) => item?.type === "text" && item.text)
      .map((item) => item.text)
      .join("\n")
      .trim();
    if (!text) return result;
    try {
      return JSON.parse(text);
    } catch {
      return parseFirstJsonBlock(text) || { raw: text };
    }
  }

  return result;
}

export function hasFlyweelBridgeConfig(env = process.env) {
  return Boolean(cleanString(env.LUMY_FLYWEEL_BRIDGE_URL))
    || Boolean(cleanString(env.LUMY_FLYWEEL_MCP_URL) && cleanString(env.LUMY_FLYWEEL_API_KEY));
}

export function flyweelBridgeStatus(env = process.env) {
  const url = cleanString(env.LUMY_FLYWEEL_BRIDGE_URL);
  const mcpUrl = cleanString(env.LUMY_FLYWEEL_MCP_URL);
  let host = "";
  try {
    host = (url || mcpUrl) ? new URL(url || mcpUrl).host : "";
  } catch {
    host = "invalid-url";
  }
  return {
    configured: Boolean(url) || Boolean(mcpUrl && cleanString(env.LUMY_FLYWEEL_API_KEY)),
    mode: mcpUrl && cleanString(env.LUMY_FLYWEEL_API_KEY) ? "remote_mcp_http" : (url ? "bridge_http" : "not_configured"),
    host: host || null,
    auth_configured: Boolean(cleanString(env.LUMY_FLYWEEL_API_KEY) || cleanString(env.LUMY_FLYWEEL_BRIDGE_TOKEN)),
  };
}

export function createFlyweelMcpHttpClient(env = process.env, fetchImpl = globalThis.fetch) {
  const mcpUrl = cleanString(env.LUMY_FLYWEEL_MCP_URL);
  const apiKey = cleanString(env.LUMY_FLYWEEL_API_KEY);
  if (!mcpUrl || !apiKey) return null;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  async function callTool(name, args = {}) {
    const response = await fetchImpl(mcpUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "accept": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: {
          name,
          arguments: args,
        },
      }),
    });
    const json = await readJsonResponse(response);
    if (!response.ok || json?.error) {
      const message = json?.error?.message || json?.error || json?.message || json?.raw || `Flyweel MCP HTTP ${response.status}`;
      throw new Error(String(message).slice(0, 240));
    }
    return normalizeMcpToolResult(json.result || json);
  }

  return {
    callTool,
    async queryMetrics(payload) {
      return callTool("query_metrics", payload);
    },
    async getSetupStatus() {
      return callTool("get_setup_status", {});
    },
    async getConnectionStatus(provider) {
      return callTool("get_connection_status", provider ? { provider } : {});
    },
    async getSyncStatus(provider) {
      return callTool("get_sync_status", provider ? { provider } : {});
    },
    async listAdAccounts(provider) {
      return callTool("list_ad_accounts", provider ? { provider } : {});
    },
    async connectAdPlatform(provider, source = "adlume-vision-mvp") {
      return callTool("connect_ad_platform", { provider, source });
    },
  };
}

export function createFlyweelBridgeClient(env = process.env, fetchImpl = globalThis.fetch) {
  const mcpClient = createFlyweelMcpHttpClient(env, fetchImpl);
  if (mcpClient) return mcpClient;

  const bridgeUrl = cleanString(env.LUMY_FLYWEEL_BRIDGE_URL);
  const bridgeToken = cleanString(env.LUMY_FLYWEEL_BRIDGE_TOKEN);
  if (!bridgeUrl) return null;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  return {
    async queryMetrics(payload) {
      const headers = { "content-type": "application/json" };
      if (bridgeToken) headers.authorization = `Bearer ${bridgeToken}`;
      const response = await fetchImpl(bridgeUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const json = await readJsonResponse(response);
      if (!response.ok) {
        const message = json?.error || json?.message || json?.raw || `Flyweel bridge HTTP ${response.status}`;
        throw new Error(String(message).slice(0, 240));
      }
      return json;
    },
  };
}

export function buildAdsProviderClients(env = process.env, fetchImpl = globalThis.fetch) {
  const flyweel = createFlyweelBridgeClient(env, fetchImpl);
  const pipeboard = createPipeboardAdsMcpClient(env, fetchImpl, "meta");
  const pipeboardGoogle = createPipeboardAdsMcpClient(env, fetchImpl, "google");
  const adweave = createAdweaveMcpClient(env, fetchImpl);
  return {
    ...(flyweel ? { flyweel } : {}),
    ...(pipeboard ? { pipeboard } : {}),
    ...(pipeboardGoogle ? { pipeboard_google: pipeboardGoogle } : {}),
    ...(adweave ? { adweave } : {}),
  };
}
