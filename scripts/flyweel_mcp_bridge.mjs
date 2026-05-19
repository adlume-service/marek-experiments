import http from "node:http";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";

const BRIDGE_VERSION = "0.1.0";
const DEFAULT_PROTOCOL_VERSION = "2024-11-05";
const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_MAX_BODY_BYTES = 1000000;

function cleanString(value, fallback = "") {
  const cleaned = String(value || "").trim();
  return cleaned || fallback;
}

function asPositiveInteger(value, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function defaultMcpCommand() {
  return fileURLToPath(new URL("../../../scripts/run_flyweel_mcp.sh", import.meta.url));
}

function parseArgs(value) {
  const raw = cleanString(value);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item));
  } catch {
    return raw.split(" ").filter(Boolean);
  }
  return [];
}

export function bridgeConfig(env = process.env) {
  const command = cleanString(env.LUMY_FLYWEEL_MCP_COMMAND, defaultMcpCommand());
  return {
    host: cleanString(env.LUMY_FLYWEEL_BRIDGE_HOST, "127.0.0.1"),
    port: asPositiveInteger(env.LUMY_FLYWEEL_BRIDGE_PORT, 8787),
    token: cleanString(env.LUMY_FLYWEEL_BRIDGE_TOKEN),
    mcpCommand: command,
    mcpArgs: parseArgs(env.LUMY_FLYWEEL_MCP_ARGS),
    timeoutMs: asPositiveInteger(env.LUMY_FLYWEEL_MCP_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
    maxBodyBytes: asPositiveInteger(env.LUMY_FLYWEEL_BRIDGE_MAX_BODY_BYTES, DEFAULT_MAX_BODY_BYTES),
  };
}

function jsonResponse(res, statusCode, body) {
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body));
}

function isAuthorized(req, token) {
  if (!token) return true;
  const header = cleanString(req.headers.authorization);
  return header === `Bearer ${token}`;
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
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "\"") {
        inString = false;
      }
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

async function readRequestJson(req, maxBodyBytes) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBodyBytes) {
      const error = new Error("Request body is too large.");
      error.statusCode = 413;
      throw error;
    }
  }
  if (!body.trim()) return {};
  try {
    return JSON.parse(body);
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

export function normalizeMcpToolResult(result) {
  if (result?.structuredContent && typeof result.structuredContent === "object") {
    return result.structuredContent;
  }

  if (result?.content && Array.isArray(result.content)) {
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

export function validateQueryMetricsPayload(payload = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return "Payload must be a JSON object.";
  }
  if (!Array.isArray(payload.queries) || !payload.queries.length) {
    return "Payload must include a non-empty queries array.";
  }
  return "";
}

function mcpProcessEnv(env = process.env) {
  const merged = { ...env };
  if (!merged.npm_config_cache) {
    merged.npm_config_cache = `${os.tmpdir()}/adlume-flyweel-mcp-npm-cache`;
  }
  return merged;
}

export async function callMcpToolViaStdio({
  command,
  args = [],
  toolName,
  toolArgs,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  env = process.env,
}) {
  if (!command || !existsSync(command)) {
    throw new Error("Flyweel MCP command is not available.");
  }

  return await new Promise((resolve, reject) => {
    let nextId = 1;
    let stdoutBuffer = "";
    let stderrBuffer = "";
    let settled = false;
    const pending = new Map();
    const child = spawn(command, args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: mcpProcessEnv(env),
      shell: false,
    });

    const cleanup = () => {
      for (const { reject: rejectPending } of pending.values()) {
        rejectPending(new Error("Flyweel MCP process ended before responding."));
      }
      pending.clear();
      if (!child.killed) child.kill("SIGTERM");
    };

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn(value);
    };

    const request = (method, params = {}) => new Promise((resolveRequest, rejectRequest) => {
      const id = nextId;
      nextId += 1;
      pending.set(id, { resolve: resolveRequest, reject: rejectRequest });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });

    const timer = setTimeout(() => {
      const hint = stderrBuffer.trim().slice(-500);
      finish(reject, new Error(`Flyweel MCP call timed out.${hint ? ` ${hint}` : ""}`));
    }, timeoutMs);

    child.on("error", (error) => {
      clearTimeout(timer);
      finish(reject, error);
    });

    child.stderr.on("data", (chunk) => {
      stderrBuffer += chunk.toString("utf8");
      if (stderrBuffer.length > 4000) stderrBuffer = stderrBuffer.slice(-4000);
    });

    child.stdout.on("data", (chunk) => {
      stdoutBuffer += chunk.toString("utf8");
      let newlineIndex = stdoutBuffer.indexOf("\n");
      while (newlineIndex >= 0) {
        const line = stdoutBuffer.slice(0, newlineIndex).trim();
        stdoutBuffer = stdoutBuffer.slice(newlineIndex + 1);
        newlineIndex = stdoutBuffer.indexOf("\n");
        if (!line.startsWith("{")) continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          continue;
        }
        if (!message.id || !pending.has(message.id)) continue;
        const callbacks = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) {
          callbacks.reject(new Error(message.error.message || "Flyweel MCP tool call failed."));
        } else {
          callbacks.resolve(message.result);
        }
      }
    });

    child.on("exit", (code) => {
      clearTimeout(timer);
      if (settled) return;
      const message = stderrBuffer.trim().slice(-500) || `Flyweel MCP process exited with code ${code}.`;
      finish(reject, new Error(message));
    });

    (async () => {
      try {
        await request("initialize", {
          protocolVersion: DEFAULT_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: {
            name: "adlume-flyweel-bridge",
            version: BRIDGE_VERSION,
          },
        });
        child.stdin.write(`${JSON.stringify({
          jsonrpc: "2.0",
          method: "notifications/initialized",
          params: {},
        })}\n`);
        const result = await request("tools/call", {
          name: toolName,
          arguments: toolArgs,
        });
        clearTimeout(timer);
        finish(resolve, normalizeMcpToolResult(result));
      } catch (error) {
        clearTimeout(timer);
        finish(reject, error);
      }
    })();
  });
}

export function createBridgeServer(options = {}) {
  const config = options.config || bridgeConfig(options.env || process.env);
  const callTool = options.callTool || ((toolName, toolArgs) => callMcpToolViaStdio({
    command: config.mcpCommand,
    args: config.mcpArgs,
    toolName,
    toolArgs,
    timeoutMs: config.timeoutMs,
    env: options.env || process.env,
  }));

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (req.method === "GET" && url.pathname === "/health") {
        jsonResponse(res, 200, {
          ok: true,
          bridge: "flyweel_mcp",
          version: BRIDGE_VERSION,
          auth_configured: Boolean(config.token),
          mcp_command_available: Boolean(config.mcpCommand && existsSync(config.mcpCommand)),
        });
        return;
      }

      if (req.method !== "POST" || !["/", "/query_metrics"].includes(url.pathname)) {
        jsonResponse(res, 404, { error: "Not found." });
        return;
      }

      if (!isAuthorized(req, config.token)) {
        jsonResponse(res, 401, { error: "Unauthorized." });
        return;
      }

      const payload = await readRequestJson(req, config.maxBodyBytes);
      const validationError = validateQueryMetricsPayload(payload);
      if (validationError) {
        jsonResponse(res, 400, { error: validationError });
        return;
      }

      const result = await callTool("query_metrics", payload);
      jsonResponse(res, 200, result);
    } catch (error) {
      const statusCode = error.statusCode || 502;
      jsonResponse(res, statusCode, {
        error: cleanString(error.message, "Flyweel bridge request failed.").slice(0, 500),
      });
    }
  });
}

export async function startBridgeServer(options = {}) {
  const config = options.config || bridgeConfig(options.env || process.env);
  const server = createBridgeServer({ ...options, config });
  await new Promise((resolve) => server.listen(config.port, config.host, resolve));
  return {
    server,
    url: `http://${config.host}:${config.port}/query_metrics`,
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const { url } = await startBridgeServer();
  process.stdout.write(`Flyweel MCP bridge listening at ${url}\n`);
}
