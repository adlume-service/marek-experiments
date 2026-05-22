import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ENDPOINT = "https://mcp.adweave.ai/meta-ads-mcp";
const DEFAULT_RESOURCE_METADATA_URL = "https://mcp.adweave.ai/.well-known/oauth-protected-resource/meta-ads-mcp";
const DEFAULT_PROTOCOL_VERSION = "2025-06-18";

function clean(value, fallback = "") {
  const text = String(value || "").trim();
  return text || fallback;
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
  const value = String(name || "");
  const parts = value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const mutatingVerbs = new Set([
    "activate",
    "assign",
    "connect",
    "create",
    "delete",
    "disconnect",
    "duplicate",
    "launch",
    "pause",
    "post",
    "publish",
    "remove",
    "set",
    "update",
    "upload",
  ]);
  if (parts.some((part) => mutatingVerbs.has(part))) {
    return "write_candidate";
  }
  return "read_or_unknown";
}

async function fetchResourceMetadata(metadataUrl, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl(metadataUrl, { headers: { accept: "application/json" } });
  const body = await readResponseJson(response);
  return {
    ok: response.ok,
    status: response.status,
    url: metadataUrl,
    body,
  };
}

export async function runAdweaveMcpSmoke(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (!fetchImpl) throw new Error("fetch is not available in this runtime.");

  const endpoint = clean(options.endpoint || process.env.LUMY_ADWEAVE_MCP_URL, DEFAULT_ENDPOINT);
  const metadataUrl = clean(options.metadataUrl || process.env.LUMY_ADWEAVE_RESOURCE_METADATA_URL, DEFAULT_RESOURCE_METADATA_URL);
  const token = clean(options.token || process.env.LUMY_ADWEAVE_MCP_API_TOKEN || process.env.ADWEAVE_MCP_API_TOKEN);
  const protocolVersion = clean(options.protocolVersion || process.env.MCP_PROTOCOL_VERSION, DEFAULT_PROTOCOL_VERSION);

  const metadata = await fetchResourceMetadata(metadataUrl, fetchImpl).catch((error) => ({
    ok: false,
    status: 0,
    url: metadataUrl,
    error: error.message,
  }));

  if (!token) {
    return {
      ok: false,
      status: "token_missing",
      endpoint,
      metadata,
      next_step: "Generate an AdWeave API token in AdWeave Settings and run with ADWEAVE_MCP_API_TOKEN set. Do not paste the token into source files.",
    };
  }

  let requestId = 1;
  let sessionId = "";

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
    const nextSessionId = response.headers.get("mcp-session-id");
    if (nextSessionId) sessionId = nextSessionId;
    const body = await readResponseJson(response);
    if (!response.ok || body?.error) {
      const message = body?.error?.message || body?.message || body?.raw || `HTTP ${response.status}`;
      throw new Error(`${method} failed: ${String(message).slice(0, 240)}`);
    }
    return body.result || body;
  }

  const initialize = await jsonRpc("initialize", {
    protocolVersion,
    capabilities: {},
    clientInfo: {
      name: "adlume-adweave-readonly-smoke",
      version: "0.1.0",
    },
  });
  const toolsResult = await jsonRpc("tools/list", {});
  const tools = Array.isArray(toolsResult.tools) ? toolsResult.tools : [];
  const toolNames = tools.map((tool) => tool.name).filter(Boolean).sort();
  const writeCandidates = toolNames.filter((name) => classifyToolName(name) === "write_candidate");

  return {
    ok: true,
    status: "tools_listed_read_only",
    endpoint,
    metadata,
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

async function main() {
  const result = await runAdweaveMcpSmoke();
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
