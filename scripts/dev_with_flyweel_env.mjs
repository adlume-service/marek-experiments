import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function findMcpConfig(startDir) {
  let current = startDir;
  for (let index = 0; index < 5; index += 1) {
    const candidate = path.join(current, ".mcp.local.json");
    if (existsSync(candidate)) return candidate;
    const next = path.dirname(current);
    if (next === current) break;
    current = next;
  }
  return "";
}

function flyweelConfig(configPath) {
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  return config.mcpServers?.["flyweel-mcp-server"] || config.mcpServers?.flyweel || null;
}

const configPath = findMcpConfig(ROOT);
if (!configPath) {
  console.error("Missing .mcp.local.json. Run this from the Biznes workspace with Flyweel MCP configured.");
  process.exit(1);
}

const config = flyweelConfig(configPath);
const url = config?.url;
const apiKey = config?.headers?.["X-API-Key"]
  || config?.env?.LUMY_FLYWEEL_API_KEY
  || (() => {
    const args = config?.args || [];
    const index = args.indexOf("--api-key");
    return index >= 0 ? args[index + 1] : "";
  })();

if (!url || !apiKey) {
  console.error("Flyweel MCP URL or API key is missing from .mcp.local.json.");
  process.exit(1);
}

const env = {
  ...process.env,
  PORT: process.env.PORT || "5207",
  LUMY_ADS_PROVIDER: process.env.LUMY_ADS_PROVIDER || "auto",
  LUMY_FLYWEEL_MCP_URL: url,
  LUMY_FLYWEEL_API_KEY: apiKey,
  LUMY_FLYWEEL_DATE_PRESET: process.env.LUMY_FLYWEEL_DATE_PRESET || "last_14_days",
  LUMY_FLYWEEL_QUERY_LIMIT: process.env.LUMY_FLYWEEL_QUERY_LIMIT || "50",
  LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED: process.env.LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED || "false",
};

console.log(`Flyweel MCP env loaded from ${configPath}`);
console.log(`Starting Lumy locally on port ${env.PORT}. API key is not printed.`);

const child = spawn(process.execPath, ["server.mjs"], {
  cwd: ROOT,
  env,
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code || 0);
});
