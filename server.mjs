import { createServer } from "node:http";
import { readFile, writeFile, mkdir, appendFile, stat, rm } from "node:fs/promises";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { collectProviderEvidence } from "./providers/read-only-snapshots.mjs";
import { adweaveAccountId, adweaveMetaStatus, hasAdweaveConfig, rowsFromAdweavePayload, selectAdweaveMetaAccount } from "./providers/adweave-meta-readonly.mjs";
import { adsProviderStatus } from "./providers/ads-provider.mjs";
import { listProviderExecutionActions, providerExecutionStackStatus } from "./providers/execution-action-registry.mjs";
import { buildAdsProviderClients, createFlyweelBridgeClient, flyweelBridgeStatus } from "./providers/flyweel-bridge-client.mjs";
import { executeGtmAction, gtmFullAdapterStatus, listGtmFullCapabilities } from "./providers/gtm-full-adapter.mjs";
import { normalizeAdsIntegrationReadiness } from "./providers/integration-readiness.mjs";
import { hasGoogleAdsLiveConfig, hasMetaAdsLiveConfig } from "./providers/live-ads-readonly.mjs";
import { buildMetaOAuthUrl, chooseMetaAdAccount, exchangeMetaCode, fetchMetaAdAccounts, fetchMetaUser, hasMetaOAuthConfig, metaOAuthStatus } from "./providers/meta-oauth-client.mjs";
import { hasPipeboardConfig, pipeboardAccountId, pipeboardEndpointFor, pipeboardGoogleStatus, pipeboardMetaStatus, pipeboardTokenFor, redactPipeboardEndpoint, rowsFromPipeboardPayload, selectPipeboardMetaAccount } from "./providers/pipeboard-ads-readonly.mjs";
import { createPipedreamConnectClient, hasPipedreamConnectConfig, pipedreamAppSlugForProvider, pipedreamConnectStatus, pipedreamExternalUserId } from "./providers/pipedream-connect-client.mjs";
import { PILOT_FEEDBACK_QUESTIONS, gradePilotAudit } from "./pilot-quality.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const require = createRequire(import.meta.url);
const IS_CLI_ENTRYPOINT = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

function loadLocalEnv() {
  for (const fileName of [".env.local", ".env"]) {
    const envPath = path.join(ROOT, fileName);
    if (!existsSync(envPath)) continue;
    const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const [key, ...rest] = trimmed.split("=");
      if (process.env[key]) continue;
      process.env[key] = rest.join("=").replace(/^["']|["']$/g, "");
    }
  }
}

loadLocalEnv();

const STATE_DIR = path.join(ROOT, "demo", "state");
const AUDIT_DIR = path.join(STATE_DIR, "audits");
const TASK_DIR = path.join(STATE_DIR, "tasks");
const APPROVAL_DIR = path.join(STATE_DIR, "approvals");
const GTM_PROPOSAL_DIR = path.join(STATE_DIR, "gtm_proposals");
const CONTEXT_DIR = path.join(STATE_DIR, "contexts");
const PILOT_REVIEW_DIR = path.join(STATE_DIR, "pilot_reviews");
const SCREENSHOT_DIR = path.join(STATE_DIR, "screenshots");
const AUDIT_TASK_CATALOG_FILE = path.join(ROOT, "data", "audit-task-catalog.json");
const CREDENTIALS_DIR = path.join(ROOT, ".credentials");
const SLACK_INSTALLATION_FILE = path.join(CREDENTIALS_DIR, "slack_installation.json");
const SLACK_OAUTH_STATE_FILE = path.join(CREDENTIALS_DIR, "slack_oauth_state.json");
const SLACK_NOTIFICATION_FILE = path.join(CREDENTIALS_DIR, "slack_notifications.json");
const SLACK_INSTALLATIONS_FILE = path.join(CREDENTIALS_DIR, "slack_installations.json");
const SLACK_WORKSPACES_FILE = path.join(CREDENTIALS_DIR, "slack_workspaces.json");
const META_OAUTH_STATE_FILE = path.join(CREDENTIALS_DIR, "meta_oauth_states.json");
const META_CONNECTIONS_FILE = path.join(CREDENTIALS_DIR, "meta_connections.json");
const TESTER_COOKIE_NAME = "lumy_tester_id";
const DECISION_LOG = path.join(STATE_DIR, "decisions.jsonl");
const TASK_LOG = path.join(STATE_DIR, "tasks.jsonl");
const CHAT_LOG = path.join(STATE_DIR, "chat.jsonl");
const PORT = Number(process.env.PORT || 5187);
const HOST = process.env.HOST || (process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1");
const DISPLAY_HOST = HOST === "0.0.0.0" ? "127.0.0.1" : HOST;
const STORAGE_BACKEND = (process.env.STORAGE_BACKEND || (process.env.K_SERVICE ? "firestore" : "local")).toLowerCase();
const FIRESTORE_NAMESPACE = process.env.FIRESTORE_NAMESPACE || "adlume_vision_mvp";
const AUDIT_MODES = new Set(["site", "full"]);
const AUDIT_SOURCES = new Set(["GA4", "GTM", "Google Ads", "Meta Ads", "Slack", "Teams", "Mail"]);
const MARKETING_AUDIT_SOURCES = new Set(["GA4", "GTM", "Google Ads", "Meta Ads"]);
const TASK_ACTIONS = new Set(["approve", "start", "block", "done", "reset"]);
const GTM_SLACK_COMMAND_ACTIONS = new Set(["prepare", "approve_write", "approve_delete", "approve_publish", "reject", "why", "status"]);
const TASK_BOARD_STATUSES = new Set(["to_do", "in_progress", "needs_action", "done"]);
const AUDIT_CONTRACT_VERSION = "audit_contract_v1";
const AUDIT_SCORECARD_VERSION = "audit_scorecard_v1";
const AUDIT_FINDING_AREAS = new Set(["offer", "cta", "tracking", "conversion_mapping", "paid_performance", "data_quality", "context", "proof"]);
const AUDIT_SEVERITIES = new Set(["critical", "high", "medium", "low"]);
const AUDIT_CONFIDENCE = new Set(["low", "medium", "high"]);
const AUDIT_TASK_TYPES = new Set(["prepare_tracking_checklist", "draft_campaign_change", "connector_required", "external_write_required", "requires_manual_action"]);
const EXECUTABLE_TASK_TYPES = new Set([...AUDIT_TASK_TYPES, "recurring_watch"]);
const TASK_STATUS_BY_ACTION = {
  approve: "approved",
  start: "in_progress",
  block: "blocked",
  done: "done",
  reset: "pending_approval",
};
const TASK_BOARD_STATUS_BY_ACTION = {
  approve: "in_progress",
  start: "in_progress",
  block: "needs_action",
  done: "done",
  reset: "to_do",
};
const LLM_PROVIDER = (process.env.LUMY_LLM_PROVIDER || "auto").toLowerCase();
const OPENAI_MODEL = process.env.OPENAI_MODEL || (LLM_PROVIDER === "openai" && process.env.LUMY_MODEL) || "gpt-4.1-mini";
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || (LLM_PROVIDER === "anthropic" && process.env.LUMY_MODEL) || "claude-3-5-haiku-20241022";
const WEBSITE_FETCH_TIMEOUT_MS = Number(process.env.WEBSITE_FETCH_TIMEOUT_MS || 20000);
const WEBSITE_SCRIPT_ENRICHMENT_TIMEOUT_MS = Number(process.env.WEBSITE_SCRIPT_ENRICHMENT_TIMEOUT_MS || 5000);
const WEBSITE_SCRIPT_FETCH_TIMEOUT_MS = Number(process.env.WEBSITE_SCRIPT_FETCH_TIMEOUT_MS || 1500);
const SCREENSHOT_TIMEOUT_MS = Number(process.env.SCREENSHOT_TIMEOUT_MS || 10000);
const PROVIDER_EVIDENCE_TIMEOUT_MS = Number(process.env.PROVIDER_EVIDENCE_TIMEOUT_MS || 20000);
const AUDIT_LLM_TIMEOUT_MS = Number(process.env.AUDIT_LLM_TIMEOUT_MS || 15000);
const ENABLE_BROWSER_SCREENSHOT = process.env.ENABLE_BROWSER_SCREENSHOT === "true";
const DEMO_ACCESS_TOKEN = (process.env.DEMO_ACCESS_TOKEN || "").trim();
const DEMO_ACCESS_HASH = DEMO_ACCESS_TOKEN
  ? crypto.createHash("sha256").update(DEMO_ACCESS_TOKEN).digest("hex")
  : "";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

const SLACK_BOT_SCOPES = [
  "chat:write",
  "app_mentions:read",
  "channels:history",
  "groups:history",
  "im:history",
  "im:write",
];
const RECENT_SLACK_MESSAGE_KEYS = [];
const RECENT_SLACK_MESSAGE_SET = new Set();
const RECENT_SLACK_MESSAGE_LIMIT = 200;

function withTimeout(promise, timeoutMs, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

let auditTaskCatalogCache = null;

function loadAuditTaskCatalog() {
  if (auditTaskCatalogCache) return auditTaskCatalogCache;
  try {
    auditTaskCatalogCache = JSON.parse(readFileSync(AUDIT_TASK_CATALOG_FILE, "utf8"));
  } catch {
    auditTaskCatalogCache = { summary: { counts: {} }, tasks: [] };
  }
  return auditTaskCatalogCache;
}

const COMPANY_CONTEXT_QUESTIONS = [
  { id: "offer", label: "Offer", question: "What does this company sell?" },
  { id: "persona", label: "Persona", question: "Who is the primary customer?" },
  { id: "usp", label: "USP", question: "Why should that customer choose this company?" },
  { id: "primary_conversion", label: "Conversion", question: "What is the primary conversion event?" },
  { id: "meta_event_mapping", label: "Event mapping", question: "Which ad-platform event most likely represents the primary business conversion?" },
  { id: "pricing_model", label: "Pricing", question: "What pricing, trial, or commercial model is visible?" },
  { id: "market", label: "Market", question: "Which geography or segment appears targeted?" },
  { id: "active_channels", label: "Channels", question: "Which acquisition channels are active or connected?" },
  { id: "budget", label: "Budget", question: "What paid-media budget or spend is visible?" },
  { id: "campaign_focus", label: "Campaign focus", question: "What campaign objective or message is being pushed?" },
  { id: "tracking_stack", label: "Tracking", question: "Which tracking and analytics sources are visible?" },
  { id: "proof", label: "Proof", question: "What proof, guarantees, or trust signals are visible?" },
  { id: "constraints", label: "Constraints", question: "What should Lumy avoid changing without separate approval?" },
];

let firestoreClient;
let firestoreSdkCache;

function useFirestore() {
  return STORAGE_BACKEND === "firestore";
}

function firestoreSdk() {
  if (!firestoreSdkCache) {
    firestoreSdkCache = require("@google-cloud/firestore");
  }
  return firestoreSdkCache;
}

function serverTimestamp() {
  return firestoreSdk().FieldValue.serverTimestamp();
}

function firestore() {
  if (!firestoreClient) {
    const { Firestore } = firestoreSdk();
    firestoreClient = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || undefined,
    });
  }
  return firestoreClient;
}

function rootCollection() {
  return firestore().collection(FIRESTORE_NAMESPACE);
}

function rootDoc() {
  return rootCollection().doc("state");
}

function firestoreCollection(name) {
  return rootDoc().collection(name);
}

function firestoreDoc(collectionName, documentId) {
  return firestoreCollection(collectionName).doc(documentId);
}

function publicBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  if (req?.headers?.host) {
    const proto = String(req.headers["x-forwarded-proto"] || (process.env.K_SERVICE ? "https" : "http")).split(",")[0].trim();
    return `${proto}://${req.headers.host}`;
  }
  return `http://${DISPLAY_HOST}:${PORT}`;
}

export function implementationUrl(auditId, req) {
  const params = new URLSearchParams({ audit_id: auditId });
  return `${publicBaseUrl(req)}/?${params.toString()}#implementation`;
}

export function safeLocalReturnPath(input = "") {
  const raw = String(input || "").trim();
  if (!raw || raw.length > 500) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/";
  return raw;
}

export function addSlackConnectedSignal(returnPath = "/") {
  const url = new URL(safeLocalReturnPath(returnPath), "http://local.test");
  url.searchParams.set("slack", "connected");
  return `${url.pathname}${url.search}${url.hash}`;
}

function addAdsConnectedSignal(provider, returnPath = "/") {
  const url = new URL(safeLocalReturnPath(returnPath), "http://local.test");
  url.searchParams.set("ads", `${provider}_connected`);
  return `${url.pathname}${url.search}${url.hash}`;
}

function nowIso() {
  return new Date().toISOString();
}

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "website";
}

function jsonResponse(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload, null, 2));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
  });
  res.end(body);
}

function htmlResponse(res, status, html) {
  const body = Buffer.from(html);
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": body.length,
  });
  res.end(body);
}

function pdfResponse(res, buffer, fileName) {
  res.writeHead(200, {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${fileName}"`,
    "Content-Length": buffer.length,
  });
  res.end(buffer);
}

function redirectResponse(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

function parseCookies(header) {
  return Object.fromEntries(
    String(header || "")
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [key, ...rest] = part.split("=");
        return [decodeURIComponent(key), decodeURIComponent(rest.join("="))];
      })
  );
}

function appendSetCookie(res, cookie) {
  const current = res.getHeader("Set-Cookie");
  if (!current) {
    res.setHeader("Set-Cookie", cookie);
    return;
  }
  res.setHeader("Set-Cookie", Array.isArray(current) ? [...current, cookie] : [current, cookie]);
}

function secureCookieFlag(req) {
  const forwardedProto = String(req?.headers?.["x-forwarded-proto"] || "");
  return forwardedProto === "https" || Boolean(process.env.K_SERVICE);
}

function normalizeTesterId(value) {
  const cleaned = String(value || "").trim();
  if (!/^[A-Za-z0-9_-]{12,96}$/.test(cleaned)) return "";
  return cleaned;
}

function createTesterId() {
  return `tester_${crypto.randomUUID()}`;
}

export function testerIdFromCookieHeader(cookieHeader = "") {
  return normalizeTesterId(parseCookies(cookieHeader)[TESTER_COOKIE_NAME]);
}

function setTesterCookie(res, req, testerId) {
  const cookie = [
    `${TESTER_COOKIE_NAME}=${encodeURIComponent(testerId)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=2592000",
    secureCookieFlag(req) ? "Secure" : "",
  ].filter(Boolean).join("; ");
  appendSetCookie(res, cookie);
}

function ensureTesterContext(req, res) {
  const existing = testerIdFromCookieHeader(req?.headers?.cookie || "");
  const id = existing || createTesterId();
  if (res && !existing) setTesterCookie(res, req, id);
  return {
    id,
    external_user_id: pipedreamExternalUserId(process.env, id),
    created: !existing,
  };
}

function timingSafeStringEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function demoAccessCookie(req) {
  return parseCookies(req.headers.cookie).lumy_demo_access || "";
}

function demoAccessTokenFromRequest(req, requestUrl) {
  const auth = String(req.headers.authorization || "");
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return req.headers["x-demo-access-token"] || "";
}

function tokenMatchesDemoAccess(token) {
  if (!DEMO_ACCESS_HASH) return true;
  if (!token) return false;
  const suppliedHash = crypto.createHash("sha256").update(String(token).trim()).digest("hex");
  return timingSafeStringEqual(suppliedHash, DEMO_ACCESS_HASH);
}

function requestHasDemoAccess(req, requestUrl) {
  if (!DEMO_ACCESS_HASH) return true;
  const cookieHash = demoAccessCookie(req);
  if (timingSafeStringEqual(cookieHash, DEMO_ACCESS_HASH)) return true;
  return tokenMatchesDemoAccess(demoAccessTokenFromRequest(req, requestUrl));
}

function isPublicRoute(req, requestUrl) {
  const pathname = requestUrl.pathname;
  if (pathname === "/api/health") return true;
  if (pathname === "/api/slack/events") return true;
  if (pathname === "/api/slack/callback") return true;
  if (pathname === "/api/meta/callback") return true;
  if (pathname === "/demo/access") return true;
  return false;
}

function setDemoAccessCookie(res, req) {
  const cookie = [
    `lumy_demo_access=${encodeURIComponent(DEMO_ACCESS_HASH)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=2592000",
    secureCookieFlag(req) ? "Secure" : "",
  ].filter(Boolean).join("; ");
  appendSetCookie(res, cookie);
}

function accessRequiredHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lumy Demo Access</title>
  <style>
    :root { color-scheme: dark; }
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:#151516; color:#fff; font-family:Inter,ui-sans-serif,system-ui,sans-serif; }
    main { width:min(92vw,420px); border:1px solid rgba(255,255,255,.14); background:#1d1d1f; padding:28px; border-radius:8px; box-shadow:0 24px 70px rgba(0,0,0,.35); }
    span { color:#86ff1d; font-size:12px; font-weight:800; text-transform:uppercase; }
    h1 { margin:10px 0 10px; font-size:30px; line-height:1.05; }
    p { margin:0 0 20px; color:#b8b8b8; line-height:1.5; }
    label { display:grid; gap:8px; color:#d8d8d8; font-size:13px; font-weight:700; }
    input { width:100%; min-height:46px; border:1px solid rgba(255,255,255,.18); border-radius:6px; background:#111; color:#fff; padding:0 12px; font:inherit; }
    button { width:100%; min-height:46px; margin-top:14px; border:0; border-radius:6px; background:#86ff1d; color:#111; font-weight:900; cursor:pointer; }
  </style>
</head>
<body>
  <main>
    <span>Private demo</span>
    <h1>Access required</h1>
    <p>This Lumy MVP can call paid AI APIs. Enter the demo token to continue.</p>
    <form method="post" action="/demo/access">
      <label>
        Demo token
        <input name="access" type="password" autocomplete="off" autofocus required>
      </label>
      <button type="submit">Enter demo</button>
    </form>
  </main>
</body>
</html>`;
}

async function handleDemoAccess(req, res) {
  if (!DEMO_ACCESS_HASH) {
    redirectResponse(res, "/");
    return;
  }
  if (req.method !== "POST") {
    redirectResponse(res, "/");
    return;
  }
  const rawBody = await readRawBody(req);
  const params = new URLSearchParams(rawBody);
  const token = params.get("access") || "";
  if (!tokenMatchesDemoAccess(token)) {
    htmlResponse(res, 401, accessRequiredHtml());
    return;
  }
  setDemoAccessCookie(res, req);
  redirectResponse(res, "/");
}

async function enforceDemoAccess(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  if (requestUrl.pathname === "/demo/access") {
    await handleDemoAccess(req, res);
    return true;
  }
  if (!DEMO_ACCESS_HASH || isPublicRoute(req, requestUrl)) return false;

  if (requestHasDemoAccess(req, requestUrl)) {
    return false;
  }

  if (requestUrl.pathname.startsWith("/api/")) {
    jsonResponse(res, 401, { error: "Demo access token required." });
    return true;
  }

  htmlResponse(res, 401, accessRequiredHtml());
  return true;
}

function configuredLlm() {
  if (LLM_PROVIDER === "none" || LLM_PROVIDER === "fallback") return null;
  if (LLM_PROVIDER === "openai") {
    return process.env.OPENAI_API_KEY ? { provider: "openai", model: OPENAI_MODEL } : null;
  }
  if (LLM_PROVIDER === "anthropic") {
    return process.env.ANTHROPIC_API_KEY ? { provider: "anthropic", model: ANTHROPIC_MODEL } : null;
  }
  if (process.env.OPENAI_API_KEY) return { provider: "openai", model: OPENAI_MODEL };
  if (process.env.ANTHROPIC_API_KEY) return { provider: "anthropic", model: ANTHROPIC_MODEL };
  return null;
}

export function normalizeAuditOptions(input = {}) {
  const mode = AUDIT_MODES.has(input.mode) ? input.mode : "site";
  const selectedSources = Array.isArray(input.selected_sources)
    ? [...new Set(input.selected_sources
      .map((source) => String(source || "").trim())
      .filter((source) => AUDIT_SOURCES.has(source)))]
    : [];
  const marketingSources = selectedSources.filter((source) => MARKETING_AUDIT_SOURCES.has(source));
  const providerAccountFilters = {};
  if (input.provider_account_filters && typeof input.provider_account_filters === "object" && !Array.isArray(input.provider_account_filters)) {
    for (const source of marketingSources) {
      const value = String(input.provider_account_filters[source] || "").trim();
      if (value) providerAccountFilters[source] = value.slice(0, 120);
    }
  }
  return {
    mode,
    selected_sources: selectedSources,
    marketing_sources: marketingSources,
    provider_account_filters: providerAccountFilters,
    provider_data_status: mode === "full" ? "requested_not_connected" : "not_requested",
  };
}

function applyProviderAccountFiltersToEnv(env = {}, filters = {}) {
  const output = { ...env };
  if (filters["Meta Ads"]) output.LUMY_META_FLYWEEL_ACCOUNT_FILTER = filters["Meta Ads"];
  if (filters["Google Ads"]) output.LUMY_GOOGLE_FLYWEEL_ACCOUNT_FILTER = filters["Google Ads"];
  return output;
}

function llmHealth() {
  const selected = configuredLlm();
  return {
    provider: selected?.provider || "fallback",
    model: selected?.model || "heuristic-fallback",
    requested_provider: LLM_PROVIDER,
    openai_configured: Boolean(process.env.OPENAI_API_KEY),
    anthropic_configured: Boolean(process.env.ANTHROPIC_API_KEY),
  };
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function normalizeAuditId(value) {
  const auditId = typeof value === "string" ? value.trim() : "";
  if (!auditId) {
    return {
      audit_id: "",
      error: "audit_id is required. Run an audit before approving a plan.",
    };
  }
  if (!/^[a-z0-9][a-z0-9._-]{0,120}$/i.test(auditId)) {
    return {
      audit_id: "",
      error: "audit_id is invalid.",
    };
  }
  return { audit_id: auditId, error: "" };
}

async function readJsonIfExists(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return null;
  }
}

async function saveAuditRecord(audit) {
  if (useFirestore()) {
    await firestoreDoc("audits", audit.audit_id).set(audit);
    await firestoreDoc("meta", "latest_audit").set({
      audit_id: audit.audit_id,
      updated_at: serverTimestamp(),
    });
    return;
  }

  await mkdir(AUDIT_DIR, { recursive: true });
  await writeFile(path.join(AUDIT_DIR, `${audit.audit_id}.json`), JSON.stringify(audit, null, 2));
  await writeFile(path.join(STATE_DIR, "latest_audit.json"), JSON.stringify(audit, null, 2));
}

async function loadAuditRecord(auditId) {
  if (useFirestore()) {
    const snapshot = await firestoreDoc("audits", auditId).get();
    if (!snapshot.exists) throw httpError(404, `Audit not found: ${auditId}`);
    return snapshot.data();
  }
  try {
    return JSON.parse(await readFile(path.join(AUDIT_DIR, `${auditId}.json`), "utf8"));
  } catch {
    throw httpError(404, `Audit not found: ${auditId}`);
  }
}

async function loadLatestAuditRecord() {
  if (useFirestore()) {
    const latest = await firestoreDoc("meta", "latest_audit").get();
    const auditId = latest.data()?.audit_id;
    if (!auditId) throw httpError(404, "No latest audit found.");
    return loadAuditRecord(auditId);
  }
  try {
    return JSON.parse(await readFile(path.join(STATE_DIR, "latest_audit.json"), "utf8"));
  } catch {
    throw httpError(404, "No latest audit found.");
  }
}

async function appendLogRecord(kind, record) {
  if (useFirestore()) {
    await firestoreCollection(kind).add({
      ...record,
      stored_at: serverTimestamp(),
    });
    return;
  }
  const logPath = {
    tasks: TASK_LOG,
    decisions: DECISION_LOG,
    chat: CHAT_LOG,
  }[kind];
  if (!logPath) throw new Error(`Unknown log kind: ${kind}`);
  await appendFile(logPath, `${JSON.stringify(record)}\n`);
}

async function saveApprovalRecord(record) {
  if (useFirestore()) {
    await firestoreDoc("approvals", record.audit_id).set({
      ...record,
      stored_at: serverTimestamp(),
    });
    await firestoreDoc("meta", "latest_approval").set({
      audit_id: record.audit_id,
      updated_at: serverTimestamp(),
    });
    return;
  }

  await mkdir(APPROVAL_DIR, { recursive: true });
  await writeFile(path.join(APPROVAL_DIR, `${record.audit_id}.json`), JSON.stringify(record, null, 2));
  await writeFile(path.join(STATE_DIR, "latest_approval.json"), JSON.stringify(record, null, 2));
}

async function loadApprovalRecord(auditId) {
  if (useFirestore()) {
    const snapshot = await firestoreDoc("approvals", auditId).get();
    if (!snapshot.exists) throw httpError(404, `Approval not found: ${auditId}`);
    return snapshot.data();
  }
  try {
    return JSON.parse(await readFile(path.join(APPROVAL_DIR, `${auditId}.json`), "utf8"));
  } catch {
    throw httpError(404, `Approval not found: ${auditId}`);
  }
}

async function loadLatestApprovalRecord() {
  if (useFirestore()) {
    const latest = await firestoreDoc("meta", "latest_approval").get();
    const auditId = latest.data()?.audit_id;
    if (!auditId) throw httpError(404, "No latest approval found.");
    return loadApprovalRecord(auditId);
  }
  try {
    return JSON.parse(await readFile(path.join(STATE_DIR, "latest_approval.json"), "utf8"));
  } catch {
    throw httpError(404, "No latest approval found.");
  }
}

function gtmProposalHash(proposal = {}) {
  const source = JSON.stringify({
    request: proposal.request || {},
    tool_call: proposal.diff?.proposed_tool_call || {},
    approval_phrase: proposal.capability?.approval_phrase || "",
    generated_at: proposal.generated_at || "",
  });
  return crypto.createHash("sha1").update(source).digest("hex").slice(0, 12);
}

export function buildGtmProposalRecord(proposal = {}, input = {}) {
  const savedAt = nowIso();
  const request = proposal.request || {};
  const proposalId = [
    "gtm",
    request.operation || "action",
    request.entityId || request.workspaceId || "latest",
    gtmProposalHash(proposal),
  ].map((part) => String(part || "").replace(/[^a-zA-Z0-9_-]+/g, "-")).join("_").slice(0, 120);
  return {
    proposal_id: proposalId,
    saved_at: savedAt,
    updated_at: savedAt,
    status: proposal.status || "proposal_ready",
    source: input.source || input.requested_by || "operator",
    target: {
      accountId: request.accountId || input.accountId || "",
      containerId: request.containerId || input.containerId || "",
      workspaceId: request.workspaceId || input.workspaceId || "",
      entityId: request.entityId || input.entityId || input.containerVersionId || "",
      resource: request.resource || input.resource || "",
      operation: request.operation || input.operation || input.action || "",
    },
    approval: {
      required: Boolean(proposal.capability?.approval_required),
      phrase: proposal.capability?.approval_phrase || "",
      risk_tier: proposal.capability?.risk_tier || "",
      publish_step: Boolean(proposal.capability?.publish_step),
    },
    request_input: {
      ...input,
      execute: false,
      approval_phrase: "",
      confirm: "",
      confirmation: "",
    },
    proposal,
    slack_operator_payload: buildGtmSlackOperatorPayload(proposal),
  };
}

async function saveGtmProposalRecord(record = {}) {
  if (!record.proposal_id) throw httpError(400, "GTM proposal id is required.");
  const updated = { ...record, updated_at: nowIso() };
  if (useFirestore()) {
    await firestoreDoc("gtm_proposals", updated.proposal_id).set({
      ...updated,
      stored_at: serverTimestamp(),
    }, { merge: true });
    await firestoreDoc("meta", "latest_gtm_proposal").set({
      proposal_id: updated.proposal_id,
      updated_at: serverTimestamp(),
    }, { merge: true });
    return updated;
  }
  await mkdir(GTM_PROPOSAL_DIR, { recursive: true });
  await writeFile(path.join(GTM_PROPOSAL_DIR, `${updated.proposal_id}.json`), JSON.stringify(updated, null, 2));
  await writeFile(path.join(STATE_DIR, "latest_gtm_proposal.json"), JSON.stringify(updated, null, 2));
  return updated;
}

async function loadGtmProposalRecord(proposalId) {
  const normalized = String(proposalId || "").trim();
  if (!/^[A-Za-z0-9_-]{3,140}$/.test(normalized)) throw httpError(400, "GTM proposal id is invalid.");
  if (useFirestore()) {
    const snapshot = await firestoreDoc("gtm_proposals", normalized).get();
    if (!snapshot.exists) throw httpError(404, "GTM proposal not found.");
    return snapshot.data();
  }
  return JSON.parse(await readFile(path.join(GTM_PROPOSAL_DIR, `${normalized}.json`), "utf8"));
}

async function loadLatestGtmProposalRecord() {
  if (useFirestore()) {
    const latest = await firestoreDoc("meta", "latest_gtm_proposal").get();
    const proposalId = latest.data()?.proposal_id;
    if (!proposalId) throw httpError(404, "No latest GTM proposal found.");
    return loadGtmProposalRecord(proposalId);
  }
  try {
    return JSON.parse(await readFile(path.join(STATE_DIR, "latest_gtm_proposal.json"), "utf8"));
  } catch {
    throw httpError(404, "No latest GTM proposal found.");
  }
}

async function savePilotReviewRecord(record) {
  if (useFirestore()) {
    await firestoreDoc("pilot_reviews", record.audit_id).set({
      ...record,
      stored_at: serverTimestamp(),
    });
    await firestoreDoc("meta", "latest_pilot_review").set({
      audit_id: record.audit_id,
      updated_at: serverTimestamp(),
    });
    return;
  }

  await mkdir(PILOT_REVIEW_DIR, { recursive: true });
  await writeFile(path.join(PILOT_REVIEW_DIR, `${record.audit_id}.json`), JSON.stringify(record, null, 2));
  await writeFile(path.join(STATE_DIR, "latest_pilot_review.json"), JSON.stringify(record, null, 2));
}

async function loadPilotReviewRecord(auditId) {
  if (useFirestore()) {
    const snapshot = await firestoreDoc("pilot_reviews", auditId).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  return readJsonIfExists(path.join(PILOT_REVIEW_DIR, `${auditId}.json`));
}

function compactList(items, limit = 8) {
  return [...new Set((items || [])
    .map((item) => String(item || "").replace(/\s+/g, " ").trim())
    .filter(Boolean))]
    .slice(0, limit);
}

function providerContextDetail(item = {}) {
  const metrics = item.metrics || {};
  const currency = metrics.currency || item.currency || "";
  const parts = [];
  if (Number.isFinite(metrics.spend)) parts.push(`${metrics.spend} ${currency}`.trim());
  if (Number.isFinite(metrics.clicks)) parts.push(`${metrics.clicks} clicks`);
  if (Number.isFinite(metrics.impressions)) parts.push(`${metrics.impressions} impressions`);
  if (Number.isFinite(metrics.conversions)) parts.push(`${metrics.conversions} conversions/results`);
  if (Number.isFinite(metrics.key_events)) parts.push(`${metrics.key_events} key events`);
  if (parts.length) return parts.join("; ");
  const firstClaim = item.claims?.[0]?.text || "";
  if (firstClaim) return firstClaim.slice(0, 180);
  if (item.missing_fields?.length) return item.missing_fields[0];
  return `${item.status || "unknown"} evidence`;
}

function providerUsedFor(item = {}) {
  if (!item || !["available", "partial"].includes(item.status)) return [];
  const metrics = item.metrics || {};
  const used = [];
  if (hasMetricValue(metrics.spend)) used.push("spend");
  if (hasMetricValue(metrics.clicks) || hasMetricValue(metrics.impressions)) used.push("traffic");
  if ((item.top_campaigns || []).length || (item.data_quality?.objective_summary || []).length) used.push("campaign context");
  if (hasMetricValue(metrics.conversions) || hasMetricValue(metrics.leads) || hasMetricValue(metrics.purchases) || hasMetricValue(metrics.actions)) used.push("reported events");
  return used;
}

function contextSourceSummary(audit = {}) {
  const evidence = audit.provider_evidence || {};
  const signals = audit.website?.signals || {};
  const sources = [
    {
      label: "Website",
      status: "available",
      detail: signals.title ? `Title: ${signals.title}` : `Scanned ${audit.url || "website"}`,
    },
  ];
  (evidence.items || []).forEach((item) => {
    sources.push({
      label: item.provider || "Provider",
      status: item.status || "unknown",
      detail: providerContextDetail(item),
    });
  });
  const known = new Set(sources.map((source) => source.label));
  (audit.selected_sources || [])
    .filter((source) => MARKETING_AUDIT_SOURCES.has(source) && !known.has(source))
    .forEach((source) => {
      sources.push({
        label: source,
        status: "missing",
        detail: "Selected for this run, but no readable account proof was loaded.",
      });
    });
  return sources.slice(0, 8);
}

function metaMappingNeedsValidation(audit = {}) {
  const metaItem = (audit.provider_evidence?.items || []).find((item) => item.provider === "Meta Ads");
  return metaItem?.data_quality?.efficiency_claims === "blocked_until_mapping_validated";
}

function anomalyFlag(severity, title, detail, next) {
  return { severity, title, detail, next };
}

export function detectAuditAnomalies(audit = {}) {
  const flags = [];
  const evidence = audit.provider_evidence || {};
  const signals = audit.website?.signals || {};
  const hints = signals.trackingHints || {};

  (evidence.items || []).forEach((item) => {
    const metrics = item.metrics || {};
    const provider = item.provider || "Provider";
    const spend = Number(metrics.spend || 0);
    const conversions = Number(metrics.conversions ?? metrics.results ?? 0);
    if (spend > 0 && item.data_quality?.efficiency_claims === "blocked_until_mapping_validated") {
      flags.push(anomalyFlag(
        "high",
        `${provider} spend has unvalidated conversions`,
        `${provider} reports spend, but conversion mapping is not validated.`,
        "Validate the business event before CPA, ROAS, scale, or hold recommendations.",
      ));
    }
    if (spend > 0 && conversions === 0) {
      flags.push(anomalyFlag(
        "high",
        `${provider} spend has zero reported conversions`,
        `${provider} has spend but no reported conversions/results in this evidence set.`,
        "Check tracking, landing page fit, and campaign objective before more spend.",
      ));
    }
    const topSpend = Number(item.top_campaigns?.[0]?.spend || 0);
    if (spend > 0 && topSpend / spend >= 0.6) {
      flags.push(anomalyFlag(
        "medium",
        `${provider} spend is concentrated`,
        `${item.top_campaigns[0].label || "Top campaign"} carries at least 60% of visible spend.`,
        "Review the top campaign before changing account-level budget.",
      ));
    }
    if (item.status === "requested_not_connected") {
      flags.push(anomalyFlag(
        "medium",
        `${provider} proof is missing`,
        `${provider} was requested, but no readable evidence was loaded.`,
        "Connect or import this source before relying on full-audit conclusions.",
      ));
    }
  });

  if (!hints.gtm && !hints.ga4 && !hints.metaPixel) {
    flags.push(anomalyFlag(
      "medium",
      "Tracking is not visible in public HTML",
      "The scan did not find public website tracking hints.",
      "Verify the real event path before treating this as a budget-ready audit.",
    ));
  }
  if (signals.ctas?.length && !signals.forms) {
    flags.push(anomalyFlag(
      "low",
      "CTA exists but public form is not detected",
      "The page has CTA text, but no form was found in public HTML.",
      "Confirm the CTA destination and lead event.",
    ));
  }

  const seen = new Set();
  return flags.filter((flag) => {
    const key = `${flag.severity}:${flag.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
}

function contextAssumptions(audit = {}) {
  const evidence = audit.provider_evidence || {};
  const hints = audit.website?.signals?.trackingHints || {};
  const assumptions = [
    "All provider data is treated as read-only evidence.",
    "Any external account write remains blocked until a separate approval.",
  ];
  if (!evidence.available_sources?.length) {
    assumptions.push("Paid-media decisions are not supported by account evidence in this run.");
  }
  if (evidence.status === "partial") {
    assumptions.push("The audit has partial provider proof, so missing sources may change the repair priority.");
  }
  if (metaMappingNeedsValidation(audit)) {
    assumptions.push("Meta conversion numbers are context only until the business event mapping is validated.");
  }
  if (!hints.gtm && !hints.ga4 && !hints.metaPixel) {
    assumptions.push("Public HTML does not prove website conversion tracking.");
  }
  return compactList(assumptions, 8);
}

function contextMissingProof(audit = {}) {
  const output = audit.audit || {};
  const evidence = audit.provider_evidence || {};
  const missing = [
    ...(output.missing_data || []),
    ...(evidence.missing_fields || []),
  ];
  if (metaMappingNeedsValidation(audit)) {
    missing.push("Validated mapping between Meta reported events and the business conversion.");
  }
  if (!missing.length) {
    missing.push("No critical proof gap captured by the audit. Keep reviewing event quality before scale decisions.");
  }
  return compactList(missing, 10);
}

function contextBlockedActions(audit = {}) {
  const blocked = [
    "No Google Ads or Meta Ads writes from this approval.",
    "No budget, CPA, ROAS, or scaling decision until conversion mapping is confirmed.",
    "Slack messages are limited to connected, plan-ready, approved, and needs-action status updates.",
  ];
  if (metaMappingNeedsValidation(audit)) {
    blocked.push("Do not use Meta CPA/ROAS as a recommendation input until event mapping proof exists.");
  }
  return compactList(blocked, 8);
}

function shortSentence(value, max = 220) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}...`;
}

function cleanMarketingText(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (/(^|[,{]\s*)(src|weight|variant|children|onClick)\s*:/i.test(text)) return "";
  if (/:\s*(true|false)\b/i.test(text)) return "";
  return text;
}

function visibleTextSample(audit = {}) {
  return audit.website?.signals?.renderedSourceText
    || audit.website?.signals?.textSample
    || "";
}

function marketingCandidates(audit = {}) {
  const signals = audit.website?.signals || {};
  return compactList([
    signals.description,
    ...(signals.headings?.h1 || []),
    ...(signals.headings?.h2 || []),
    ...(signals.ctas || []),
    signals.title,
  ].map(cleanMarketingText).filter(Boolean), 12);
}

function marketingText(audit = {}) {
  return [
    ...marketingCandidates(audit),
    visibleTextSample(audit),
  ].join(" ");
}

function pricingAnswer(audit = {}) {
  const text = marketingText(audit);
  const facts = [];
  if (/\bfree\b|trial/i.test(text)) facts.push("Free/trial language visible");
  if (/no credit card/i.test(text)) facts.push("No credit card required");
  if (/money[- ]back|guarantee/i.test(text)) facts.push("Money-back guarantee visible");
  if (/€|\$|pln|eur|pricing|month|monthly/i.test(text)) facts.push("Pricing language visible");
  if (!facts.length && audit.website?.signals?.pricingSignals) facts.push("Pricing or trial language is visible on the website.");
  return shortSentence(compactList(facts, 4).join("; "));
}

function proofAnswer(audit = {}) {
  const text = marketingText(audit);
  const facts = [];
  if (/no credit card/i.test(text)) facts.push("No credit card required");
  if (/money[- ]back|guarantee/i.test(text)) facts.push("Money-back guarantee visible");
  if (/case stud|trusted|testimonial|client/i.test(text)) facts.push("Trust/proof language visible");
  return shortSentence(compactList(facts, 4).join("; "));
}

function providerSpendSummary(audit = {}) {
  const parts = (audit.provider_evidence?.items || [])
    .filter((item) => ["Google Ads", "Meta Ads"].includes(item.provider))
    .map((item) => {
      const spend = item.metrics?.spend;
      if (!Number.isFinite(spend)) return "";
      return `${item.provider}: ${spend} ${item.metrics?.currency || ""}`.trim();
    })
    .filter(Boolean);
  return parts.join("; ");
}

function activeChannelAnswer(audit = {}) {
  const available = audit.provider_evidence?.available_sources || [];
  const selected = audit.selected_sources || [];
  const channels = compactList([...available, ...selected].filter((source) => ["Google Ads", "Meta Ads"].includes(source)), 8);
  return channels.length ? channels.join(", ") : "";
}

function campaignFocusAnswer(audit = {}) {
  const items = audit.provider_evidence?.items || [];
  const metaObjective = items
    .find((item) => item.provider === "Meta Ads")
    ?.data_quality?.objective_summary?.[0]?.objective;
  const topCampaign = items
    .flatMap((item) => item.top_campaigns || [])
    .sort((left, right) => Number(right.spend || 0) - Number(left.spend || 0))[0];
  return shortSentence([
    metaObjective ? `Objective: ${metaObjective}` : "",
    topCampaign?.label ? `Top campaign: ${topCampaign.label}` : "",
  ].filter(Boolean).join(". "));
}

function trackingStackAnswer(audit = {}) {
  const hints = audit.website?.signals?.trackingHints || {};
  const visible = [
    hints.gtm ? "Tag manager visible" : "Tag manager not visible",
    hints.ga4 ? "Analytics tag visible" : "Analytics tag not visible",
    hints.metaPixel ? "Meta Pixel visible" : "Meta Pixel not visible",
  ];
  const connected = (audit.provider_evidence?.available_sources || []).filter((source) => ["GTM", "GA4"].includes(source));
  return compactList([...visible, ...connected.map((source) => `${source} connected`)], 8).join("; ");
}

function siteConversionIntent(audit = {}) {
  const text = marketingText(audit).toLowerCase();
  const signals = audit.website?.signals || {};
  const ctas = (signals.ctas || []).map((item) => String(item || "").toLowerCase()).join(" ");
  const source = `${text} ${ctas}`;
  if (/(cart|checkout|shop|buy now|purchase|order|ecommerce|e-commerce)/i.test(source)) return "purchase";
  if (/(demo|consultation|audit|contact|quote|lead|call|book|form)/i.test(source) || signals.forms) return "lead";
  if (/(trial|sign up|signup|register|start|get started|account)/i.test(source)) return "signup";
  return "unknown";
}

function metaEventCandidates(audit = {}) {
  const meta = (audit.provider_evidence?.items || []).find((item) => item.provider === "Meta Ads");
  const breakdown = meta?.data_quality?.conversion_breakdown || {};
  const labels = {
    purchases: "Purchase",
    leads: "Lead",
    registration: "CompleteRegistration",
    add_to_cart: "AddToCart",
    initiate_checkout: "InitiateCheckout",
  };
  return Object.entries(labels)
    .map(([key, label]) => ({ key, label, value: Number(breakdown[key] || 0) }))
    .filter((item) => Number.isFinite(item.value) && item.value > 0);
}

function inferPrimaryAdEvent(audit = {}) {
  const intent = siteConversionIntent(audit);
  const candidates = metaEventCandidates(audit);
  const byKey = Object.fromEntries(candidates.map((item) => [item.key, item]));
  const hasMeta = Boolean((audit.provider_evidence?.items || []).find((item) => item.provider === "Meta Ads"));
  const reasons = [];
  let event = "";
  let confidence = "low";

  if (intent === "purchase" && byKey.purchases) {
    event = byKey.purchases.label;
    confidence = "high";
    reasons.push("website flow looks commerce-oriented");
    reasons.push(`Meta reports ${byKey.purchases.value} purchases`);
  } else if (intent === "signup" && byKey.registration) {
    event = byKey.registration.label;
    confidence = "medium";
    reasons.push("website CTA suggests signup/trial");
    reasons.push(`Meta reports ${byKey.registration.value} registrations`);
  } else if (intent === "lead" && byKey.leads) {
    event = byKey.leads.label;
    confidence = "medium";
    reasons.push("website CTA/form suggests lead capture");
    reasons.push(`Meta reports ${byKey.leads.value} leads`);
  } else if (intent === "lead" && byKey.purchases) {
    event = byKey.purchases.label;
    confidence = "low";
    reasons.push("website CTA suggests lead capture, but Meta purchase is the strongest available event");
    reasons.push(`Meta reports ${byKey.purchases.value} purchases`);
  } else if (candidates.length) {
    const strongest = [...candidates].sort((left, right) => right.value - left.value)[0];
    event = strongest.label;
    confidence = "low";
    reasons.push(`Meta reports ${strongest.value} ${strongest.key}`);
    reasons.push("website intent did not clearly match the provider event");
  } else if (intent === "lead") {
    event = "Lead";
    confidence = hasMeta ? "low" : "medium";
    reasons.push("website CTA/form suggests lead capture");
    if (!hasMeta) reasons.push("Meta evidence is not loaded");
  } else if (intent === "signup") {
    event = "CompleteRegistration";
    confidence = hasMeta ? "low" : "medium";
    reasons.push("website CTA suggests signup/trial");
    if (!hasMeta) reasons.push("Meta evidence is not loaded");
  } else if (intent === "purchase") {
    event = "Purchase";
    confidence = hasMeta ? "low" : "medium";
    reasons.push("website flow looks commerce-oriented");
    if (!hasMeta) reasons.push("Meta evidence is not loaded");
  }

  return { event, confidence, reasons, intent, hasMeta, candidates };
}

function metaEventMappingAnswer(audit = {}) {
  const confirmation = conversionMappingConfirmationFromInputs(audit, {});
  if (confirmation?.status === "confirmed") {
    const goal = confirmation.business_goal ? ` = ${confirmation.business_goal}` : "";
    return {
      answer: `Confirmed primary event: ${confirmation.event_name}${goal}.`,
      evidence: [
        answerEvidence("User confirmation", "The conversion mapping was saved in Lumy's audit context."),
        answerEvidence("Lumy policy", "This only updates the read-only decision context. It does not change tracking, campaigns, or budgets."),
      ],
    };
  }

  const meta = (audit.provider_evidence?.items || []).find((item) => item.provider === "Meta Ads");
  const inferred = inferPrimaryAdEvent(audit);
  const breakdown = meta?.data_quality?.conversion_breakdown || {};
  const entries = Object.entries(breakdown)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${key}: ${value}`);
  const summary = entries.length
    ? `Candidate events from provider: ${entries.slice(0, 6).join(", ")}`
    : meta ? "No Meta event breakdown was loaded." : "Meta evidence is not loaded.";
  const answer = inferred.event
    ? `Likely primary event: ${inferred.event}. Confidence: ${inferred.confidence}.`
    : "";
  const evidence = [
    answerEvidence(meta ? "Meta Ads" : "Website", summary),
    inferred.reasons.length ? answerEvidence("Lumy inference", inferred.reasons.join("; ")) : null,
    meta?.data_quality?.efficiency_claims === "blocked_until_mapping_validated"
      ? answerEvidence("Lumy policy", "CPA/ROAS remain blocked until this event is confirmed or the validation flag is enabled.")
      : null,
  ].filter(Boolean);
  if (answer) return { answer, evidence };
  return {
    answer: "",
    evidence: evidence.length ? evidence : [answerEvidence("Website", "No conversion event could be inferred from current evidence.")],
  };
}

function conversionMappingAuditRecord(audit = {}, input = {}) {
  const providerEvidence = audit.provider_evidence || input.providerEvidence || {};
  const signals = audit.website?.signals || input.signals || {};
  const selectedSources = audit.selected_sources || input.auditOptions?.selected_sources || [];
  return {
    ...audit,
    selected_sources: selectedSources,
    provider_evidence: providerEvidence,
    website: {
      ...(audit.website || {}),
      signals,
    },
  };
}

function normalizeConfirmationStatus(value, fallback = "needs_review") {
  if (value === true) return "confirmed";
  if (value === false) return "rejected";
  const normalized = String(value || "").trim().toLowerCase();
  if (["confirmed", "confirm", "accepted", "accept", "yes", "tak", "true", "ok"].includes(normalized)) return "confirmed";
  if (["rejected", "reject", "declined", "deny", "denied", "no", "nie", "false"].includes(normalized)) return "rejected";
  if (["needs_review", "review", "unknown", "manual_review"].includes(normalized)) return "needs_review";
  return fallback;
}

function normalizeMappingText(value = "", max = 120) {
  return shortSentence(cleanMarketingText(value), max);
}

function defaultConversionMappingCandidate(audit = {}) {
  return audit.audit?.conversion_mapping_status?.candidate_event?.name
    || audit.conversion_mapping_status?.candidate_event?.name
    || inferPrimaryAdEvent(audit).event
    || "";
}

export function normalizeConversionMappingConfirmation(input = {}, audit = {}) {
  const auditInput = String(input.audit_id || audit.audit_id || "").trim();
  let auditId = "";
  if (auditInput) {
    const normalizedAudit = normalizeAuditId(auditInput);
    if (normalizedAudit.error) {
      return { audit_id: "", status: "", event_name: "", business_goal: "", error: normalizedAudit.error };
    }
    auditId = normalizedAudit.audit_id;
  }

  const candidate = defaultConversionMappingCandidate(audit);
  const eventName = normalizeMappingText(
    input.event_name || input.event || input.provider_event || input.conversion_event || candidate,
    120,
  );
  if (!eventName) {
    return {
      audit_id: auditId,
      status: "",
      event_name: "",
      business_goal: "",
      error: "conversion event is required.",
    };
  }

  const businessGoal = normalizeMappingText(
    input.business_goal || input.primary_conversion || input.goal || input.conversion_goal || "",
    120,
  );
  const notes = String(input.notes || input.note || "").replace(/\r\n/g, "\n").trim();
  if (notes.length > 1200) {
    return {
      audit_id: auditId,
      status: "",
      event_name: eventName,
      business_goal: businessGoal,
      error: "Conversion mapping notes are too long. Keep them under 1200 characters.",
    };
  }

  const status = normalizeConfirmationStatus(input.status ?? input.decision ?? input.confirmed);
  const now = nowIso();
  return {
    audit_id: auditId,
    provider: normalizeMappingText(input.provider || "Meta Ads", 80),
    event_name: eventName,
    business_goal: businessGoal,
    status,
    notes,
    source: normalizeMappingText(input.source || "user", 80),
    confirmed_at: input.confirmed_at || (status === "confirmed" ? now : ""),
    rejected_at: input.rejected_at || (status === "rejected" ? now : ""),
    updated_at: input.updated_at || now,
    error: "",
  };
}

function conversionMappingConfirmationFromInputs(record = {}, input = {}) {
  const raw = input.conversion_mapping_confirmation
    || input.conversionMappingConfirmation
    || record.conversion_mapping_confirmation
    || record.audit?.conversion_mapping_confirmation
    || record.audit?.conversion_mapping_status?.confirmation
    || record.audit?.conversion_mapping_status?.confirmed_mapping
    || null;
  if (!raw || typeof raw !== "object") return null;
  const normalized = normalizeConversionMappingConfirmation(raw, record);
  if (normalized.error) return null;
  return normalized;
}

export function buildConversionMappingStatus(audit = {}, input = {}) {
  const record = conversionMappingAuditRecord(audit, input);
  const selectedSources = new Set(record.selected_sources || []);
  const meta = (record.provider_evidence?.items || []).find((item) => item.provider === "Meta Ads");
  const google = (record.provider_evidence?.items || []).find((item) => item.provider === "Google Ads");
  const inferred = inferPrimaryAdEvent(record);
  const confirmation = conversionMappingConfirmationFromInputs(record, input);
  const confirmedMapping = confirmation?.status === "confirmed" ? confirmation : null;
  const rejectedMapping = confirmation?.status === "rejected" ? confirmation : null;
  const providerEvents = metaEventCandidates(record).map((item) => ({
    name: item.label,
    key: item.key,
    count: item.value,
  }));
  const mappingBlocked = meta?.data_quality?.efficiency_claims === "blocked_until_mapping_validated";
  const mappingAllowed = meta?.data_quality?.efficiency_claims === "allowed";
  const metaSelected = selectedSources.has("Meta Ads") || Boolean(meta);
  const googleSelected = selectedSources.has("Google Ads") || Boolean(google);
  const websiteHints = record.website?.signals?.trackingHints || {};
  const hasWebsiteMeasurementHint = Boolean(websiteHints.gtm || websiteHints.ga4 || websiteHints.metaPixel);
  let status = "not_requested";
  if (confirmedMapping) status = "validated";
  else if (rejectedMapping) status = "needs_validation";
  else if (mappingAllowed && inferred.event) status = "validated";
  else if (mappingBlocked) status = "needs_validation";
  else if (metaSelected && !meta) status = "missing_meta_evidence";
  else if (meta && inferred.event) status = "needs_validation";
  else if (googleSelected && !google && !metaSelected) status = "missing_provider_evidence";
  else if (metaSelected || googleSelected) status = "insufficient_evidence";

  const missingProof = [];
  if (metaSelected && !meta) missingProof.push("Readable Meta Ads event evidence.");
  if (googleSelected && !google) missingProof.push("Readable Google Ads conversion action evidence.");
  if (inferred.intent === "unknown" && !confirmedMapping?.business_goal) missingProof.push("Confirmed primary website conversion goal.");
  if (rejectedMapping) {
    missingProof.push("Correct provider event for the real lead or sale.");
  } else if (!confirmedMapping && (mappingBlocked || (meta && status !== "validated"))) {
    missingProof.push("Confirmed mapping between provider event and real lead or sale.");
  }
  if (!hasWebsiteMeasurementHint) {
    missingProof.push("Website/GTM/GA4 proof that the primary event fires in the expected place.");
  }
  if (!missingProof.length && status !== "validated") {
    missingProof.push("Final human acceptance that this event can drive CPA/ROAS decisions.");
  }

  const blockedDecisions = status === "validated" ? [] : [
    "CPA/ROAS conclusions",
    "scale, pause, or budget moves",
    "efficiency ranking between campaigns",
  ];
  const candidateEvent = confirmedMapping
    ? {
      provider: confirmedMapping.provider || "Meta Ads",
      name: confirmedMapping.event_name,
      confidence: "confirmed",
      reasons: compactList([
        confirmedMapping.business_goal ? `User confirmed this event maps to ${confirmedMapping.business_goal}` : "User confirmed this event as the primary business conversion",
        "Saved in Lumy's audit context",
      ], 4),
    }
    : inferred.event
    ? {
      provider: meta ? "Meta Ads" : inferred.hasMeta ? "Meta Ads" : "Website inference",
      name: inferred.event,
      confidence: inferred.confidence,
      reasons: inferred.reasons,
    }
    : null;
  const summary = status === "validated"
    ? `Primary conversion mapping is accepted for ${candidateEvent?.name || "the selected event"}${confirmedMapping?.business_goal ? ` as ${confirmedMapping.business_goal}` : ""}.`
    : rejectedMapping
      ? `The previous candidate ${rejectedMapping.event_name} was rejected, so Lumy needs the correct business conversion event.`
    : candidateEvent
      ? `Candidate event is ${candidateEvent.name}, but it is not accepted as the business conversion yet.`
      : "Primary conversion mapping is not ready for efficiency decisions.";

  return {
    status,
    primary_conversion_intent: inferred.intent,
    candidate_event: candidateEvent,
    confirmation: confirmation ? {
      provider: confirmation.provider,
      event_name: confirmation.event_name,
      business_goal: confirmation.business_goal,
      status: confirmation.status,
      source: confirmation.source,
      confirmed_at: confirmation.confirmed_at,
      rejected_at: confirmation.rejected_at,
      updated_at: confirmation.updated_at,
    } : null,
    provider_events: providerEvents,
    missing_proof: compactList(missingProof, 6),
    blocked_decisions: blockedDecisions,
    allowed_decisions: [
      "read-only diagnosis",
      "website/copy recommendations",
      "tracking validation checklist",
    ],
    next_checklist: compactList([
      "Name the primary business conversion: lead, signup, purchase, booking, or other.",
      "Map that goal to one provider event or conversion action.",
      "Verify where the event fires on the website or in GTM/GA4.",
      "Compare provider conversions with the website/analytics source of truth.",
      "Only then unlock CPA, ROAS, scale, pause, or budget recommendations.",
    ], 5),
    summary,
  };
}

function answerEvidence(source, detail) {
  return { source, detail: shortSentence(detail, 220) };
}

function inferredCompanyAnswer(audit = {}, questionId) {
  const signals = audit.website?.signals || {};
  const ctas = (signals.ctas || []).map(cleanMarketingText).filter(Boolean);
  const candidates = marketingCandidates(audit);
  const longestCandidates = [...candidates].sort((left, right) => right.length - left.length);
  const evidenceText = candidates.join(", ") || signals.title || "Public website scan";
  switch (questionId) {
    case "offer":
      return {
        answer: shortSentence(
          longestCandidates.find((item) => /google|meta|ads|audit|prioritized task/i.test(item) && item.length > 20)
          || longestCandidates.find((item) => item.length > 20)
          || signals.title
          || "",
        ),
        evidence: [answerEvidence("Website", evidenceText)],
      };
    case "persona":
      return {
        answer: "",
        evidence: [answerEvidence("Website", "No explicit primary customer/persona was proven from the available sources.")],
      };
    case "usp":
      return {
        answer: shortSentence(
          ctas.find((cta) => /seconds|coffee|prioritized|faster/i.test(cta))
          || ctas.find((cta) => /free|money-back|no credit card/i.test(cta))
          || "",
        ),
        evidence: [answerEvidence("Website", ctas.join(", ") || "CTA scan")],
      };
    case "primary_conversion":
      return {
        answer: shortSentence(
          ctas.find((cta) => /get|book|start|audit|demo|contact/i.test(cta))
          || ctas.find((cta) => /connect/i.test(cta))
          || "",
        ),
        evidence: [answerEvidence("Website", ctas.join(", ") || "No CTA found"), answerEvidence("Ads", metaMappingNeedsValidation(audit) ? "Ad conversion mapping still needs validation." : "No conversion mapping blocker detected.")],
      };
    case "meta_event_mapping":
      return metaEventMappingAnswer(audit);
    case "pricing_model":
      return {
        answer: pricingAnswer(audit),
        evidence: [answerEvidence("Website", pricingAnswer(audit) || "No pricing/trial proof found.")],
      };
    case "market":
      return {
        answer: "",
        evidence: [answerEvidence("Website", "No explicit market/geography was proven from the available sources.")],
      };
    case "active_channels":
      return {
        answer: activeChannelAnswer(audit),
        evidence: [answerEvidence("Connected sources", activeChannelAnswer(audit) || "No connected marketing source found.")],
      };
    case "budget":
      return {
        answer: providerSpendSummary(audit),
        evidence: [answerEvidence("Ad accounts", providerSpendSummary(audit) || "No ad spend proof loaded.")],
      };
    case "campaign_focus":
      return {
        answer: campaignFocusAnswer(audit),
        evidence: [answerEvidence("Ad accounts", campaignFocusAnswer(audit) || "No campaign objective proof loaded.")],
      };
    case "tracking_stack":
      return {
        answer: trackingStackAnswer(audit),
        evidence: [answerEvidence("Website + connected sources", trackingStackAnswer(audit))],
      };
    case "proof":
      return {
        answer: proofAnswer(audit),
        evidence: [answerEvidence("Website", proofAnswer(audit) || "No clear proof or guarantee detected.")],
      };
    case "constraints":
      return {
        answer: "Do not change ad accounts, budgets, tracking containers, or Slack/email outputs without separate approval.",
        evidence: [answerEvidence("Lumy policy", "Write actions remain approval-gated.")],
      };
    default:
      return { answer: "", evidence: [] };
  }
}

function buildCompanyContext(audit = {}, saved = {}) {
  const savedAnswers = saved.answers || {};
  const questions = COMPANY_CONTEXT_QUESTIONS.map((item) => {
    const inferred = inferredCompanyAnswer(audit, item.id);
    const userAnswer = String(savedAnswers[item.id] || "").trim();
    const hasInferredAnswer = Boolean(inferred.answer);
    const answer = userAnswer || inferred.answer || "";
    const status = userAnswer ? "confirmed" : hasInferredAnswer ? "inferred" : "missing";
    return {
      ...item,
      status,
      answer,
      inferred_answer: inferred.answer || "",
      user_answer: userAnswer,
      evidence: inferred.evidence || [],
      missing: status === "missing" ? "Needs client input." : "",
    };
  });
  return {
    questions,
    completion: {
      total: questions.length,
      answered: questions.filter((item) => item.status !== "missing").length,
      confirmed: questions.filter((item) => item.status === "confirmed").length,
      missing: questions.filter((item) => item.status === "missing").length,
    },
  };
}

export function normalizeContextPayload(input = {}) {
  const audit = normalizeAuditId(input.audit_id);
  if (audit.error) return { audit_id: "", answers: {}, user_notes: "", error: audit.error };
  const rawNotes = String(input.user_notes ?? input.notes ?? "").replace(/\r\n/g, "\n");
  if (rawNotes.length > 4000) {
    return {
      audit_id: audit.audit_id,
      answers: {},
      user_notes: "",
      error: "Context notes are too long. Keep them under 4000 characters.",
    };
  }
  const allowedIds = new Set(COMPANY_CONTEXT_QUESTIONS.map((item) => item.id));
  const answers = {};
  if (input.answers && typeof input.answers === "object" && !Array.isArray(input.answers)) {
    for (const [key, value] of Object.entries(input.answers)) {
      if (!allowedIds.has(key)) continue;
      const answer = String(value || "").replace(/\r\n/g, "\n").trim();
      if (answer.length > 1200) {
        return {
          audit_id: audit.audit_id,
          answers: {},
          user_notes: "",
          error: `Context answer is too long for ${key}. Keep each answer under 1200 characters.`,
        };
      }
      answers[key] = answer;
    }
  }
  return {
    audit_id: audit.audit_id,
    answers,
    user_notes: rawNotes.trim(),
    error: "",
  };
}

export function buildDecisionContext(audit = {}, saved = {}) {
  const timestamp = nowIso();
  const createdAt = saved.created_at || timestamp;
  const conversionMappingConfirmation = saved.conversion_mapping_confirmation
    || audit.conversion_mapping_confirmation
    || audit.audit?.conversion_mapping_status?.confirmation
    || null;
  return {
    audit_id: audit.audit_id,
    url: audit.url || "",
    created_at: createdAt,
    updated_at: saved.updated_at || timestamp,
    answers: saved.answers || {},
    conversion_mapping_confirmation: conversionMappingConfirmation,
    company_context: buildCompanyContext(audit, saved),
    source_summary: contextSourceSummary(audit),
    anomaly_flags: detectAuditAnomalies(audit),
    assumptions: contextAssumptions(audit),
    missing_proof: contextMissingProof(audit),
    blocked_actions: contextBlockedActions(audit),
    user_notes: String(saved.user_notes || "").slice(0, 4000),
  };
}

async function loadContextRecord(auditId) {
  if (useFirestore()) {
    const snapshot = await firestoreDoc("contexts", auditId).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  return readJsonIfExists(path.join(CONTEXT_DIR, `${auditId}.json`));
}

async function saveContextRecord(record) {
  if (useFirestore()) {
    await firestoreDoc("contexts", record.audit_id).set({
      ...record,
      stored_at: serverTimestamp(),
    });
    return;
  }
  await mkdir(CONTEXT_DIR, { recursive: true });
  await writeFile(path.join(CONTEXT_DIR, `${record.audit_id}.json`), JSON.stringify(record, null, 2));
}

async function getDecisionContext(auditId = "") {
  let audit;
  if (auditId) {
    const normalized = normalizeAuditId(auditId);
    if (normalized.error) throw httpError(400, normalized.error);
    audit = await loadAuditRecord(normalized.audit_id);
  } else {
    audit = await loadLatestAuditRecord();
  }
  const saved = await loadContextRecord(audit.audit_id);
  return {
    ok: true,
    generated: !saved,
    context: buildDecisionContext(audit, saved || {}),
  };
}

async function updateDecisionContext(body = {}) {
  const normalized = normalizeContextPayload(body);
  if (normalized.error) throw httpError(400, normalized.error);
  const audit = await loadAuditRecord(normalized.audit_id);
  const saved = await loadContextRecord(normalized.audit_id);
  const updatedAt = nowIso();
  const context = buildDecisionContext(audit, {
    ...(saved || {}),
    created_at: saved?.created_at || updatedAt,
    answers: Object.keys(normalized.answers).length ? normalized.answers : saved?.answers || {},
    conversion_mapping_confirmation: saved?.conversion_mapping_confirmation || audit.conversion_mapping_confirmation || null,
    user_notes: normalized.user_notes,
    updated_at: updatedAt,
  });
  await saveContextRecord(context);
  return { ok: true, context };
}

async function updateConversionMappingConfirmation(body = {}, source = "api") {
  const auditCheck = normalizeAuditId(body.audit_id);
  if (auditCheck.error) throw httpError(400, auditCheck.error);
  const audit = await loadAuditRecord(auditCheck.audit_id);
  const confirmation = normalizeConversionMappingConfirmation({
    ...body,
    status: body.status ?? body.decision ?? body.confirmed ?? "confirmed",
    source,
  }, audit);
  if (confirmation.error) throw httpError(400, confirmation.error);

  const saved = await loadContextRecord(confirmation.audit_id);
  const updatedAt = nowIso();
  const previousAnswers = saved?.answers || {};
  const mappingAnswer = confirmation.status === "confirmed"
    ? `Confirmed: ${confirmation.event_name}${confirmation.business_goal ? ` = ${confirmation.business_goal}` : ""}`
    : confirmation.status === "rejected"
      ? `Rejected: ${confirmation.event_name}${confirmation.business_goal ? ` = ${confirmation.business_goal}` : ""}`
      : previousAnswers.meta_event_mapping || "";
  const answers = {
    ...previousAnswers,
    ...(confirmation.business_goal ? { primary_conversion: confirmation.business_goal } : {}),
    ...(mappingAnswer ? { meta_event_mapping: mappingAnswer } : {}),
  };
  const context = buildDecisionContext(audit, {
    ...(saved || {}),
    created_at: saved?.created_at || updatedAt,
    updated_at: updatedAt,
    answers,
    user_notes: saved?.user_notes || "",
    conversion_mapping_confirmation: confirmation,
  });
  await saveContextRecord(context);

  const nextAudit = {
    ...audit,
    conversion_mapping_confirmation: confirmation,
    audit: {
      ...(audit.audit || {}),
      conversion_mapping_confirmation: confirmation,
    },
  };
  nextAudit.audit.conversion_mapping_status = buildConversionMappingStatus(nextAudit, {
    conversion_mapping_confirmation: confirmation,
  });
  await saveAuditRecord(nextAudit);
  await appendLogRecord("decisions", {
    created_at: updatedAt,
    audit_id: confirmation.audit_id,
    decision: "conversion_mapping_confirmation",
    status: confirmation.status,
    provider: confirmation.provider,
    event_name: confirmation.event_name,
    business_goal: confirmation.business_goal,
    source,
    write_policy: "local_context_only_no_external_writes",
  });

  return {
    ok: true,
    audit_id: confirmation.audit_id,
    conversion_mapping_confirmation: confirmation,
    conversion_mapping_status: nextAudit.audit.conversion_mapping_status,
    context,
    write_policy: "local_context_only_no_external_writes",
  };
}

async function saveTaskArtifact(auditId, taskId, content) {
  if (useFirestore()) {
    await firestoreDoc("task_artifacts", `${auditId}-${taskId}`).set({
      audit_id: auditId,
      task_id: taskId,
      content,
      created_at: nowIso(),
      stored_at: serverTimestamp(),
    });
    return `Firestore artifact: task_artifacts/${auditId}-${taskId}`;
  }

  await mkdir(TASK_DIR, { recursive: true });
  const artifactPath = path.join(TASK_DIR, `${auditId}-${taskId}.md`);
  await writeFile(artifactPath, content);
  return `Artifact written: demo/state/tasks/${auditId}-${taskId}.md`;
}

function teamIdFromSlackInstallation(installation = {}) {
  return String(installation?.team?.id || installation?.team_id || "").trim();
}

async function readSlackInstallation(testerId = "") {
  const cleanTesterId = normalizeTesterId(testerId);
  if (cleanTesterId) {
    if (useFirestore()) {
      const snapshot = await firestoreDoc("slack_installations", cleanTesterId).get();
      return snapshot.exists ? snapshot.data() : null;
    }
    const installations = await readLocalObjectMap(SLACK_INSTALLATIONS_FILE);
    return installations[cleanTesterId] || null;
  }
  if (useFirestore()) {
    const snapshot = await firestoreDoc("slack", "install").get();
    return snapshot.exists ? snapshot.data() : null;
  }
  return readJsonIfExists(SLACK_INSTALLATION_FILE);
}

async function readSlackInstallationForTeam(teamId = "") {
  const cleanTeamId = String(teamId || "").trim();
  if (!cleanTeamId) return readSlackInstallation();
  if (useFirestore()) {
    const workspace = await firestoreDoc("slack_workspaces", cleanTeamId).get();
    const testerId = workspace.exists ? normalizeTesterId(workspace.data()?.tester_id) : "";
    if (testerId) return readSlackInstallation(testerId);
    return readSlackInstallation();
  }
  const workspaces = await readLocalObjectMap(SLACK_WORKSPACES_FILE);
  const testerId = normalizeTesterId(workspaces[cleanTeamId]?.tester_id);
  return testerId ? readSlackInstallation(testerId) : readSlackInstallation();
}

async function saveSlackInstallation(payload, testerId = "") {
  const cleanTesterId = normalizeTesterId(testerId);
  const teamId = teamIdFromSlackInstallation(payload);
  const installation = {
    ...payload,
    tester_id: cleanTesterId || payload?.tester_id || "",
    updated_at: nowIso(),
  };
  if (cleanTesterId) {
    if (useFirestore()) {
      await firestoreDoc("slack_installations", cleanTesterId).set({
        ...installation,
        stored_at: serverTimestamp(),
      }, { merge: true });
      if (teamId) {
        await firestoreDoc("slack_workspaces", teamId).set({
          team_id: teamId,
          tester_id: cleanTesterId,
          team: payload.team || null,
          updated_at: nowIso(),
          stored_at: serverTimestamp(),
        }, { merge: true });
      }
      return;
    }
    const installations = await readLocalObjectMap(SLACK_INSTALLATIONS_FILE);
    installations[cleanTesterId] = installation;
    await writeLocalObjectMap(SLACK_INSTALLATIONS_FILE, installations);
    if (teamId) {
      const workspaces = await readLocalObjectMap(SLACK_WORKSPACES_FILE);
      workspaces[teamId] = { team_id: teamId, tester_id: cleanTesterId, team: payload.team || null, updated_at: nowIso() };
      await writeLocalObjectMap(SLACK_WORKSPACES_FILE, workspaces);
    }
    return;
  }
  if (useFirestore()) {
    await firestoreDoc("slack", "install").set({
      ...installation,
      stored_at: serverTimestamp(),
    }, { merge: true });
    return;
  }
  await mkdir(CREDENTIALS_DIR, { recursive: true });
  await writeFile(SLACK_INSTALLATION_FILE, JSON.stringify(installation, null, 2), { mode: 0o600 });
}

async function deleteSlackInstallation(testerId = "") {
  const cleanTesterId = normalizeTesterId(testerId);
  if (cleanTesterId) {
    const installation = await readSlackInstallation(cleanTesterId);
    const teamId = teamIdFromSlackInstallation(installation);
    if (useFirestore()) {
      await firestoreDoc("slack_installations", cleanTesterId).delete();
      if (teamId) await firestoreDoc("slack_workspaces", teamId).delete();
      return;
    }
    const installations = await readLocalObjectMap(SLACK_INSTALLATIONS_FILE);
    delete installations[cleanTesterId];
    await writeLocalObjectMap(SLACK_INSTALLATIONS_FILE, installations);
    if (teamId) {
      const workspaces = await readLocalObjectMap(SLACK_WORKSPACES_FILE);
      delete workspaces[teamId];
      await writeLocalObjectMap(SLACK_WORKSPACES_FILE, workspaces);
    }
    return;
  }
  if (useFirestore()) {
    await firestoreDoc("slack", "install").delete();
    return;
  }
  await rm(SLACK_INSTALLATION_FILE, { force: true });
}

async function readSlackNotificationState(testerId) {
  const cleanTesterId = normalizeTesterId(testerId);
  if (!cleanTesterId) return null;
  if (useFirestore()) {
    const snapshot = await firestoreDoc("slack_notifications", cleanTesterId).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  const payload = await readJsonIfExists(SLACK_NOTIFICATION_FILE);
  return payload?.[cleanTesterId] || null;
}

async function saveSlackNotificationState(testerId, patch = {}) {
  const cleanTesterId = normalizeTesterId(testerId);
  if (!cleanTesterId) return;
  if (useFirestore()) {
    await firestoreDoc("slack_notifications", cleanTesterId).set({
      ...patch,
      stored_at: serverTimestamp(),
    }, { merge: true });
    return;
  }
  const payload = await readJsonIfExists(SLACK_NOTIFICATION_FILE) || {};
  payload[cleanTesterId] = {
    ...(payload[cleanTesterId] || {}),
    ...patch,
  };
  await mkdir(CREDENTIALS_DIR, { recursive: true });
  await writeFile(SLACK_NOTIFICATION_FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
}

const PIPEDREAM_CONNECTORS = {
  google: { key: "google_ads", provider: "google", label: "Google Ads", type: "ads" },
  meta: { key: "meta_ads", provider: "meta", label: "Meta Ads", type: "ads" },
  slack: { key: "slack", provider: "slack", label: "Slack", type: "chat" },
};

function adsConnectorMode(env = process.env) {
  return String(
    env.LUMY_ADS_CONNECT_MODE
    || env.LUMY_CONNECTOR_MOCK_MODE
    || env.LUMY_MOCK_ADS_CONNECTORS
    || "live",
  ).trim().toLowerCase();
}

export function adsConnectorMockModeEnabled(env = process.env) {
  return ["mock", "handoff", "true", "1", "yes"].includes(adsConnectorMode(env));
}

function adsProviderLabel(provider) {
  return provider === "google" ? "Google Ads" : "Meta Ads";
}

function adsProviderKey(provider) {
  return provider === "google" ? "google_ads" : "meta_ads";
}

export function mockAdsConnectorReadiness(provider) {
  const label = adsProviderLabel(provider);
  return {
    key: adsProviderKey(provider),
    provider,
    label,
    connected: false,
    readable: false,
    auth_connected: false,
    oauth_configured: true,
    mock_mode: true,
    pending_implementation: true,
    implementation_owner: "product_engineering",
    account_count: 0,
    selected_account_count: 0,
    total_accounts: 0,
    status_label: "Handoff mock",
    action_label: "Show status",
    detail_label: "Real connector is parked for implementation; Lumy uses demo context in this MVP.",
    missing: ["implementation_pending"],
    source: "mock_ads_handoff",
    auth_provider: "mock",
    runtime_error: null,
    write_policy: "mock_no_external_writes",
  };
}

export function mockAdsIntegrationReadiness() {
  const providers = {
    google_ads: mockAdsConnectorReadiness("google"),
    meta_ads: mockAdsConnectorReadiness("meta"),
  };
  return {
    kind: "ads_readiness",
    source: "mock_ads_handoff",
    configured: true,
    runtime_available: true,
    runtime_error: null,
    active_ads_provider: {
      requested: "mock_handoff",
      order: ["mock:google", "mock:meta"],
      forced: true,
    },
    full_audit_ready: false,
    auth_connected_sources: [],
    readable_sources: [],
    providers,
    write_policy: "mock_no_external_writes",
  };
}

export function mockConnectorActionPayload(provider) {
  return {
    ok: true,
    provider,
    status: "mock_pending_implementation",
    auth_provider: "mock",
    source: "mock_ads_handoff",
    message: "Na potrzeby tego MVP nie podpinamy teraz realnego konta reklamowego. Lumy pokazuje docelowy workflow na mocku; realny connector to osobny task implementacyjny.",
    action_label: "Show status",
    return_path: "/#connect",
    write_policy: "mock_no_external_writes",
  };
}

function activeConnectorAuthProvider(req, provider) {
  const requestUrl = req?.url ? new URL(req.url, `http://${req.headers.host}`) : null;
  if (provider === "slack") {
    const requestedSlack = String(
      requestUrl?.searchParams.get("auth_provider")
      || process.env.LUMY_SLACK_CONNECT_AUTH_PROVIDER
      || process.env.LUMY_SLACK_AUTH_PROVIDER
      || "slack_oauth",
    ).trim().toLowerCase();
    if (["pipedream", "slack_oauth", "native", "oauth"].includes(requestedSlack)) {
      return requestedSlack === "pipedream" ? "pipedream" : "slack_oauth";
    }
    return "slack_oauth";
  }
  if (["google", "meta"].includes(provider) && adsConnectorMockModeEnabled(process.env)) {
    return "mock";
  }
  if (provider === "meta") {
    const requestedMeta = String(
      requestUrl?.searchParams.get("auth_provider")
      || process.env.LUMY_META_CONNECT_AUTH_PROVIDER
      || process.env.LUMY_META_AUTH_PROVIDER
      || "",
    ).trim().toLowerCase();
    if (["mock", "handoff"].includes(requestedMeta)) return "mock";
    if (["direct", "meta_oauth", "oauth"].includes(requestedMeta)) return "meta_oauth";
    if (requestedMeta === "pipedream") return "pipedream";
    if (requestedMeta === "pipeboard") return "pipeboard";
    if (requestedMeta === "adweave") return "adweave";
    if (requestedMeta === "flyweel") return "flyweel";
    if (hasPipeboardConfig(process.env)) return "pipeboard";
    if (hasAdweaveConfig(process.env)) return "adweave";
    if (flyweelBridgeStatus(process.env).configured) return "flyweel";
    if (hasMetaOAuthConfig(process.env)) return "meta_oauth";
  }
  if (provider === "google") {
    const explicitGoogle = String(requestUrl?.searchParams.get("auth_provider") || "").trim().toLowerCase();
    if (["mock", "handoff"].includes(explicitGoogle)) return "mock";
    if (explicitGoogle === "pipeboard") return "pipeboard";
    if (explicitGoogle === "pipedream") return "pipedream";
    if (
      explicitGoogle === "flyweel"
      && process.env.LUMY_ALLOW_FLYWEEL_CONNECT_FALLBACK === "true"
    ) return "flyweel";

    const requestedGoogle = String(
      process.env.LUMY_GOOGLE_CONNECT_AUTH_PROVIDER
      || process.env.LUMY_GOOGLE_AUTH_PROVIDER
      || "",
    ).trim().toLowerCase();
    if (["mock", "handoff"].includes(requestedGoogle)) return "mock";
    if (requestedGoogle === "pipeboard") return "pipeboard";
    if (requestedGoogle === "pipedream") return "pipedream";
    if (
      requestedGoogle === "flyweel"
      && process.env.LUMY_ALLOW_FLYWEEL_CONNECT_FALLBACK === "true"
    ) return "flyweel";

    if (pipeboardGoogleStatus(process.env).configured) return "pipeboard";

    const requestedGlobal = String(
      process.env.LUMY_CONNECT_AUTH_PROVIDER
      || process.env.LUMY_ADS_AUTH_PROVIDER
      || "",
    ).trim().toLowerCase();
    if (requestedGlobal === "pipeboard") return "pipeboard";
    if (
      requestedGlobal === "flyweel"
      && process.env.LUMY_ALLOW_FLYWEEL_CONNECT_FALLBACK === "true"
    ) return "flyweel";
    return "pipedream";
  }
  const requested = String(
    requestUrl?.searchParams.get("auth_provider")
    || process.env.LUMY_CONNECT_AUTH_PROVIDER
    || process.env.LUMY_ADS_AUTH_PROVIDER
    || "pipedream",
  ).trim().toLowerCase();
  if (
    requested === "flyweel"
    && ["google", "meta"].includes(provider)
    && process.env.LUMY_ALLOW_FLYWEEL_CONNECT_FALLBACK === "true"
  ) {
    return "flyweel";
  }
  return "pipedream";
}

function selfServiceConnectEnabled(req, provider = "") {
  return activeConnectorAuthProvider(req, provider) === "pipedream";
}

function pipedreamAccountsFromResponse(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.accounts)) return payload.accounts;
  return [];
}

function pipedreamAccountUsable(account) {
  if (!account || typeof account !== "object") return false;
  if (account.dead === true) return false;
  if (account.healthy === false) return false;
  return true;
}

function pipedreamAdsReadsEnabled(provider) {
  if (String(process.env.LUMY_PIPEDREAM_ADS_READS_ENABLED || "").toLowerCase() === "true") return true;
  const key = provider === "google" ? "LUMY_PIPEDREAM_GOOGLE_ADS_READS_ENABLED" : "LUMY_PIPEDREAM_META_ADS_READS_ENABLED";
  const explicit = String(process.env[key] || "").toLowerCase();
  if (["true", "false"].includes(explicit)) return explicit === "true";
  return provider === "google";
}

async function pipedreamConnectorReadiness(provider, tester) {
  const config = PIPEDREAM_CONNECTORS[provider];
  if (!config) throw httpError(400, "Unsupported connector provider.");

  const configured = hasPipedreamConnectConfig(process.env);
  const appSlug = pipedreamAppSlugForProvider(provider, process.env);
  const missing = [];
  let runtimeError = "";
  let accounts = [];

  if (!configured) missing.push("pipedream_config");
  if (configured && !appSlug) missing.push("pipedream_app_slug");

  if (configured && appSlug) {
    try {
      const client = createPipedreamConnectClient(process.env);
      const response = await client.listAccounts({
        app: appSlug,
        externalUserId: tester.external_user_id,
      });
      accounts = pipedreamAccountsFromResponse(response).filter(pipedreamAccountUsable);
    } catch (error) {
      runtimeError = String(error.message || error).slice(0, 180);
      missing.push("pipedream_status");
    }
  }

  const connected = accounts.length > 0;
  const readable = config.type === "ads"
    ? connected && pipedreamAdsReadsEnabled(provider)
    : connected;
  const account = accounts[0] || null;
  let statusLabel = "Connect";
  let actionLabel = `Connect ${config.label}`;

  if (!configured) {
    statusLabel = "Pipedream setup needed";
    actionLabel = "Configure Pipedream";
  } else if (!appSlug) {
    statusLabel = provider === "meta" ? "Meta app missing" : "App mapping missing";
    actionLabel = provider === "meta" ? "Set Meta app slug" : "Set app slug";
  } else if (runtimeError) {
    statusLabel = "Status unavailable";
    actionLabel = "Retry";
  } else if (readable) {
    statusLabel = "Ready";
    actionLabel = "Reconnect";
  } else if (connected) {
    statusLabel = "Connected";
    actionLabel = config.type === "ads" ? "Data read setup pending" : "Reconnect";
  }

  return {
    key: config.key,
    provider,
    label: config.label,
    connected,
    readable,
    auth_connected: connected,
    oauth_configured: Boolean(configured && appSlug),
    app_slug: appSlug || null,
    account_count: accounts.length,
    account_id: account?.id || null,
    account_name: account?.name || null,
    external_id: account?.external_id || null,
    selected_account_count: accounts.length,
    total_accounts: accounts.length,
    status_label: statusLabel,
    action_label: actionLabel,
    missing,
    source: "pipedream_connect",
    auth_provider: "pipedream",
    runtime_error: runtimeError || null,
    write_policy: "user_authorized_oauth_only",
  };
}

function flyweelProviderForConnect(provider = {}) {
  return {
    key: provider.key || "meta_ads",
    provider: provider.provider || "meta",
    label: provider.label || "Meta Ads",
    connected: Boolean(provider.connected),
    readable: Boolean(provider.readable),
    auth_connected: Boolean(provider.connected),
    oauth_configured: !provider.missing?.includes("flyweel_runtime"),
    account_count: provider.total_accounts || 0,
    account_id: provider.account_id || null,
    account_name: provider.account_name || null,
    external_id: provider.account_id || null,
    selected_account_count: provider.selected_account_count || 0,
    total_accounts: provider.total_accounts || 0,
    last_sync: provider.last_sync || null,
    sync_status: provider.sync_status || null,
    status_label: provider.status_label || "Connect required",
    action_label: provider.readable ? "Ready for full audit" : provider.connected ? "Select account in Flyweel" : "Connect Meta",
    missing: provider.missing || [],
    source: "flyweel_mcp",
    auth_provider: "flyweel",
    runtime_error: provider.runtime_error || null,
    write_policy: "read_only_mcp_no_external_writes",
  };
}

async function metaFlyweelConnectorReadiness() {
  const ads = await adsIntegrationReadiness();
  const meta = ads.providers?.meta_ads;
  if (!meta) return null;
  return {
    ...flyweelProviderForConnect(meta),
    oauth_configured: Boolean(ads.configured),
    runtime_error: ads.runtime_error || null,
  };
}

async function metaPipeboardConnectorReadiness() {
  const status = pipeboardMetaStatus(process.env);
  const missing = [];
  let runtimeError = "";
  let accounts = [];
  let toolsListed = false;

  if (!status.configured) missing.push("pipeboard_runtime");

  const client = buildAdsProviderClients(process.env).pipeboard;
  if (status.configured && !client) missing.push("pipeboard_client");

  if (client?.listTools && client?.getAdAccounts) {
    try {
      const toolsResult = await client.listTools();
      const toolNames = Array.isArray(toolsResult?.tools) ? toolsResult.tools.map((tool) => tool.name).filter(Boolean) : [];
      toolsListed = toolNames.includes("get_ad_accounts") && toolNames.includes("bulk_get_insights");
      if (!toolsListed) missing.push("pipeboard_read_tools");
      const accountPayload = await client.getAdAccounts({
        limit: Number(process.env.LUMY_PIPEBOARD_META_ACCOUNT_LIMIT || process.env.LUMY_META_ADS_ACCOUNT_LIMIT || 50),
      });
      accounts = rowsFromPipeboardPayload(accountPayload, ["accounts", "ad_accounts", "data", "results"]);
    } catch (error) {
      runtimeError = String(error.message || error).slice(0, 180);
      missing.push(/oauth|token|auth|unauthorized|forbidden/i.test(runtimeError) ? "pipeboard_meta_auth" : "pipeboard_status");
    }
  }

  const selected = selectPipeboardMetaAccount(accounts, process.env);
  const connected = Boolean(selected && pipeboardAccountId(selected));
  const readable = Boolean(connected && toolsListed && !runtimeError);
  if (status.configured && !connected && !runtimeError) missing.push("pipeboard_meta_account");

  return {
    key: "meta_ads",
    provider: "meta",
    label: "Meta Ads",
    connected,
    readable,
    auth_connected: connected,
    oauth_configured: status.configured,
    account_count: accounts.length,
    account_id: selected ? pipeboardAccountId(selected) : null,
    account_name: selected?.name || selected?.account_name || null,
    external_id: selected ? pipeboardAccountId(selected) : null,
    selected_account_count: connected ? 1 : 0,
    total_accounts: accounts.length,
    status_label: !status.configured
      ? "Pipeboard setup needed"
      : runtimeError
        ? "Reconnect Meta in Pipeboard"
        : readable
          ? "Ready"
          : "Connect Meta in Pipeboard",
    action_label: readable ? "Ready for full audit" : "Reconnect in Pipeboard",
    missing,
    source: "pipeboard_mcp",
    auth_provider: "pipeboard",
    runtime_error: runtimeError || null,
    write_policy: "read_only_mcp_no_external_writes",
  };
}

function pipeboardGoogleCustomerId(customer = {}) {
  if (typeof customer === "string") return String(customer || "").trim().replace(/^customers\//i, "").replace(/-/g, "");
  if (!customer || typeof customer !== "object") return "";
  return String(
    customer.id
      || customer.customer_id
      || customer.customerId
      || customer.resource_name
      || customer.resourceName
      || customer.name
      || ""
  ).trim().replace(/^customers\//i, "").replace(/-/g, "");
}

function selectPipeboardGoogleCustomerForStatus(customers = []) {
  const requested = pipeboardGoogleCustomerId(process.env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_ID || process.env.LUMY_GOOGLE_ADS_CUSTOMER_ID);
  if (requested) return customers.find((customer) => pipeboardGoogleCustomerId(customer) === requested) || requested;
  return customers.find((customer) => pipeboardGoogleCustomerId(customer)) || null;
}

async function googlePipeboardConnectorReadiness() {
  const status = pipeboardGoogleStatus(process.env);
  const missing = [];
  let runtimeError = "";
  let customers = [];
  let toolsListed = false;

  if (!status.configured) missing.push("pipeboard_google_runtime");

  const client = buildAdsProviderClients(process.env).pipeboard_google;
  if (status.configured && !client) missing.push("pipeboard_google_client");

  if (client?.listTools && client?.listGoogleCustomers) {
    try {
      const toolsResult = await client.listTools();
      const toolNames = Array.isArray(toolsResult?.tools) ? toolsResult.tools.map((tool) => tool.name).filter(Boolean) : [];
      toolsListed = toolNames.includes("list_google_ads_customers") && toolNames.includes("execute_google_ads_gaql_query");
      if (!toolsListed) missing.push("pipeboard_google_read_tools");
      const customerPayload = await client.listGoogleCustomers({
        limit: Number(process.env.LUMY_PIPEBOARD_GOOGLE_ADS_CUSTOMER_LIMIT || process.env.LUMY_GOOGLE_ADS_CUSTOMER_LIMIT || 50),
      });
      customers = rowsFromPipeboardPayload(customerPayload, ["customers", "customer_ids", "resourceNames", "resource_names", "data", "results"]);
    } catch (error) {
      runtimeError = String(error.message || error).slice(0, 180);
      missing.push(/oauth|token|auth|unauthorized|forbidden/i.test(runtimeError) ? "pipeboard_google_auth" : "pipeboard_google_status");
    }
  }

  const selected = selectPipeboardGoogleCustomerForStatus(customers);
  const customerId = pipeboardGoogleCustomerId(selected);
  const connected = Boolean(customerId);
  const readable = Boolean(connected && toolsListed && !runtimeError);
  if (status.configured && !connected && !runtimeError) missing.push("pipeboard_google_customer");

  return {
    key: "google_ads",
    provider: "google",
    label: "Google Ads",
    connected,
    readable,
    auth_connected: connected,
    oauth_configured: status.configured,
    account_count: customers.length,
    account_id: customerId || null,
    account_name: selected && typeof selected === "object" ? (selected.descriptive_name || selected.name || selected.customer_name || null) : null,
    external_id: customerId || null,
    selected_account_count: connected ? 1 : 0,
    total_accounts: customers.length,
    status_label: !status.configured
      ? "Pipeboard setup needed"
      : runtimeError
        ? "Reconnect Google Ads in Pipeboard"
        : readable
          ? "Ready"
          : "Connect Google Ads in Pipeboard",
    action_label: readable ? "Ready for full audit" : "Reconnect in Pipeboard",
    missing,
    source: "pipeboard_mcp",
    auth_provider: "pipeboard",
    runtime_error: runtimeError || null,
    write_policy: "read_only_mcp_no_external_writes",
  };
}

async function metaAdweaveConnectorReadiness() {
  const status = adweaveMetaStatus(process.env);
  const missing = [];
  let runtimeError = "";
  let accounts = [];
  let toolsListed = false;

  if (!status.configured) missing.push("adweave_runtime");

  const client = buildAdsProviderClients(process.env).adweave;
  if (status.configured && !client) missing.push("adweave_client");

  if (client?.listTools && client?.getAdAccounts) {
    try {
      const toolsResult = await client.listTools();
      const toolNames = Array.isArray(toolsResult?.tools) ? toolsResult.tools.map((tool) => tool.name).filter(Boolean) : [];
      toolsListed = toolNames.includes("tool_get_ad_accounts") && toolNames.includes("tool_get_insights");
      if (!toolsListed) missing.push("adweave_read_tools");
      const accountPayload = await client.getAdAccounts({
        limit: Number(process.env.LUMY_ADWEAVE_META_ACCOUNT_LIMIT || process.env.LUMY_META_ADS_ACCOUNT_LIMIT || 50),
      });
      accounts = rowsFromAdweavePayload(accountPayload, ["accounts", "ad_accounts", "data"]);
    } catch (error) {
      runtimeError = String(error.message || error).slice(0, 180);
      missing.push(/bad signature|oauth|token|auth/i.test(runtimeError) ? "adweave_meta_auth" : "adweave_status");
    }
  }

  const selected = selectAdweaveMetaAccount(accounts, process.env);
  const connected = Boolean(selected && adweaveAccountId(selected));
  const readable = Boolean(connected && toolsListed && !runtimeError);
  if (status.configured && !connected && !runtimeError) missing.push("adweave_meta_account");

  return {
    key: "meta_ads",
    provider: "meta",
    label: "Meta Ads",
    connected,
    readable,
    auth_connected: connected,
    oauth_configured: status.configured,
    account_count: accounts.length,
    account_id: selected ? adweaveAccountId(selected) : null,
    account_name: selected?.name || selected?.account_name || null,
    external_id: selected ? adweaveAccountId(selected) : null,
    selected_account_count: connected ? 1 : 0,
    total_accounts: accounts.length,
    status_label: !status.configured
      ? "AdWeave setup needed"
      : runtimeError
        ? "Reconnect Meta in AdWeave"
        : readable
          ? "Ready"
          : "Connect Meta in AdWeave",
    action_label: readable ? "Ready for full audit" : "Reconnect in AdWeave",
    missing,
    source: "adweave_mcp",
    auth_provider: "adweave",
    runtime_error: runtimeError || null,
    write_policy: "read_only_mcp_no_external_writes",
  };
}

async function metaDirectConnectorReadiness(tester) {
  const configured = hasMetaOAuthConfig(process.env);
  const missing = [];
  let connection = null;
  if (!configured) missing.push("meta_oauth_config");
  if (tester?.id) connection = await readMetaConnection(tester.id);
  const selectedAccount = connection?.selected_account || null;
  const connected = Boolean(connection?.access_token && selectedAccount?.id);
  if (configured && !connected) missing.push("oauth_connection");
  const accountCount = Array.isArray(connection?.accounts) ? connection.accounts.length : 0;
  return {
    key: "meta_ads",
    provider: "meta",
    label: "Meta Ads",
    connected,
    readable: connected,
    auth_connected: connected,
    oauth_configured: configured,
    app_slug: null,
    account_count: accountCount,
    account_id: selectedAccount?.id || null,
    account_name: selectedAccount?.name || null,
    external_id: selectedAccount?.id || null,
    selected_account_count: connected ? 1 : 0,
    total_accounts: accountCount,
    status_label: !configured ? "Setup needed" : connected ? "Ready" : "Connect account",
    action_label: !configured ? "Configure Meta OAuth" : connected ? "Reconnect" : "Connect Meta",
    missing,
    source: "meta_direct_oauth",
    auth_provider: "meta_oauth",
    runtime_error: null,
    write_policy: "read_only_oauth_no_external_writes",
  };
}

async function pipedreamAdsIntegrationReadiness(tester) {
  if (adsConnectorMockModeEnabled(process.env)) {
    return mockAdsIntegrationReadiness();
  }
  const [pipeboardGoogle, pipeboardMeta] = await Promise.all([
    googlePipeboardConnectorReadiness(),
    metaPipeboardConnectorReadiness(),
  ]);
  const [pipedreamGoogle, adweaveMeta, flyweelMeta] = await Promise.all([
    pipeboardGoogle?.oauth_configured || pipeboardGoogle?.connected
      ? null
      : pipedreamConnectorReadiness("google", tester),
    pipeboardMeta?.oauth_configured || pipeboardMeta?.connected
      ? null
      : metaAdweaveConnectorReadiness(),
    pipeboardMeta?.oauth_configured || pipeboardMeta?.connected
      ? null
      : metaFlyweelConnectorReadiness(),
  ]);
  const google = pipeboardGoogle?.oauth_configured || pipeboardGoogle?.connected
    ? pipeboardGoogle
    : pipedreamGoogle;
  const meta = pipeboardMeta?.oauth_configured || pipeboardMeta?.connected
    ? pipeboardMeta
    : adweaveMeta?.oauth_configured || adweaveMeta?.connected
      ? adweaveMeta
      : flyweelMeta?.oauth_configured || flyweelMeta?.connected
        ? flyweelMeta
        : await metaDirectConnectorReadiness(tester);
  const providers = {
    google_ads: google,
    meta_ads: meta,
  };
  const readableSources = Object.values(providers).filter((provider) => provider.readable);
  return {
    kind: "ads_readiness",
    source: "hybrid_ads_connect",
    configured: hasPipedreamConnectConfig(process.env) || Boolean(google.oauth_configured) || Boolean(meta.oauth_configured),
    runtime_available: hasPipedreamConnectConfig(process.env) || Boolean(google.oauth_configured) || Boolean(meta.oauth_configured),
    runtime_error: google.runtime_error || meta.runtime_error || null,
    active_ads_provider: { requested: "hybrid", order: [`${google.auth_provider || "unknown"}:google`, `${meta.auth_provider || "unknown"}:meta`], forced: true },
    full_audit_ready: readableSources.length > 0,
    auth_connected_sources: Object.values(providers).filter((provider) => provider.connected).map((provider) => provider.label),
    readable_sources: readableSources.map((provider) => provider.label),
    providers,
    write_policy: "user_authorized_oauth_only",
  };
}

function adsProviderKeyFromEvidence(item = {}) {
  const provider = String(item.provider || item.source || "").toLowerCase();
  if (provider.includes("google")) return "google_ads";
  if (provider.includes("meta") || provider.includes("facebook")) return "meta_ads";
  return "";
}

function providerLabelFromAdsKey(key = "") {
  if (key === "google_ads") return "Google Ads";
  if (key === "meta_ads") return "Meta Ads";
  return "Ads";
}

function adsRuntimeSourceFromEvidence(item = {}) {
  const adapter = String(item.adapter || item.source || item.source_type || item.auth_provider || "").trim();
  if (/pipeboard/i.test(adapter)) return { source: "pipeboard_mcp", auth_provider: "pipeboard" };
  if (/flyweel/i.test(adapter)) return { source: "flyweel_mcp", auth_provider: "flyweel" };
  if (/adweave/i.test(adapter)) return { source: "adweave_mcp", auth_provider: "adweave" };
  if (/pipedream/i.test(adapter)) return { source: "pipedream_connect", auth_provider: "pipedream" };
  return { source: item.source || item.source_type || "runtime_evidence", auth_provider: item.auth_provider || "runtime" };
}

export function runtimeAdsEvidenceSourcesFromAudit(audit = {}) {
  const auditId = audit.audit_id || "";
  const items = audit.provider_evidence?.items || [];
  return items
    .map((item) => {
      const key = adsProviderKeyFromEvidence(item);
      if (!key) return null;
      const adapter = String(item.adapter || item.source || item.source_type || item.auth_provider || "").trim();
      const status = String(item.status || "").toLowerCase();
      const isReadableStatus = ["available", "partial", "ready", "ok"].includes(status);
      const isManagedRuntime = /(pipeboard|flyweel|adweave|pipedream)/i.test(adapter)
        || /(managed_mcp|managed_oauth_proxy)/i.test(String(item.source_type || ""));
      if (!isReadableStatus || !isManagedRuntime) return null;
      const runtime = adsRuntimeSourceFromEvidence(item);
      return {
        key,
        label: providerLabelFromAdsKey(key),
        provider: key === "google_ads" ? "google" : "meta",
        audit_id: auditId,
        adapter,
        source: runtime.source,
        auth_provider: runtime.auth_provider,
        status: item.status || "available",
        account_id: item.account_id || item.customer_id || item.external_id || item.metrics?.account_id || null,
        account_name: item.account_name || item.customer_name || item.name || null,
        observed_at: item.observed_at || item.fetched_at || audit.created_at || audit.generated_at || null,
      };
    })
    .filter(Boolean);
}

export function mergeAdsRuntimeEvidenceIntoReadiness(ads = {}, audit = {}) {
  const sources = runtimeAdsEvidenceSourcesFromAudit(audit);
  if (!sources.length) return ads;

  const providers = { ...(ads.providers || {}) };
  for (const source of sources) {
    const existing = providers[source.key] || {
      key: source.key,
      provider: source.provider,
      label: source.label,
      missing: [],
    };
    providers[source.key] = {
      ...existing,
      key: source.key,
      provider: existing.provider || source.provider,
      label: existing.label || source.label,
      connected: true,
      readable: true,
      auth_connected: true,
      oauth_configured: true,
      account_id: existing.account_id || source.account_id,
      account_name: existing.account_name || source.account_name,
      external_id: existing.external_id || source.account_id,
      selected_account_count: Math.max(Number(existing.selected_account_count || 0), source.account_id ? 1 : 0),
      total_accounts: Math.max(Number(existing.total_accounts || existing.account_count || 0), source.account_id ? 1 : 0),
      status_label: existing.readable ? existing.status_label || "Ready" : "Ready from latest audit",
      action_label: "Ready for full audit",
      missing: (existing.missing || []).filter((item) => !/^(pipeboard|flyweel|adweave|pipedream|oauth)/i.test(String(item || ""))),
      source: source.source,
      auth_provider: source.auth_provider,
      runtime_error: existing.readable ? existing.runtime_error || null : null,
      runtime_evidence: source,
      write_policy: existing.write_policy || "read_only_mcp_no_external_writes",
    };
  }

  const providerValues = Object.values(providers);
  const readableSources = compactList(providerValues.filter((provider) => provider.readable).map((provider) => provider.label));
  const connectedSources = compactList(providerValues.filter((provider) => provider.connected).map((provider) => provider.label));
  return {
    ...ads,
    providers,
    full_audit_ready: readableSources.length > 0,
    auth_connected_sources: connectedSources,
    readable_sources: readableSources,
    runtime_evidence_sources: sources,
  };
}

async function pipedreamSlackStatus(tester) {
  const status = await pipedreamConnectorReadiness("slack", tester);
  return {
    connected: Boolean(status.connected),
    mode: "pipedream_connect",
    oauth_configured: Boolean(status.oauth_configured),
    socket_mode_configured: false,
    events_configured: false,
    channel_configured: Boolean(status.connected),
    team: status.account_name ? { id: status.account_id, name: status.account_name } : null,
    bot_user_id: null,
    scopes: ["chat:write"],
    status_label: status.status_label,
    action_label: status.action_label,
    account_id: status.account_id,
    external_id: status.external_id,
    auth_provider: "pipedream",
    missing: status.missing,
    runtime_error: status.runtime_error,
  };
}

async function saveSlackOAuthState(state, tester, returnTo = "/") {
  const payload = {
    state,
    tester_id: tester?.id || "",
    return_to: safeLocalReturnPath(returnTo),
    created_at: nowIso(),
  };
  if (useFirestore()) {
    await firestoreDoc("slack_oauth_states", state).set({
      ...payload,
      stored_at: serverTimestamp(),
    });
    return;
  }
  const states = await readLocalObjectMap(SLACK_OAUTH_STATE_FILE);
  states[state] = payload;
  await writeLocalObjectMap(SLACK_OAUTH_STATE_FILE, states);
}

async function readSlackOAuthState(state) {
  const cleanState = String(state || "").trim();
  if (!cleanState) return null;
  if (useFirestore()) {
    const snapshot = await firestoreDoc("slack_oauth_states", cleanState).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  const states = await readLocalObjectMap(SLACK_OAUTH_STATE_FILE);
  return states[cleanState] || null;
}

async function deleteSlackOAuthState(state) {
  const cleanState = String(state || "").trim();
  if (!cleanState) return;
  if (useFirestore()) {
    await firestoreDoc("slack_oauth_states", cleanState).delete();
    return;
  }
  const states = await readLocalObjectMap(SLACK_OAUTH_STATE_FILE);
  delete states[cleanState];
  await writeLocalObjectMap(SLACK_OAUTH_STATE_FILE, states);
}

async function readLocalObjectMap(filePath) {
  const current = await readJsonIfExists(filePath);
  return current && typeof current === "object" && !Array.isArray(current) ? current : {};
}

async function writeLocalObjectMap(filePath, payload) {
  await mkdir(CREDENTIALS_DIR, { recursive: true });
  await writeFile(filePath, JSON.stringify(payload, null, 2), { mode: 0o600 });
}

async function saveMetaOAuthState(state, tester, returnTo = "/") {
  const payload = {
    state,
    tester_id: tester.id,
    return_to: safeLocalReturnPath(returnTo),
    created_at: nowIso(),
  };
  if (useFirestore()) {
    await firestoreDoc("meta_oauth_states", state).set({
      ...payload,
      stored_at: serverTimestamp(),
    });
    return;
  }
  const states = await readLocalObjectMap(META_OAUTH_STATE_FILE);
  states[state] = payload;
  await writeLocalObjectMap(META_OAUTH_STATE_FILE, states);
}

async function readMetaOAuthState(state) {
  const cleanState = String(state || "").trim();
  if (!cleanState) return null;
  if (useFirestore()) {
    const snapshot = await firestoreDoc("meta_oauth_states", cleanState).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  const states = await readLocalObjectMap(META_OAUTH_STATE_FILE);
  return states[cleanState] || null;
}

async function deleteMetaOAuthState(state) {
  const cleanState = String(state || "").trim();
  if (!cleanState) return;
  if (useFirestore()) {
    await firestoreDoc("meta_oauth_states", cleanState).delete();
    return;
  }
  const states = await readLocalObjectMap(META_OAUTH_STATE_FILE);
  delete states[cleanState];
  await writeLocalObjectMap(META_OAUTH_STATE_FILE, states);
}

async function saveMetaConnection(testerId, record) {
  const cleanTesterId = normalizeTesterId(testerId);
  if (!cleanTesterId) throw new Error("Tester id is required for Meta connection.");
  const payload = {
    ...record,
    tester_id: cleanTesterId,
    updated_at: nowIso(),
  };
  if (useFirestore()) {
    await firestoreDoc("meta_connections", cleanTesterId).set({
      ...payload,
      stored_at: serverTimestamp(),
    }, { merge: true });
    return;
  }
  const connections = await readLocalObjectMap(META_CONNECTIONS_FILE);
  connections[cleanTesterId] = payload;
  await writeLocalObjectMap(META_CONNECTIONS_FILE, connections);
}

async function readMetaConnection(testerId) {
  const cleanTesterId = normalizeTesterId(testerId);
  if (!cleanTesterId) return null;
  if (useFirestore()) {
    const snapshot = await firestoreDoc("meta_connections", cleanTesterId).get();
    return snapshot.exists ? snapshot.data() : null;
  }
  const connections = await readLocalObjectMap(META_CONNECTIONS_FILE);
  return connections[cleanTesterId] || null;
}

async function deleteMetaConnection(testerId) {
  const cleanTesterId = normalizeTesterId(testerId);
  if (!cleanTesterId) return;
  if (useFirestore()) {
    await firestoreDoc("meta_connections", cleanTesterId).delete();
    return;
  }
  const connections = await readLocalObjectMap(META_CONNECTIONS_FILE);
  delete connections[cleanTesterId];
  await writeLocalObjectMap(META_CONNECTIONS_FILE, connections);
}

function normalizeUrl(input) {
  const raw = String(input || "").trim();
  if (!raw) throw new Error("URL is required.");
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const url = new URL(withProtocol);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http/https URLs are supported.");
  return url.toString();
}

function textFromHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function matchAll(html, regex, limit = 20) {
  return [...html.matchAll(regex)].slice(0, limit).map((match) => (match[1] || "").replace(/\s+/g, " ").trim()).filter(Boolean);
}

function extractSignals(html, finalUrl) {
  const text = textFromHtml(html);
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/\s+/g, " ").trim();
  const description = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1]
    || "").trim();
  const h1 = matchAll(html, /<h1[^>]*>([\s\S]*?)<\/h1>/gi, 8).map((value) => textFromHtml(value));
  const h2 = matchAll(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gi, 12).map((value) => textFromHtml(value));
  const links = [...html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .slice(0, 40)
    .map((match) => ({ href: match[1], text: textFromHtml(match[2]).slice(0, 80) }))
    .filter((link) => link.text || link.href);
  const forms = [...html.matchAll(/<form[\s\S]*?<\/form>/gi)].length;
  const buttons = matchAll(html, /<button[^>]*>([\s\S]*?)<\/button>/gi, 20).map((value) => textFromHtml(value));
  const ctaCandidates = [...new Set([
    ...buttons,
    ...links.map((link) => link.text),
  ].filter((value) => /trial|demo|book|buy|start|contact|sign|get|join|pricing|audit|subscribe/i.test(value || "")).slice(0, 20))];
  const scripts = matchAll(html, /<script[^>]+src=["']([^"']+)["']/gi, 80);
  const htmlLower = html.toLowerCase();
  const trackingHints = {
    gtm: /googletagmanager\.com\/gtm\.js|gtm-[a-z0-9]+/i.test(html),
    ga4: /gtag\(|google-analytics\.com|googletagmanager\.com\/gtag/i.test(html),
    metaPixel: /fbq\(|connect\.facebook\.net/i.test(html),
    linkedinInsight: /linkedin\.com\/insight/i.test(html),
    formsDetected: forms > 0,
  };
  const pricingSignals = /pricing|price|€|\$|pln|eur|month|monthly|trial/i.test(text);
  const conversionSignals = /trial|demo|book|contact|signup|sign up|start|get started|audit/i.test(text);

  return {
    url: finalUrl,
    title,
    description,
    headings: { h1, h2 },
    ctas: ctaCandidates,
    forms,
    links: links.slice(0, 20),
    scripts: scripts.slice(0, 20),
    trackingHints,
    pricingSignals,
    conversionSignals,
    textSample: text.slice(0, 8000),
    renderedSourceText: "",
    wordCount: text ? text.split(/\s+/).length : 0,
  };
}

function maskPotentialSecrets(text) {
  return text
    .replace(/eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}/g, "[MASKED_JWT]")
    .replace(/[A-Za-z0-9_-]{80,}/g, "[MASKED_LONG_TOKEN]");
}

function normalizeExtractedLine(value) {
  return String(value || "")
    .replace(/\\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^["'`]|["'`]$/g, "")
    .trim();
}

function looksLikeHumanCopy(value) {
  const text = normalizeExtractedLine(value);
  if (text.length < 4 || text.length > 220) return false;
  if (!/[a-zA-Z]{3}/.test(text)) return false;
  if (/^(import|export|const|let|var|return|function|class|from)\b/i.test(text)) return false;
  if (/[{}()[\];=<>]/.test(text)) return false;
  if (/(node_modules|sourceMappingURL|className|useState|useEffect|lucide|\.tsx|\.jsx|\.css|\/src\/|\/@vite|https?:\/\/)/i.test(text)) return false;
  if (/(\.\.?\/|gtm\.?start|preamble|touchstart|fontWeight|fontFamily|wordSpacing|lineHeight|maxWidth|textAlign|object-cover|items-center|justify-|rounded-|mx-auto|w-full|h-full|href:|name:|role:|color:)/i.test(text)) return false;
  if (/\bs it for\b/i.test(text)) return false;
  if (text.includes("/") && !/privacy policy|terms/i.test(text)) return false;
  const hasActionWord = /audit|demo|trial|book|start|get|pricing|contact|subscribe|sign/i.test(text);
  const hasNaturalSpacing = text.split(/\s+/).length >= 2;
  return hasNaturalSpacing || hasActionWord;
}

function humanTextFromSource(source) {
  const masked = maskPotentialSecrets(source || "");
  const lines = [];

  for (const match of masked.matchAll(/>\s*([^<>{}][^<>{]{3,220}?)\s*</g)) {
    lines.push(match[1]);
  }

  for (const match of masked.matchAll(/["'`]([^"'`]{4,220})["'`]/g)) {
    lines.push(match[1]);
  }

  return [...new Set(lines.map(normalizeExtractedLine).filter(looksLikeHumanCopy))]
    .slice(0, 220)
    .join("\n");
}

function sourceMapTextFromJs(js) {
  const match = js.match(/sourceMappingURL=data:application\/json;base64,([A-Za-z0-9+/=]+)/);
  if (!match) return "";
  try {
    const decoded = JSON.parse(Buffer.from(match[1], "base64").toString("utf8"));
    return (decoded.sourcesContent || []).join("\n");
  } catch {
    return "";
  }
}

function readableStringsFromJs(js) {
  const strings = [...js.matchAll(/["'`]([^"'`]{8,220})["'`]/g)]
    .map((match) => match[1])
    .map(normalizeExtractedLine)
    .filter(looksLikeHumanCopy)
    .slice(0, 140);
  return strings.join("\n");
}

function jsxChildrenStringsFromJs(js) {
  const strings = [...js.matchAll(/children:\s*["'`]([^"'`]{4,160})["'`]/g)]
    .map((match) => match[1])
    .map(normalizeExtractedLine)
    .filter(looksLikeHumanCopy)
    .slice(0, 120);
  return strings.join("\n");
}

function ctaCandidatesFromText(text) {
  const actionWord = /\b(audit|demo|trial|book|start|get|pricing|contact|subscribe|sign up|get started|free audit)\b/i;
  return [...new Set(
    String(text || "")
      .split(/\n|\.|•|\|/)
      .map(normalizeExtractedLine)
      .filter((line) => line.length >= 4 && line.length <= 90)
      .filter(looksLikeHumanCopy)
      .filter((line) => actionWord.test(line))
  )].slice(0, 12);
}

async function enrichSignalsFromScripts(baseUrl, html, signals) {
  const origin = new URL(baseUrl).origin;
  const deadline = Date.now() + WEBSITE_SCRIPT_ENRICHMENT_TIMEOUT_MS;
  const queue = matchAll(html, /<script[^>]+src=["']([^"']+)["']/gi, 10)
    .filter((src) => (src.startsWith("/") || src.startsWith(origin)))
    .filter((src) => !src.includes("/@vite/") && !src.includes("/node_modules/"));
  const seen = new Set();
  const extracted = [];

  while (queue.length && seen.size < 10 && Date.now() < deadline) {
    const src = queue.shift();
    const absolute = new URL(src, origin).toString();
    if (seen.has(absolute)) continue;
    seen.add(absolute);
    const remainingMs = deadline - Date.now();
    if (remainingMs < 500) break;

    try {
      const response = await fetch(absolute, { signal: AbortSignal.timeout(Math.min(WEBSITE_SCRIPT_FETCH_TIMEOUT_MS, remainingMs)) });
      if (!response.ok) continue;
      const js = await withTimeout(response.text(), Math.min(WEBSITE_SCRIPT_FETCH_TIMEOUT_MS, remainingMs), "Script body read timed out.");
      const sourceMapText = sourceMapTextFromJs(js);
      const humanSourceText = sourceMapText ? humanTextFromSource(sourceMapText) : "";
      const text = [humanSourceText, readableStringsFromJs(js), jsxChildrenStringsFromJs(js)].filter(Boolean).join("\n");
      if (text) extracted.push(maskPotentialSecrets(text));

      for (const importMatch of `${js}\n${sourceMapText}`.matchAll(/(?:from\s+|import\s*\()\s*["']([^"']+)["']/g)) {
        const specifier = importMatch[1];
        if (specifier.includes("/@vite/") || specifier.includes("/node_modules/")) continue;
        const resolvedPath = specifier.startsWith("/")
          ? specifier
          : new URL(specifier, absolute).pathname;
        const candidates = [resolvedPath];
        if (!path.extname(resolvedPath)) {
          candidates.push(`${resolvedPath}.tsx`, `${resolvedPath}.jsx`, `${resolvedPath}.ts`, `${resolvedPath}.js`);
        }
        candidates
          .filter((candidate) => candidate.startsWith("/src/"))
          .forEach((candidate) => queue.push(candidate));
      }
    } catch {
      // Best-effort only. Public HTML extraction is still useful.
    }
  }

  const renderedSourceText = extracted.join("\n").replace(/\s+/g, " ").trim().slice(0, 10000);
  if (!renderedSourceText) return signals;

  const combined = `${signals.textSample}\n${renderedSourceText}`;
  return {
    ...signals,
    renderedSourceText,
    textSample: combined.slice(0, 10000),
    wordCount: combined.split(/\s+/).filter(Boolean).length,
    pricingSignals: signals.pricingSignals || /pricing|price|€|\$|pln|eur|month|monthly|trial|free audit/i.test(renderedSourceText),
    conversionSignals: signals.conversionSignals || /trial|demo|book|contact|signup|sign up|start|get started|audit|free audit/i.test(renderedSourceText),
    ctas: [...new Set([
      ...signals.ctas,
      ...[...renderedSourceText.matchAll(/\b(Get Your Free Audit|Start Trial|Book Demo|Get Started|Connect Google|Connect Meta|Free Audit)\b/gi)].map((match) => match[1]),
      ...ctaCandidatesFromText(renderedSourceText),
    ])].slice(0, 20),
    trackingHints: {
      ...signals.trackingHints,
      gtm: signals.trackingHints.gtm || /GTM-[A-Z0-9]+|VITE_GTM_ID/i.test(renderedSourceText),
    },
  };
}

async function fetchWebsite(url) {
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
    headers: {
      "User-Agent": "LumyOperatorMVP/0.1 (+https://adlume.co)",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });
  const contentType = response.headers.get("content-type") || "";
  const html = await response.text();
  if (!response.ok) throw new Error(`Website returned HTTP ${response.status}.`);
  if (!contentType.includes("text/html") && !html.includes("<html")) {
    throw new Error(`URL did not return HTML. Content-Type: ${contentType || "unknown"}.`);
  }
  const signals = extractSignals(html, response.url);
  const enrichedSignals = await enrichSignalsFromScripts(response.url, html, signals);
  return {
    status: response.status,
    contentType,
    finalUrl: response.url,
    html,
    signals: enrichedSignals,
  };
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function writeFallbackScreenshot(url, auditId, reason) {
  const fileName = `${auditId}.svg`;
  const absolutePath = path.join(SCREENSHOT_DIR, fileName);
  const publicPath = `/demo/state/screenshots/${fileName}`;
  const safeReason = screenshotFallbackReason(reason);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900">
  <rect width="1440" height="900" fill="#151516"/>
  <rect x="52" y="52" width="1336" height="796" rx="34" fill="#1d1d1f" stroke="rgba(255,255,255,0.22)"/>
  <circle cx="98" cy="96" r="10" fill="#86ff1d"/>
  <circle cx="132" cy="96" r="10" fill="#e8ff0d"/>
  <circle cx="166" cy="96" r="10" fill="#b8ddff"/>
  <text x="84" y="190" fill="#86ff1d" font-family="Inter, Arial" font-size="28" font-weight="800">Screenshot fallback</text>
  <text x="84" y="258" fill="#ffffff" font-family="Inter, Arial" font-size="58" font-weight="800">${escapeXml(url).slice(0, 58)}</text>
  <text x="84" y="330" fill="#b8b8b8" font-family="Inter, Arial" font-size="30">${escapeXml(safeReason)}</text>
  <text x="84" y="382" fill="#b8b8b8" font-family="Inter, Arial" font-size="24">The audit still used public page data and extracted signals.</text>
  <rect x="84" y="470" width="420" height="92" rx="20" fill="rgba(134,255,29,0.12)" stroke="rgba(134,255,29,0.38)"/>
  <text x="114" y="527" fill="#ffffff" font-family="Inter, Arial" font-size="26" font-weight="700">HTML + source scan still ran</text>
  <rect x="530" y="470" width="420" height="92" rx="20" fill="rgba(232,255,13,0.11)" stroke="rgba(232,255,13,0.34)"/>
  <text x="560" y="527" fill="#ffffff" font-family="Inter, Arial" font-size="26" font-weight="700">Audit generated from extracted signals</text>
</svg>`;
  await writeFile(absolutePath, svg);
  return { status: "fallback", path: publicPath, error: safeReason };
}

function screenshotFallbackReason(reason) {
  const message = String(reason || "").toLowerCase();
  if (message.includes("timeout")) return "Browser render timed out in this runtime.";
  if (message.includes("permission denied") || message.includes("browser has been closed") || message.includes("target page")) {
    return "Browser render was blocked in this runtime.";
  }
  return "Browser render was unavailable in this runtime.";
}

async function captureScreenshot(url, auditId) {
  const fileName = `${auditId}.png`;
  const absolutePath = path.join(SCREENSHOT_DIR, fileName);
  const publicPath = `/demo/state/screenshots/${fileName}`;
  await mkdir(SCREENSHOT_DIR, { recursive: true });
  if (!ENABLE_BROWSER_SCREENSHOT) {
    return writeFallbackScreenshot(url, auditId, "Browser capture disabled for fast MVP runtime.");
  }

  let browser;
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch({ headless: true, timeout: Math.min(SCREENSHOT_TIMEOUT_MS, 8000) });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: Math.min(SCREENSHOT_TIMEOUT_MS, 8000) });
    await page.screenshot({ path: absolutePath, fullPage: false });
    const visibleText = await page.locator("body").innerText({ timeout: 1000 }).catch(() => "");
    return { status: "captured", path: publicPath, visibleText: visibleText.slice(0, 5000) };
  } catch (error) {
    const shortError = String(error.message || error).split("\n")[0].slice(0, 220);
    return writeFallbackScreenshot(url, auditId, shortError);
  } finally {
    if (browser) await browser.close();
  }
}

function auditPdfScoreBand(score) {
  if (score >= 85) return "Autonomy-ready";
  if (score >= 65) return "Operator-ready";
  if (score >= 45) return "Needs validation";
  if (score >= 25) return "Setup first";
  return "Not ready";
}

function htmlText(value, fallback = "") {
  return escapeXml(compactAuditText(value, fallback));
}

function statusClass(value) {
  return ["pass", "review", "fail"].includes(value) ? value : "review";
}

export function auditPdfFileName(audit = {}) {
  return `lumy-audit-${slugify(audit.url || audit.audit_id || "audit")}.pdf`;
}

function listItemsHtml(items = [], empty = "No items captured.", limit = 8) {
  const rows = compactList(items, limit).map((item) => `<li>${htmlText(item)}</li>`);
  return rows.length ? `<ul>${rows.join("")}</ul>` : `<p class="muted">${htmlText(empty)}</p>`;
}

function auditPdfTaskHtml(task = {}, index = 0) {
  const actions = listItemsHtml(task.actions || [], "No action checklist captured.", 5);
  return `<article class="task">
    <div class="task-index">${String(index + 1).padStart(2, "0")}</div>
    <div>
      <h3>${htmlText(task.title || `Fix ${index + 1}`)}</h3>
      <p>${htmlText(task.outcome || task.why || "Review this audit issue before making campaign changes.")}</p>
      ${actions}
    </div>
  </article>`;
}

function auditPdfSectionHtml(section = {}) {
  const groups = section.groups || [];
  const checkRows = groups.flatMap((group) => group.checks || []).slice(0, 9).map((check) => {
    const status = statusClass(check.status);
    const manual = check.manual_review_required ? `<span class="manual">Needs manual review</span>` : "";
    return `<tr>
      <td><span class="dot ${status}"></span>${htmlText(check.title || check.id || "Check")}</td>
      <td>${htmlText(check.detail || check.next || "")}</td>
      <td>${manual}</td>
    </tr>`;
  });
  return `<section class="source-card">
    <div class="source-head">
      <div>
        <span class="eyebrow">${htmlText(section.label || section.key || "Source")}</span>
        <h2>${Number.isFinite(section.score) ? section.score : "--"}/100</h2>
      </div>
      <p>${Number(section.passed || 0)} of ${Number(section.total || 0)} checks passed</p>
    </div>
    <table>
      <tbody>${checkRows.length ? checkRows.join("") : `<tr><td colspan="3">No detailed checks captured.</td></tr>`}</tbody>
    </table>
  </section>`;
}

function auditPdfTextLines(audit = {}, rendererError = null) {
  const output = audit.audit || {};
  const scorecard = output.audit_scorecard || {};
  const lines = [
    "AdLume / Lumy audit",
    `URL: ${audit.url || "unknown"}`,
    `Audit ID: ${audit.audit_id || "latest"}`,
    `Score: ${Number.isFinite(scorecard.score) ? `${scorecard.score}/100 - ${auditPdfScoreBand(scorecard.score)}` : "not available"}`,
    rendererError ? "PDF note: styled renderer unavailable, generated text fallback." : "",
    "",
    "Primary blocker:",
    output.primary_blocker || "No primary blocker captured.",
    "",
    "Decision needed:",
    output.decision_needed || "Review the audit before approving fixes.",
    "",
    "What works:",
    ...compactList(output.what_works || [], 6).map((item) => `- ${item}`),
    "",
    "Needs attention:",
    ...compactList(output.what_does_not_work || [], 6).map((item) => `- ${item}`),
    "",
    "Missing proof:",
    ...compactList(output.missing_data || [], 8).map((item) => `- ${item}`),
    "",
    "Fix queue:",
    ...(output.tasks || []).slice(0, 8).flatMap((task, index) => [
      `${index + 1}. ${task.title || "Fix"}`,
      `   ${task.outcome || task.why || "Review before making campaign changes."}`,
    ]),
    "",
    "Source coverage:",
    ...(output.source_coverage || []).slice(0, 8).map((source) => {
      const limitations = compactList(source.limitations || [], 3).join("; ");
      return `- ${source.source || "Source"}: ${source.status || "unknown"}${limitations ? ` (${limitations})` : ""}`;
    }),
    "",
    "Safety note: no Google Ads, Meta Ads, GTM, Slack, or email write action is triggered by this PDF export.",
  ];
  return lines.map((line) => String(line || "").replace(/\s+/g, " ").trim()).filter((line, index) => line || lines[index - 1]);
}

function pdfEscapeText(value) {
  return String(value || "")
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfTextLine(line, maxLength = 92) {
  const words = String(line || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let current = "";
  for (const word of words) {
    if (word.length > maxLength) {
      if (current) lines.push(current);
      for (let index = 0; index < word.length; index += maxLength) lines.push(word.slice(index, index + maxLength));
      current = "";
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxLength) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildSimplePdfBuffer(lines = []) {
  const wrapped = lines.flatMap((line) => wrapPdfTextLine(line));
  const pageLines = [];
  for (let index = 0; index < wrapped.length; index += 48) pageLines.push(wrapped.slice(index, index + 48));
  const pages = pageLines.length ? pageLines : [["AdLume / Lumy audit", "No audit content captured."]];
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const pageRefs = [];
  pages.forEach((chunk, index) => {
    const pageObjectNumber = 4 + (index * 2);
    const contentObjectNumber = pageObjectNumber + 1;
    pageRefs.push(`${pageObjectNumber} 0 R`);
    const text = [
      "BT",
      "/F1 10 Tf",
      "50 790 Td",
      "14 TL",
      ...chunk.map((line) => `(${pdfEscapeText(line)}) Tj T*`),
      "ET",
    ].join("\n");
    objects[pageObjectNumber - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`;
    objects[contentObjectNumber - 1] = `<< /Length ${Buffer.byteLength(text, "utf8")} >>\nstream\n${text}\nendstream`;
  });
  objects[1] = `<< /Type /Pages /Kids [${pageRefs.join(" ")}] /Count ${pageRefs.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function renderFallbackAuditPdf(audit = {}, error = null) {
  return buildSimplePdfBuffer(auditPdfTextLines(audit, error));
}

export function buildAuditPdfHtml(audit = {}) {
  const output = audit.audit || {};
  const scorecard = output.audit_scorecard || {};
  const score = Number.isFinite(scorecard.score) ? scorecard.score : null;
  const sections = scorecard.sections || [];
  const sourceCoverage = output.source_coverage || [];
  const generatedAt = new Date().toISOString().slice(0, 19).replace("T", " ");
  const tasks = output.tasks?.length ? output.tasks : [];
  const coverageRows = sourceCoverage.slice(0, 8).map((item) => `<tr>
    <td>${htmlText(item.source || "Source")}</td>
    <td>${htmlText(item.status || "unknown")}</td>
    <td>${htmlText((item.limitations || []).join("; ") || "No limitation captured.")}</td>
  </tr>`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Lumy audit - ${htmlText(audit.url || audit.audit_id || "audit")}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #ffffff; color: #141416; font-family: Inter, Arial, sans-serif; font-size: 12px; line-height: 1.45; }
    h1, h2, h3, p { margin: 0; }
    h1 { font-size: 34px; line-height: 1.02; letter-spacing: 0; }
    h2 { font-size: 24px; }
    h3 { font-size: 15px; margin-bottom: 5px; }
    ul { margin: 8px 0 0; padding-left: 17px; }
    li { margin: 3px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { border-top: 1px solid #e6e6e6; padding: 8px 6px; vertical-align: top; }
    .hero { border: 2px solid #141416; border-radius: 14px; padding: 24px; margin-bottom: 18px; }
    .brand { color: #61d900; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; font-size: 10px; margin-bottom: 12px; }
    .meta { color: #6d6d73; margin-top: 10px; }
    .hero-grid { display: grid; grid-template-columns: 1fr 130px; gap: 18px; align-items: end; }
    .score { background: #141416; color: #fff; border-radius: 12px; padding: 16px; text-align: center; }
    .score strong { display: block; font-size: 38px; line-height: 1; color: #86ff1d; }
    .score span { display: block; margin-top: 7px; font-size: 11px; color: #d6d6d6; }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
    .panel, .source-card, .task { border: 1px solid #d8d8d8; border-radius: 12px; padding: 14px; break-inside: avoid; }
    .panel h2 { font-size: 15px; margin-bottom: 8px; }
    .source-grid { display: grid; gap: 12px; margin-bottom: 18px; }
    .source-head { display: flex; justify-content: space-between; gap: 14px; margin-bottom: 10px; }
    .source-head p { color: #6d6d73; align-self: end; }
    .eyebrow { display: block; color: #61d900; font-weight: 800; text-transform: uppercase; font-size: 9px; letter-spacing: .08em; margin-bottom: 3px; }
    .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px; }
    .dot.pass { background: #4fb400; }
    .dot.review { background: #d6aa00; }
    .dot.fail { background: #d53030; }
    .manual { color: #7d5600; font-size: 10px; font-weight: 700; }
    .task { display: grid; grid-template-columns: 42px 1fr; gap: 10px; margin-bottom: 10px; }
    .task-index { width: 32px; height: 32px; border-radius: 50%; background: #86ff1d; display: grid; place-items: center; font-weight: 800; }
    .muted { color: #6d6d73; }
    .guardrail { margin-top: 18px; background: #f4f6ef; border: 1px solid #c8e6a5; border-radius: 12px; padding: 14px; }
  </style>
</head>
<body>
  <section class="hero">
    <div class="hero-grid">
      <div>
        <p class="brand">AdLume / Lumy audit</p>
        <h1>${htmlText(audit.url || "Audit")}</h1>
        <p class="meta">Audit ID: ${htmlText(audit.audit_id || "latest")} · Generated: ${htmlText(generatedAt)} UTC</p>
      </div>
      <div class="score">
        <strong>${score ?? "--"}</strong>
        <span>${htmlText(score === null ? "Score unavailable" : auditPdfScoreBand(score))}</span>
      </div>
    </div>
  </section>

  <section class="summary-grid">
    <article class="panel">
      <h2>Primary blocker</h2>
      <p>${htmlText(output.primary_blocker || "No primary blocker captured.")}</p>
    </article>
    <article class="panel">
      <h2>Decision needed</h2>
      <p>${htmlText(output.decision_needed || "Review the audit before approving fixes.")}</p>
    </article>
    <article class="panel">
      <h2>Confidence</h2>
      <p>${htmlText(output.confidence || "low")}</p>
    </article>
  </section>

  <section class="summary-grid">
    <article class="panel">
      <h2>What works</h2>
      ${listItemsHtml(output.what_works || [], "No positive evidence captured.", 5)}
    </article>
    <article class="panel">
      <h2>Needs attention</h2>
      ${listItemsHtml(output.what_does_not_work || [], "No issue list captured.", 5)}
    </article>
    <article class="panel">
      <h2>Missing proof</h2>
      ${listItemsHtml(output.missing_data || [], "No missing proof captured.", 5)}
    </article>
  </section>

  <section class="source-grid">
    ${sections.length ? sections.map(auditPdfSectionHtml).join("") : `<article class="panel"><h2>Source checks</h2><p>No scorecard sections captured.</p></article>`}
  </section>

  <section>
    <p class="brand">Fix queue</p>
    ${tasks.length ? tasks.slice(0, 8).map(auditPdfTaskHtml).join("") : `<article class="panel"><h2>No fix queue captured</h2><p>Run the audit and select fixes first.</p></article>`}
  </section>

  <section class="source-card">
    <div class="source-head">
      <div>
        <span class="eyebrow">Sources</span>
        <h2>Coverage</h2>
      </div>
    </div>
    <table>
      <tbody>${coverageRows.length ? coverageRows.join("") : `<tr><td colspan="3">No source coverage captured.</td></tr>`}</tbody>
    </table>
  </section>

  <section class="guardrail">
    <strong>Safety note:</strong>
    <span>No Google Ads, Meta Ads, GTM, Slack, or email write action is triggered by this PDF export. CPA/ROAS or scale decisions remain blocked when conversion mapping is unvalidated.</span>
  </section>
</body>
</html>`;
}

async function renderAuditPdf(audit = {}) {
  let browser;
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1240, height: 1754 } });
    await page.setContent(buildAuditPdfHtml(audit), { waitUntil: "load" });
    return await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "18mm", right: "18mm", bottom: "18mm", left: "18mm" },
    });
  } catch (error) {
    return renderFallbackAuditPdf(audit, error);
  } finally {
    if (browser) await browser.close();
  }
}

function clampAuditConfidence(value, fallback = "low") {
  const normalized = String(value || "").toLowerCase();
  return AUDIT_CONFIDENCE.has(normalized) ? normalized : fallback;
}

function clampAuditSeverity(value, fallback = "medium") {
  const normalized = String(value || "").toLowerCase();
  return AUDIT_SEVERITIES.has(normalized) ? normalized : fallback;
}

function clampAuditArea(value, fallback = "data_quality") {
  const normalized = String(value || "").toLowerCase();
  return AUDIT_FINDING_AREAS.has(normalized) ? normalized : fallback;
}

function compactAuditText(value, fallback = "") {
  return String(value || fallback).replace(/\s+/g, " ").trim().slice(0, 500);
}

function auditEvidence(source, detail, status = "observed") {
  return {
    source: compactAuditText(source, "Unknown"),
    status: compactAuditText(status, "observed"),
    detail: compactAuditText(detail, "No detail captured."),
  };
}

function auditSourceCoverage({ signals = {}, screenshot = {}, auditOptions = {}, providerEvidence = {} } = {}) {
  const selectedSources = new Set(auditOptions.selected_sources || []);
  const providerItems = providerEvidence.items || [];
  const providerByName = new Map(providerItems.map((item) => [String(item.provider || item.source || "").toLowerCase(), item]));
  const ga4Item = providerByName.get("ga4");
  const coverage = [
    {
      source: "Website",
      status: "available",
      used_for: ["offer", "CTA", "public tracking hints", "visible proof"],
      limitations: [
        screenshot.status === "captured" ? "" : "browser screenshot was not captured",
        "public HTML cannot prove server-side events or ad-platform conversion mapping",
      ].filter(Boolean),
    },
    {
      source: "Google Ads",
      status: providerByName.get("google ads")?.status || (selectedSources.has("Google Ads") ? "requested_not_connected" : "not_requested"),
      used_for: providerUsedFor(providerByName.get("google ads")),
      limitations: providerByName.has("google ads") ? (providerByName.get("google ads").missing_fields || []) : ["no Google Ads evidence loaded for this audit"],
    },
    {
      source: "Meta Ads",
      status: providerByName.get("meta ads")?.status || (selectedSources.has("Meta Ads") ? "requested_not_connected" : "not_requested"),
      used_for: providerUsedFor(providerByName.get("meta ads")),
      limitations: [
        ...(providerByName.get("meta ads")?.missing_fields || []),
        providerByName.get("meta ads")?.data_quality?.efficiency_claims === "blocked_until_mapping_validated"
          ? "CPA/ROAS conclusions are blocked until conversion mapping is validated"
          : "",
      ].filter(Boolean),
    },
    {
      source: "GTM",
      status: signals.trackingHints?.gtm ? "public_hint_visible" : (selectedSources.has("GTM") ? "requested_not_connected" : "not_visible"),
      used_for: signals.trackingHints?.gtm ? ["public tracking hint"] : [],
      limitations: ["public scan cannot prove container configuration, triggers, or destinations"],
    },
    {
      source: "GA4",
      status: ga4Item?.status || (signals.trackingHints?.ga4 ? "public_hint_visible" : (selectedSources.has("GA4") ? "requested_not_connected" : "not_visible")),
      used_for: ga4Item ? ["property proof", "key events", "channel context"] : (signals.trackingHints?.ga4 ? ["public measurement hint"] : []),
      limitations: ga4Item ? (ga4Item.missing_fields || []) : ["public scan cannot prove key events or attribution settings"],
    },
  ];

  return coverage.map((item) => ({
    source: item.source,
    status: compactAuditText(item.status || "unknown"),
    used_for: (item.used_for || []).map((value) => compactAuditText(value)).filter(Boolean).slice(0, 6),
    limitations: (item.limitations || []).map((value) => compactAuditText(value)).filter(Boolean).slice(0, 6),
  }));
}

function findingAreaFromText(text) {
  const source = String(text || "").toLowerCase();
  if (/gtm|ga4|pixel|tracking|tag|container/.test(source)) return "tracking";
  if (/conversion|event|purchase|lead|signup|mapping/.test(source)) return "conversion_mapping";
  if (/spend|budget|campaign|click|impression|traffic|cpa|roas/.test(source)) return "paid_performance";
  if (/cta|button|form/.test(source)) return "cta";
  if (/proof|case|testimonial|review|guarantee/.test(source)) return "proof";
  if (/offer|pricing|trial|plan/.test(source)) return "offer";
  return "data_quality";
}

function normalizeAuditFinding(finding = {}, index = 0, fallbackText = "") {
  const claim = compactAuditText(finding.claim || finding.finding || finding.title || fallbackText, "Review missing proof before making a budget decision.");
  const evidence = Array.isArray(finding.evidence) && finding.evidence.length
    ? finding.evidence.map((item) => auditEvidence(item.source, item.detail || item.text || item.claim, item.status)).slice(0, 4)
    : [auditEvidence("Audit", claim, "needs_review")];
  return {
    id: compactAuditText(finding.id || `F${index + 1}`),
    area: clampAuditArea(finding.area || finding.category, findingAreaFromText(claim)),
    severity: clampAuditSeverity(finding.severity, index === 0 ? "high" : "medium"),
    claim,
    evidence,
    confidence: clampAuditConfidence(finding.confidence, "low"),
    next: compactAuditText(finding.next || finding.recommendation || "Validate this against connected tracking or ad account evidence before changing budget."),
  };
}

function defaultAuditFindings(output = {}, input = {}) {
  const findings = [];
  const gaps = output.what_does_not_work || [];
  gaps.slice(0, 4).forEach((gap, index) => {
    findings.push(normalizeAuditFinding({
      id: `F${index + 1}`,
      claim: gap,
      evidence: [auditEvidence("Website", gap, "observed_or_missing")],
      confidence: input.screenshot?.status === "captured" ? "medium" : "low",
      next: "Verify whether this is a real business blocker or only not visible in the public scan.",
    }, index, gap));
  });

  for (const item of input.providerEvidence?.items || []) {
    if (item?.data_quality?.efficiency_claims === "blocked_until_mapping_validated") {
      findings.unshift(normalizeAuditFinding({
        id: "F_META_MAPPING",
        area: "conversion_mapping",
        severity: "high",
        claim: `${item.provider || "Provider"} reported conversion data needs business-event mapping before CPA/ROAS decisions.`,
        evidence: [auditEvidence(item.provider || "Provider", "efficiency_claims=blocked_until_mapping_validated", "guardrail")],
        confidence: "high",
        next: "Confirm the primary conversion event on the website and in the ad platform before scaling, pausing, or judging efficiency.",
      }, 0));
    }
  }

  if (!findings.length) {
    findings.push(normalizeAuditFinding({
      id: "F1",
      area: "data_quality",
      severity: "medium",
      claim: output.primary_blocker || "No critical blocker was detected, but connected tracking proof is still required before budget decisions.",
      evidence: [auditEvidence("Audit", "No critical blocker detected in first-pass scan.", "observed")],
      confidence: "medium",
      next: "Run the full proof check with ad account and tracking data before making optimization decisions.",
    }, 0));
  }
  return findings.slice(0, 5).map((finding, index) => ({ ...finding, id: finding.id || `F${index + 1}` }));
}

function auditCheckV1(status, title, detail = "", next = "", options = {}) {
  const normalizedStatus = ["pass", "review", "fail"].includes(status) ? status : "review";
  const manualReviewRequired = Boolean(options.manual_review_required || options.manualReviewRequired);
  const scoreWeight = Number(options.score_weight || options.base_points || 1) || 1;
  return {
    id: options.id || "",
    status: normalizedStatus,
    title: compactAuditText(title, "Check"),
    detail: compactAuditText(detail),
    next: compactAuditText(next),
    area: clampAuditArea(options.area, findingAreaFromText(`${title} ${detail} ${next}`)),
    severity: clampAuditSeverity(options.severity, normalizedStatus === "fail" ? "high" : normalizedStatus === "review" ? "medium" : "low"),
    evidence: compactAuditText(options.evidence || detail || next, "Audit evidence."),
    manual_review_required: manualReviewRequired,
    review_mode: manualReviewRequired ? "manual_review" : "source_checked",
    score_weight: scoreWeight,
    catalog_task_id: compactAuditText(options.catalog_task_id || ""),
    catalog_category: compactAuditText(options.catalog_category || ""),
    cadence: compactAuditText(options.cadence || ""),
    frequency: compactAuditText(options.frequency || ""),
  };
}

function auditCheckValue(check = {}) {
  if (check.status === "pass") return 1;
  if (check.status === "review") return 0.5;
  return 0;
}

function auditGroupStatus(checks = []) {
  if (checks.some((check) => check.status === "fail")) return "fail";
  if (checks.some((check) => check.status === "review")) return "review";
  return "pass";
}

function auditScoreFromChecks(checks = []) {
  if (!checks.length) return 0;
  const weighted = checks.reduce((acc, check) => {
    const weight = Number(check.score_weight || check.base_points || 1) || 1;
    return {
      score: acc.score + (auditCheckValue(check) * weight),
      weight: acc.weight + weight,
    };
  }, { score: 0, weight: 0 });
  if (!weighted.weight) return 0;
  return Math.max(0, Math.min(100, Math.round((weighted.score / weighted.weight) * 100)));
}

function hasMetricValue(value) {
  return value !== null && value !== undefined && value !== "" && value !== "n/a";
}

function publicText(signals = {}) {
  return [
    signals.title,
    signals.description,
    ...(signals.headings?.h1 || []),
    ...(signals.headings?.h2 || []),
    ...(signals.ctas || []),
    signals.textSample,
    signals.renderedSourceText,
  ].filter(Boolean).join(" ");
}

function publicTextHas(signals = {}, pattern) {
  return pattern.test(publicText(signals));
}

function providerEvidenceItem(providerEvidence = {}, provider) {
  return (providerEvidence.items || []).find((item) => item.provider === provider) || null;
}

function eventBreakdownSummary(breakdown = {}, objectives = []) {
  const keys = [
    ["purchases", "purchases"],
    ["leads", "leads"],
    ["registration", "signups"],
    ["add_to_cart", "add to cart"],
    ["initiate_checkout", "checkouts"],
  ];
  const parts = keys
    .map(([key, label]) => Number.isFinite(breakdown[key]) ? `${breakdown[key]} ${label}` : "")
    .filter(Boolean);
  const objective = objectives[0]?.objective || objectives[0] || "";
  return [objective ? `Objective: ${objective}.` : "", parts.join("; ")].filter(Boolean).join(" ");
}

function providerPlatformKey(provider) {
  return provider === "Google Ads" ? "google_ads" : provider === "Meta Ads" ? "meta_ads" : "";
}

function catalogTasksFor(platform, cadence) {
  return (loadAuditTaskCatalog().tasks || []).filter((task) => task.platform === platform && task.cadence === cadence);
}

function groupCatalogTasks(tasks = []) {
  const groups = new Map();
  tasks.forEach((task) => {
    const key = task.category || "Other";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  });
  return [...groups.entries()].map(([category, items]) => ({ category, items }));
}

function catalogArea(task = {}) {
  const text = `${task.category || ""} ${task.title || ""} ${task.description || ""}`.toLowerCase();
  if (/conversion|tracking|tag|pixel|capi|attribution|goal|purchase|lead/.test(text)) return "conversion_mapping";
  if (/budget|bid|bidding|campaign|keyword|search term|creative|asset|audience|placement|target/.test(text)) return "paid_performance";
  if (/billing|payment|access|admin|portfolio|account|vat|settings|auto-tagging|auto tagging/.test(text)) return "data_quality";
  if (/landing|cta|form|lead capture/.test(text)) return "cta";
  if (/proof|trust|review|testimonial/.test(text)) return "proof";
  return "context";
}

function catalogSeverity(task = {}) {
  const points = Number(task.base_points || 0);
  if (points >= 3) return "high";
  if (points >= 2) return "medium";
  return "low";
}

function catalogTaskDetail(task = {}, readable, recurringReady) {
  const base = task.description || task.importance || task.fail_condition || "Review this Adloom audit check.";
  if (task.cadence === "recurring" && !recurringReady) return "Runs after Lumy sees active campaign data.";
  if (!readable) return "Needs read-only account proof before Lumy can score it.";
  return base;
}

function catalogTaskNext(task = {}, readable) {
  if (!readable) return "Connect read-only account data.";
  return task.definition_of_done || task.steps || "Complete this audit check.";
}

function catalogAuditCheck(task = {}, { provider, readable, recurringReady }) {
  const cadence = task.cadence || "one_time";
  return auditCheckV1(
    readable && (cadence !== "recurring" || recurringReady) ? "review" : "review",
    task.title,
    catalogTaskDetail(task, readable, recurringReady),
    catalogTaskNext(task, readable),
    {
      id: task.id,
      area: catalogArea(task),
      severity: catalogSeverity(task),
      score_weight: task.base_points || 1,
      catalog_task_id: task.id,
      catalog_category: task.category,
      cadence,
      frequency: task.frequency,
      manual_review_required: Boolean(task.manual_review_required),
      evidence: `${provider} / ${task.category || "Audit rubric"}${task.frequency ? ` / ${task.frequency}` : ""}`,
    },
  );
}

function hasCampaignEvidence(item = {}) {
  const metrics = item?.metrics || {};
  const positive = (value) => Number.isFinite(Number(value)) && Number(value) > 0;
  return Boolean(
    item?.top_campaigns?.length
      || positive(metrics.spend)
      || positive(metrics.clicks)
      || positive(metrics.impressions),
  );
}

function buildCatalogAuditGroups(providerEvidence = {}, provider) {
  const platform = providerPlatformKey(provider);
  if (!platform) return [];
  const item = providerEvidenceItem(providerEvidence, provider);
  const readable = Boolean(item && ["available", "partial"].includes(item.status));
  const recurringReady = readable && hasCampaignEvidence(item);
  const oneTimeGroups = groupCatalogTasks(catalogTasksFor(platform, "one_time")).map(({ category, items }) => ({
    id: `${platform}_catalog_${category.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    title: category,
    checks: items.map((task) => catalogAuditCheck(task, { provider, readable, recurringReady })),
  }));
  const recurringGroups = recurringReady
    ? groupCatalogTasks(catalogTasksFor(platform, "recurring")).map(({ category, items }) => ({
      id: `${platform}_recurring_${category.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      title: `Recurring: ${category}`,
      checks: items.map((task) => catalogAuditCheck(task, { provider, readable, recurringReady })),
    }))
    : [];
  return [...oneTimeGroups, ...recurringGroups];
}

function buildWebsiteAuditGroups(signals = {}, screenshot = {}, finalUrl = "") {
  const hints = signals.trackingHints || {};
  const h1 = signals.headings?.h1 || [];
  const ctas = signals.ctas || [];
  const links = signals.links || [];
  const hasHttps = /^https:\/\//i.test(finalUrl || "");
  const hasTrust = publicTextHas(signals, /case study|testimonial|opini|review|client|customer|trusted|logo|wynik|result|proof/i);
  const hasPrivacy = links.some((link) => /privacy|cookie|terms|polityka|prywatno/i.test(`${link.href || ""} ${link.text || ""}`));
  const hasContact = publicTextHas(signals, /contact|kontakt|email|phone|telefon|address|adres|book|demo/i);
  return [
    {
      id: "website_first_impression",
      title: "First impression",
      checks: [
        auditCheckV1(signals.title ? "pass" : "fail", "Page title", signals.title || "Missing.", "Add a clear title.", { id: "website_title", area: "offer" }),
        auditCheckV1(h1.length ? "pass" : "fail", "H1 headline", h1[0] || "No H1 found.", "Add one clear benefit headline.", { id: "website_h1", area: "offer" }),
        auditCheckV1(ctas.length ? "pass" : "fail", "Primary CTA", ctas.slice(0, 2).join(", ") || "No CTA found.", "Make the next action obvious.", { id: "website_cta", area: "cta" }),
      ],
    },
    {
      id: "website_conversion_path",
      title: "Conversion path",
      checks: [
        auditCheckV1(signals.conversionSignals ? "pass" : "review", "Conversion language", signals.conversionSignals ? "Visible." : "Needs confirmation.", "Name the expected conversion.", { id: "website_conversion_language", area: "cta", manual_review_required: true }),
        auditCheckV1(signals.forms ? "pass" : "review", "Lead capture", signals.forms ? `${signals.forms} form(s).` : "No form in public HTML.", "Confirm CTA destination.", { id: "website_lead_capture", area: "cta", manual_review_required: true }),
        auditCheckV1(hints.gtm || hints.ga4 || hints.metaPixel ? "review" : "fail", "Tracking hint", hints.gtm || hints.ga4 || hints.metaPixel ? "Some tags visible." : "No website tracking hint.", "Verify the real event.", { id: "website_tracking_hint", area: "tracking", severity: hints.gtm || hints.ga4 || hints.metaPixel ? "medium" : "high", manual_review_required: true }),
      ],
    },
    {
      id: "website_seo_basics",
      title: "SEO basics",
      checks: [
        auditCheckV1(signals.description ? "pass" : "review", "Meta description", signals.description || "Not extracted.", "Add a clear SERP promise.", { id: "website_meta_description", area: "offer" }),
        auditCheckV1(h1.length === 1 ? "pass" : h1.length ? "review" : "fail", "H1 structure", h1.length ? `${h1.length} H1 found.` : "No H1.", "Keep one main H1.", { id: "website_h1_structure", area: "offer" }),
        auditCheckV1((signals.wordCount || 0) >= 250 ? "pass" : "review", "Content depth", `${signals.wordCount || 0} words.`, "Add proof and specifics if thin.", { id: "website_content_depth", area: "proof" }),
      ],
    },
    {
      id: "website_technical",
      title: "Speed and technical",
      checks: [
        auditCheckV1(hasHttps ? "pass" : "fail", "HTTPS", hasHttps ? "Secure URL." : "Non-HTTPS URL.", "Use HTTPS.", { id: "website_https", area: "data_quality" }),
        auditCheckV1(screenshot.status === "captured" ? "pass" : "review", "Visual capture", screenshot.status === "captured" ? "Captured." : "Screenshot missing.", "Re-run with browser capture.", { id: "website_visual_capture", area: "data_quality" }),
        auditCheckV1("review", "Core Web Vitals", "Not measured yet.", "Add PageSpeed/CrUX proof.", { id: "website_cwv", area: "data_quality", manual_review_required: true }),
      ],
    },
    {
      id: "website_trust",
      title: "Trust",
      checks: [
        auditCheckV1(hasTrust ? "pass" : "review", "Proof", hasTrust ? "Trust signal found." : "Proof not obvious.", "Add logos, results, or testimonials.", { id: "website_proof", area: "proof", manual_review_required: true }),
        auditCheckV1(hasContact ? "pass" : "review", "Contact path", hasContact ? "Contact/demo signal found." : "Contact path unclear.", "Show what happens after CTA.", { id: "website_contact", area: "cta", manual_review_required: true }),
        auditCheckV1(hasPrivacy ? "pass" : "review", "Privacy/cookies", hasPrivacy ? "Legal link found." : "Legal link not found in scan.", "Add visible privacy/cookies link.", { id: "website_privacy", area: "proof" }),
      ],
    },
  ];
}

function buildPaidAuditGroups(providerEvidence = {}, provider) {
  const item = providerEvidenceItem(providerEvidence, provider);
  const readable = Boolean(item && ["available", "partial"].includes(item.status));
  const metrics = item?.metrics || {};
  const dataQuality = item?.data_quality || {};
  const conversionBreakdown = dataQuality.conversion_breakdown || {};
  const hasEventBreakdown = Object.keys(conversionBreakdown).length > 0;
  const mappingBlocked = dataQuality.efficiency_claims === "blocked_until_mapping_validated";
  const topCampaign = item?.top_campaigns?.[0]?.label || "";
  const objective = (dataQuality.objective_summary || []).slice(0, 1).join(", ");
  const key = provider.toLowerCase().replace(/\s+/g, "_");
  const reportedResultStatus = !readable
    ? "review"
    : hasMetricValue(metrics.conversions) ? (mappingBlocked ? "review" : "pass") : "fail";
  const eventMappingStatus = !readable
    ? "review"
    : provider === "Meta Ads" ? (hasEventBreakdown ? "review" : "fail") : "review";
  const efficiencySafetyStatus = mappingBlocked ? "fail" : "review";
  const baseGroups = [
    {
      id: `${key}_account_proof`,
      title: "Account data",
      checks: [
        auditCheckV1(readable ? "pass" : "fail", "Read-only account", readable ? "Connected." : "No readable account.", "Open connector.", { id: `${key}_readable`, area: "data_quality" }),
        auditCheckV1(hasMetricValue(metrics.spend) ? "pass" : "fail", "Spend", hasMetricValue(metrics.spend) ? `${metrics.spend} ${metrics.currency || ""}`.trim() : "Missing.", "Pull spend.", { id: `${key}_spend`, area: "paid_performance" }),
        auditCheckV1(hasMetricValue(metrics.clicks) || hasMetricValue(metrics.impressions) ? "pass" : "fail", "Traffic", `${metrics.clicks ?? "n/a"} clicks · ${metrics.impressions ?? "n/a"} impressions`, "Pull clicks and impressions.", { id: `${key}_traffic`, area: "paid_performance" }),
      ],
    },
    {
      id: `${key}_conversion_proof`,
      title: "Conversion tracking",
      checks: [
        auditCheckV1(reportedResultStatus, "Reported result", readable ? (hasMetricValue(metrics.conversions) ? `${metrics.conversions} reported.` : "Missing.") : "No account data.", readable ? "Validate business event." : "Connect account data first.", { id: `${key}_reported_result`, area: "conversion_mapping", severity: mappingBlocked ? "high" : "medium", manual_review_required: true }),
        auditCheckV1(eventMappingStatus, provider === "Meta Ads" ? "Event breakdown" : "Conversion action", readable ? (provider === "Meta Ads" ? (hasEventBreakdown ? eventBreakdownSummary(conversionBreakdown, dataQuality.objective_summary || []) : "Missing.") : "Needs action mapping.") : "No account data.", readable ? "Map to the primary conversion." : "Connect account data first.", { id: `${key}_event_mapping`, area: "conversion_mapping", severity: "high", manual_review_required: true }),
        auditCheckV1(efficiencySafetyStatus, "CPA/ROAS safety", mappingBlocked ? "Mapping blocked." : readable ? "Needs final check." : "No account data.", readable ? "Do not scale before mapping." : "Connect account data before efficiency decisions.", { id: `${key}_efficiency_safety`, area: "conversion_mapping", severity: mappingBlocked ? "critical" : "high", manual_review_required: true }),
      ],
    },
    {
      id: `${key}_campaign_context`,
      title: "Campaign context",
      checks: [
        auditCheckV1(topCampaign ? "pass" : "review", "Top campaign", topCampaign || "No breakdown.", "Review highest-spend campaign.", { id: `${key}_top_campaign`, area: "paid_performance" }),
        auditCheckV1(provider === "Meta Ads" ? (objective ? "pass" : "review") : "review", provider === "Meta Ads" ? "Objective" : "Bidding context", objective || "Not extracted.", "Confirm optimization target.", { id: `${key}_objective`, area: "paid_performance", manual_review_required: true }),
        auditCheckV1(readable ? "review" : "fail", "Fix readiness", readable ? "Enough for supervised fixes." : "Needs OAuth.", "Prepare one repair task.", { id: `${key}_plan_readiness`, area: "context" }),
      ],
    },
  ];
  return [...baseGroups, ...buildCatalogAuditGroups(providerEvidence, provider)];
}

function buildAnalyticsAuditGroups(signals = {}, providerEvidence = {}) {
  const hints = signals.trackingHints || {};
  const ga4Item = providerEvidenceItem(providerEvidence, "GA4");
  const ga4Readable = Boolean(ga4Item && ["available", "partial"].includes(ga4Item.status));
  const keyEvents = ga4Item?.metrics?.key_events;
  return [
    {
      id: "analytics_tags",
      title: "Tags",
      checks: [
        auditCheckV1(hints.gtm ? "pass" : "fail", "Tag manager hint", hints.gtm ? "Visible/provided." : "Not visible.", "Verify the event path.", { id: "analytics_gtm", area: "tracking" }),
        auditCheckV1(hints.ga4 || ga4Readable ? "pass" : "fail", "Analytics tag hint", hints.ga4 || ga4Readable ? "Visible/provided." : "Not visible.", "Verify the analytics property.", { id: "analytics_ga4", area: "tracking" }),
        auditCheckV1(hints.metaPixel ? "pass" : "fail", "Meta Pixel", hints.metaPixel ? "Visible." : "Not visible.", "Verify pixel firing.", { id: "analytics_meta_pixel", area: "tracking" }),
      ],
    },
    {
      id: "analytics_measurement",
      title: "Measurement",
      checks: [
        auditCheckV1(ga4Readable ? "pass" : hints.ga4 ? "review" : "fail", "Analytics property", ga4Item?.property_id || (hints.ga4 ? "Public hint only." : "Missing."), "Verify conversion tracking before decisions.", { id: "analytics_ga4_property", area: "tracking", manual_review_required: !ga4Readable }),
        auditCheckV1(hasMetricValue(keyEvents) ? "pass" : "review", "Key events", hasMetricValue(keyEvents) ? `${keyEvents} key events.` : "Not proven.", "Map key event.", { id: "analytics_key_events", area: "conversion_mapping", manual_review_required: true }),
        auditCheckV1(signals.forms || signals.conversionSignals ? "review" : "fail", "Form/CTA tracking", signals.forms ? "Form exists." : signals.conversionSignals ? "CTA language exists." : "No surface.", "Confirm submit/click event.", { id: "analytics_cta_tracking", area: "conversion_mapping", manual_review_required: true }),
      ],
    },
    {
      id: "analytics_decision_safety",
      title: "Decision safety",
      checks: [
        auditCheckV1(hints.gtm && hints.ga4 ? "review" : "fail", "Source of truth", hints.gtm && hints.ga4 ? "Likely present." : "Not enough proof.", "Pick primary conversion source.", { id: "analytics_source_of_truth", area: "conversion_mapping", severity: "high", manual_review_required: true }),
        auditCheckV1("review", "Attribution match", "Not compared yet.", "Compare website tracking vs ad platforms.", { id: "analytics_attribution_match", area: "conversion_mapping", manual_review_required: true }),
        auditCheckV1("review", "Autonomy gate", "Writes stay blocked.", "Require approval for account changes.", { id: "analytics_autonomy_gate", area: "context" }),
      ],
    },
  ];
}

function buildAuditSection(key, label, weight, groups = []) {
  const normalizedGroups = groups.map((group) => {
    const checks = (group.checks || []).map((check, index) => ({ ...check, id: check.id || `${group.id}_${index + 1}` }));
    return {
      id: group.id,
      title: group.title,
      status: auditGroupStatus(checks),
      score: auditScoreFromChecks(checks),
      checks,
    };
  });
  const checks = normalizedGroups.flatMap((group) => group.checks);
  const passed = checks.filter((check) => check.status === "pass").length;
  const score = auditScoreFromChecks(checks);
  return {
    key,
    label,
    weight,
    score,
    status: score >= 75 ? "pass" : score >= 45 ? "review" : "fail",
    passed,
    total: checks.length,
    groups: normalizedGroups,
  };
}

function buildAuditScorecard(input = {}, output = {}) {
  const signals = input.signals || {};
  const screenshot = input.screenshot || {};
  const providerEvidence = input.providerEvidence || {};
  const finalUrl = input.finalUrl || input.url || "";
  const sections = [
    buildAuditSection("website", "Website", 0.35, buildWebsiteAuditGroups(signals, screenshot, finalUrl)),
    buildAuditSection("meta", "Meta Ads", 0.2, buildPaidAuditGroups(providerEvidence, "Meta Ads")),
    buildAuditSection("google", "Google Ads", 0.2, buildPaidAuditGroups(providerEvidence, "Google Ads")),
    buildAuditSection("analytics", "Website tracking", 0.25, buildAnalyticsAuditGroups(signals, providerEvidence)),
  ];
  const weighted = sections.reduce((sum, section) => sum + (section.score * section.weight), 0);
  const findingPenalty = Math.min((output.findings || []).filter((finding) => ["critical", "high"].includes(finding.severity)).length * 4, 12);
  const allChecks = sections.flatMap((section) => section.groups.flatMap((group) => group.checks));
  return {
    version: AUDIT_SCORECARD_VERSION,
    score: Math.max(1, Math.min(100, Math.round(weighted - findingPenalty))),
    sections,
    totals: {
      checks: allChecks.length,
      pass: allChecks.filter((check) => check.status === "pass").length,
      review: allChecks.filter((check) => check.status === "review").length,
      fail: allChecks.filter((check) => check.status === "fail").length,
    },
  };
}

function taskTypeForCheck(check = {}) {
  if (check.id?.endsWith("_readable")) return "connector_required";
  if (["tracking", "conversion_mapping"].includes(check.area)) return "prepare_tracking_checklist";
  if (["paid_performance", "data_quality"].includes(check.area)) return "draft_campaign_change";
  return "requires_manual_action";
}

function recurringCatalogChecksFromAudit(audit = {}) {
  const sections = audit.audit?.audit_scorecard?.sections || [];
  return sections
    .flatMap((section) => (section.groups || []).flatMap((group) => (group.checks || []).map((check) => ({
      source: section.label,
      group: group.title,
      ...check,
    }))))
    .filter((check) => check.cadence === "recurring")
    .sort((a, b) => (Number(b.score_weight || 1) - Number(a.score_weight || 1)) || String(a.title).localeCompare(String(b.title)));
}

function recurringWatchTask(audit = {}) {
  const recurringChecks = recurringCatalogChecksFromAudit(audit);
  const recurringActions = recurringChecks.slice(0, 4).map((check) => {
    const frequency = check.frequency ? `${check.frequency}: ` : "";
    return `${frequency}${check.source} - ${check.title}`;
  });
  return {
    id: "AUTO_RECURRING_WATCH",
    title: recurringChecks.length ? "Recurring ad account hygiene" : "Weekly check by Lumy",
    type: "recurring_watch",
    status: "proposed",
    risk: "medium",
    why: recurringChecks.length
      ? "Lumy detected readable campaign evidence and queued the recurring Adloom hygiene checks for the connected ad accounts."
      : "After the one-time fixes, Lumy should keep checking whether tracking, account proof, or open tasks need attention.",
    outcome: recurringChecks.length
      ? `${recurringChecks.length} recurring hygiene checks are ready to run or escalate without changing ad accounts.`
      : "A weekly check is ready to report through Slack and keep details in the log without changing ad accounts.",
    actions: recurringActions.length ? recurringActions : [
      "Check the account weekly after the first repair pass.",
      "Send Slack status when Slack is connected.",
      "Escalate only blockers that need human confirmation or separate account-write approval.",
    ],
    done: "The weekly check is registered and can report the next blocker.",
    source: "Lumy",
    section: "Operator loop",
    check_id: "recurring_watch",
    finding_area: "data_quality",
    cadence: "recurring",
    schedule: "weekly",
    url: audit.url || "",
    manual_review_required: recurringChecks.some((check) => check.manual_review_required),
    catalog_checks: recurringChecks.slice(0, 12).map((check) => ({
      id: check.id,
      source: check.source,
      title: check.title,
      frequency: check.frequency || "",
      manual_review_required: Boolean(check.manual_review_required),
    })),
  };
}

function fixIssueId(source = "", section = "", check = {}) {
  return [source, section, check.id || check.title || ""]
    .map((part) => String(part || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""))
    .filter(Boolean)
    .join("__");
}

function shouldExposeFixIssue(section = {}, group = {}, check = {}) {
  if (!check || check.status === "pass") return false;
  if (isAdSourceLabel(section.label) && !sourceReadableFromSection(section)) return false;
  return true;
}

function auditFixIssuesFromScorecard(audit = {}) {
  return (audit.audit?.audit_scorecard?.sections || [])
    .flatMap((section) => (section.groups || []).flatMap((group) => (group.checks || [])
      .filter((check) => shouldExposeFixIssue(section, group, check))
      .map((check) => ({
        id: fixIssueId(section.label, group.title, check),
        source: section.label,
        group,
        check,
      }))));
}

function taskFromFixIssue(issue = {}, index = 0) {
  const check = issue.check || {};
  const group = issue.group || {};
  const source = issue.source || "";
  const type = taskTypeForChecks([check]);
  return {
    id: `FIX_${String(index + 1).padStart(3, "0")}`,
    title: taskTitleForCheck(source, group, check),
    type,
    status: "proposed",
    risk: check.severity === "critical" ? "high" : check.severity || "medium",
    why: `${source} / ${plainGroupTitle(group)}: ${check.detail || "Needs attention."}`,
    outcome: groupRepairOutcome(source, group, [check]),
    actions: [actionForCheck(source, check)],
    done: `${source} / ${plainGroupTitle(group)} / ${check.title || "check"} is fixed, confirmed, or explicitly blocked.`,
    source,
    section: plainGroupTitle(group),
    check_id: check.id || "",
    check_ids: check.id ? [check.id] : [],
    check_count: 1,
    finding_area: check.area || "data_quality",
    cadence: "one_time",
    manual_review_required: Boolean(check.manual_review_required),
    review_mode: check.manual_review_required ? "manual_review" : "source_checked",
    selected_fix_id: issue.id,
  };
}

function approvalTasksForAudit(audit = {}, selectedFixIds = []) {
  const selected = new Set((selectedFixIds || []).map((id) => String(id || "").trim()).filter(Boolean));
  if (selected.size) {
    const selectedTasks = auditFixIssuesFromScorecard(audit)
      .filter((issue) => selected.has(issue.id))
      .map((issue, index) => taskFromFixIssue(issue, index));
    if (selectedTasks.length) return [...selectedTasks, recurringWatchTask(audit)];
  }
  const baseTasks = Array.isArray(audit.audit?.tasks) ? audit.audit.tasks : [];
  if (baseTasks.some((task) => task.type === "recurring_watch")) return baseTasks;
  return [...baseTasks, recurringWatchTask(audit)];
}

function taskTitleForCheck(source, group, check = {}) {
  if (check.id?.endsWith("_readable")) return `Connect ${source}`;
  if (check.title === "Spend") return `Check ${source} spend`;
  if (check.title === "Traffic") return `Check ${source} traffic`;
  if (check.id === "analytics_source_of_truth") return "Confirm tracking source of truth";
  if (check.id === "analytics_attribution_match") return "Compare analytics vs ad platforms";
  if (check.id?.endsWith("_event_mapping")) return `Map ${source} conversion event`;
  if (check.id?.endsWith("_reported_result")) return `Validate ${source} reported result`;
  if (check.id?.endsWith("_efficiency_safety")) return `Confirm ${source} decision safety`;
  if (check.area === "conversion_mapping") return `Confirm ${source} conversion tracking`;
  if (check.area === "tracking") return `Verify ${check.title}`;
  if (check.area === "paid_performance") return `Review ${source} ${check.title.toLowerCase()}`;
  if (check.area === "cta") return `Fix ${check.title.toLowerCase()}`;
  if (check.area === "proof") return /proof/i.test(check.title || "") ? "Add trust signals" : `Strengthen ${check.title.toLowerCase()}`;
  return `${source}: ${check.title}`;
}

function taskPriorityBoost(section = {}, check = {}) {
  const areaBoost = {
    conversion_mapping: 40,
    tracking: 35,
    data_quality: 20,
    paid_performance: 15,
    cta: 8,
    proof: 5,
    context: 4,
    offer: 0,
  }[check.area] || 0;
  const sourceBoost = ["Meta Ads", "Google Ads", "Website tracking", "Analytics"].includes(section.label) ? 5 : 0;
  const connectorBoost = check.id?.endsWith("_readable") ? -40 : 0;
  return areaBoost + sourceBoost + connectorBoost;
}

function isAdSourceLabel(label = "") {
  return ["Meta Ads", "Google Ads"].includes(label);
}

function sourceReadableFromSection(section = {}) {
  return Boolean((section.groups || [])
    .flatMap((group) => group.checks || [])
    .some((check) => check.id?.endsWith("_readable") && check.status === "pass"));
}

function isConnectorOnlyGroup(group = {}) {
  if (/account proof|account data/i.test(group.title || "")) return true;
  const checks = group.checks || [];
  return checks.length > 0 && checks.every((check) => check.id?.endsWith("_readable")
    || /^No account data\.$/i.test(check.detail || "")
    || /connect account proof/i.test(check.next || ""));
}

function plainGroupTitle(group = {}) {
  const title = String(group.title || "audit section");
  if (/conversion proof/i.test(title)) return "conversion tracking";
  if (/account proof|account data/i.test(title)) return "ad account connection";
  if (/campaign context/i.test(title)) return "campaign setup";
  if (/decision safety/i.test(title)) return "decision safety";
  return title.toLowerCase();
}

function taskTitleForGroup(source, group, checks = []) {
  const title = plainGroupTitle(group);
  if (source === "Website tracking") {
    if (/tags/i.test(group.title || "")) return "Check tracking tags";
    if (/measurement/i.test(group.title || "")) return "Fix conversion measurement";
    if (/decision safety/i.test(group.title || "")) return "Set conversion decision rules";
  }
  if (source === "Website") {
    if (/conversion path/i.test(group.title || "")) return "Check website conversion path";
    if (/speed|technical/i.test(group.title || "")) return "Check website speed and screenshot";
    if (/first impression/i.test(group.title || "")) return "Fix first impression";
  }
  if (checks.some((check) => check.id?.endsWith("_readable"))) return `Connect ${source}`;
  if (checks.some((check) => check.area === "conversion_mapping")) return `Fix ${source} ${title}`;
  if (checks.some((check) => check.area === "tracking")) return `Check ${source} ${title}`;
  if (checks.some((check) => check.area === "paid_performance")) return `Review ${source} ${title}`;
  if (checks.some((check) => check.area === "data_quality")) return `Clean up ${source} ${title}`;
  return `${source}: ${group.title}`;
}

function taskTypeForChecks(checks = []) {
  if (checks.some((check) => check.id?.endsWith("_readable"))) return "connector_required";
  if (checks.some((check) => ["tracking", "conversion_mapping"].includes(check.area))) return "prepare_tracking_checklist";
  if (checks.some((check) => ["paid_performance", "data_quality"].includes(check.area))) return "draft_campaign_change";
  return "requires_manual_action";
}

function groupRepairSummary(group, checks = []) {
  const failCount = checks.filter((check) => check.status === "fail").length;
  const reviewCount = checks.filter((check) => check.status === "review").length;
  const parts = [];
  if (failCount) parts.push(`${failCount} failed`);
  if (reviewCount) parts.push(`${reviewCount} need review`);
  return `${plainGroupTitle(group)}: ${parts.join(", ") || "needs review"}.`;
}

function groupRepairOutcome(source, group, checks = []) {
  if (checks.some((check) => check.id?.endsWith("_readable"))) {
    return `Connect read-only ${source} so Lumy can audit campaigns and conversions.`;
  }
  if (source === "Website tracking") {
    if (/tags/i.test(group.title || "")) return "Confirm that GTM, GA4, and ad pixels are actually present.";
    if (/measurement/i.test(group.title || "")) return "Make sure the website sends the right conversion before any budget decision.";
    if (/decision safety/i.test(group.title || "")) return "Set clear rules for which conversion data Lumy can trust.";
  }
  if (source === "Website") {
    if (/conversion path/i.test(group.title || "")) return "Make the main CTA and lead path measurable.";
    if (/speed|technical/i.test(group.title || "")) return "Make sure the page can be checked and loaded reliably.";
  }
  if (checks.some((check) => check.area === "conversion_mapping")) {
    return `Make sure ${source} is using the right conversion before any budget decision.`;
  }
  if (checks.some((check) => check.area === "tracking")) {
    return `Confirm the tracking path so Lumy works from real conversion data.`;
  }
  if (checks.some((check) => check.area === "paid_performance")) {
    return `Review this campaign area before scaling, pausing, or changing budget.`;
  }
  if (checks.some((check) => check.area === "data_quality")) {
    return `Clean this setup area so account data can be trusted.`;
  }
  return `Resolve the ${plainGroupTitle(group)} section from the audit.`;
}

function groupDoneText(source, group, checks = []) {
  if (checks.some((check) => check.id?.endsWith("_readable"))) {
    return `${source} is connected with read-only access, or this source is removed from the audit.`;
  }
  return `${source} / ${plainGroupTitle(group)} is fixed, confirmed, or explicitly marked as blocked.`;
}

function actionForCheck(source, check = {}) {
  if (check.id?.endsWith("_readable")) return `Connect read-only ${source}.`;
  if (check.id?.endsWith("_reported_result")) return "Check that reported conversions match the real business goal.";
  if (check.id?.endsWith("_event_mapping")) return "Map the primary conversion event/action to the main CTA.";
  if (check.id?.endsWith("_efficiency_safety")) return "Keep CPA/ROAS decisions blocked until conversion mapping is confirmed.";
  if (check.catalog_task_id) return `Review ${check.title} setup.`;
  if (check.id === "analytics_ga4_property") return "Verify the GA4 property and its conversion data.";
  if (check.id === "analytics_cta_tracking") return "Confirm that the main form or CTA fires a conversion event.";
  if (check.id === "analytics_key_events") return "Map the GA4 key event used for decisions.";
  if (check.id === "analytics_source_of_truth") return "Choose one source of truth for conversion decisions.";
  if (check.id === "analytics_attribution_match") return "Compare website conversions with ad-platform conversions.";
  if (check.id === "analytics_autonomy_gate") return "Keep ad account changes behind approval.";
  if (check.id === "website_cwv") return "Check PageSpeed/Core Web Vitals.";
  if (check.id === "website_screenshot") return "Re-run the page capture if the screenshot failed.";
  if (check.id === "website_lead_capture") return "Confirm where the main CTA sends the visitor.";
  if (check.id === "website_conversion_hint") return "Verify the event attached to the main CTA.";
  if (/connect account proof/i.test(check.next || "")) return `Connect ${source}, then verify ${String(check.title || "this check").toLowerCase()}.`;
  return `${check.title}: ${check.next || check.detail || "Validate with source evidence."}`.replace(/\bproof\b/gi, "evidence");
}

function taskRiskRank(task = {}) {
  return { high: 3, medium: 2, low: 1 }[task.risk] || 1;
}

function highestTaskRisk(tasks = []) {
  return tasks.reduce((risk, task) => (taskRiskRank(task) > taskRiskRank({ risk }) ? task.risk : risk), "low");
}

function mergeTrackingRepairTasks(tasks = []) {
  const trackingTasks = tasks.filter((task) => ["tracking", "conversion_mapping"].includes(task.finding_area));
  if (trackingTasks.length < 2) return tasks;

  const rest = tasks.filter((task) => !trackingTasks.includes(task));
  const primary = [...trackingTasks].sort((a, b) => taskRiskRank(b) - taskRiskRank(a))[0] || trackingTasks[0];
  const sections = compactList(trackingTasks.map((task) => `${task.source} / ${task.section}`), 5);
  const checkIds = compactList(trackingTasks.flatMap((task) => task.check_ids?.length ? task.check_ids : [task.check_id]), 16);
  const actions = compactList([
    "Map the main website CTA to one primary conversion event.",
    ...trackingTasks.flatMap((task) => task.actions || []),
    "Keep CPA/ROAS or budget decisions blocked until the mapped event is confirmed.",
  ], 4);

  return [{
    ...primary,
    title: "Validate conversion chain",
    type: "prepare_tracking_checklist",
    risk: highestTaskRisk(trackingTasks),
    why: `Multiple tracking and conversion checks point to one bottleneck: ${sections.join("; ")}.`,
    outcome: "Confirm one trusted conversion path across the website, GTM/GA4, and ad platform before campaign changes.",
    actions,
    done: "The primary conversion event is mapped, firing, and accepted as the source for paid-media decisions.",
    source: "Website tracking",
    section: "conversion chain",
    check_id: primary.check_id || checkIds[0] || "",
    check_ids: checkIds,
    check_count: Math.max(checkIds.length, trackingTasks.reduce((sum, task) => sum + (Number(task.check_count || 1) || 1), 0)),
    finding_area: "conversion_mapping",
    manual_review_required: true,
    review_mode: "manual_review",
  }, ...rest].slice(0, 4);
}

function tasksFromAuditScorecard(scorecard = {}, output = {}) {
  const rank = { critical: 4, high: 3, medium: 2, low: 1 };
  const candidates = [];
  const connectorOnlyCandidates = [];
  const adSourceReadable = new Map((scorecard.sections || [])
    .filter((section) => isAdSourceLabel(section.label))
    .map((section) => [section.label, sourceReadableFromSection(section)]));
  for (const section of scorecard.sections || []) {
    for (const group of section.groups || []) {
      const checks = (group.checks || []).filter((check) => check.status !== "pass");
      if (!checks.length) continue;
      const connectorOnly = isAdSourceLabel(section.label) && isConnectorOnlyGroup({ ...group, checks });
      if (isAdSourceLabel(section.label) && !adSourceReadable.get(section.label)) {
        if (connectorOnly) connectorOnlyCandidates.push({ section, group, checks, score: 0 });
        continue;
      }
      if (connectorOnly) {
        connectorOnlyCandidates.push({ section, group, checks, score: 0 });
        continue;
      }
      const weighted = checks.reduce((acc, check) => {
        const weight = Number(check.score_weight || 1) || 1;
        return {
          points: acc.points + ((check.status === "fail" ? 100 : 50) * weight) + ((rank[check.severity] || 1) * 10) + taskPriorityBoost(section, check),
          weight: acc.weight + weight,
        };
      }, { points: 0, weight: 0 });
      candidates.push({
        section,
        group,
        checks,
        score: (weighted.points / Math.max(weighted.weight, 1)) + (checks.length > 3 ? 8 : 0),
      });
    }
  }
  const selected = [];
  candidates
    .sort((a, b) => b.score - a.score)
    .forEach((candidate) => {
      if (selected.length >= 5) return;
      selected.push(candidate);
    });

  if (!selected.length && connectorOnlyCandidates.length) {
    connectorOnlyCandidates.slice(0, 2).forEach((candidate) => selected.push(candidate));
  }

  if (!selected.length && output.primary_blocker) {
    return normalizeAuditTasks([], output);
  }

  const tasks = selected.map((candidate, index) => {
    const { section, group } = candidate;
    const checks = candidate.checks
      .sort((a, b) => {
        const statusDelta = (b.status === "fail" ? 1 : 0) - (a.status === "fail" ? 1 : 0);
        if (statusDelta) return statusDelta;
        return (Number(b.score_weight || 1) - Number(a.score_weight || 1)) || String(a.title).localeCompare(String(b.title));
      });
    const primary = checks[0];
    const topChecks = checks.slice(0, 3);
    return {
      id: `T${index + 1}`,
      title: taskTitleForGroup(section.label, group, checks),
      type: taskTypeForChecks(checks),
      status: "proposed",
      risk: primary.severity === "critical" ? "high" : primary.severity,
      why: `${section.label} / ${groupRepairSummary(group, checks)}`,
      outcome: groupRepairOutcome(section.label, group, checks),
      actions: topChecks.map((check) => actionForCheck(section.label, check)),
      done: groupDoneText(section.label, group, checks),
      source: section.label,
      section: plainGroupTitle(group),
      check_id: primary.id,
      check_ids: checks.map((check) => check.id).slice(0, 12),
      check_count: checks.length,
      finding_area: primary.area,
      cadence: "one_time",
      manual_review_required: checks.some((check) => check.manual_review_required),
      review_mode: checks.some((check) => check.manual_review_required) ? "manual_review" : "source_checked",
    };
  });
  return mergeTrackingRepairTasks(tasks);
}

function normalizeTaskCadence(task = {}) {
  const explicit = String(task.cadence || task.schedule || "").trim().toLowerCase();
  if (/recurr|weekly|daily|monthly|cyclic|cyclical|every|co tydzien|co tydzień|cyklicz/i.test(explicit)) return "recurring";
  const text = `${task.title || ""} ${task.why || ""} ${task.outcome || ""} ${task.done || ""}`.toLowerCase();
  return /recurr|weekly|daily|monthly|every week|watch|monitor|heartbeat|co tydzien|co tydzień|cyklicz/.test(text)
    ? "recurring"
    : "one_time";
}

function normalizeAuditTasks(tasks = [], output = {}) {
  const normalized = [];
  for (const task of tasks || []) {
    const type = String(task?.type || "requires_manual_action");
    if (!AUDIT_TASK_TYPES.has(type)) continue;
    normalized.push({
      id: compactAuditText(task.id || `T${normalized.length + 1}`),
      title: compactAuditText(task.title, "Review audit evidence"),
      type,
      status: "proposed",
      risk: clampAuditSeverity(task.risk, "medium") === "critical" ? "high" : clampAuditSeverity(task.risk, "medium"),
      why: compactAuditText(task.why || task.reason || output.primary_blocker, "This task is needed before changing campaign budget."),
      outcome: compactAuditText(task.outcome || task.next || ""),
      actions: compactList(task.actions || [], 4),
      done: compactAuditText(task.done || ""),
      source: compactAuditText(task.source || ""),
      section: compactAuditText(task.section || ""),
      check_id: compactAuditText(task.check_id || ""),
      check_ids: Array.isArray(task.check_ids) ? compactList(task.check_ids, 12) : [],
      check_count: Number(task.check_count || 0) || 0,
      finding_area: clampAuditArea(task.finding_area || task.area, "data_quality"),
      cadence: normalizeTaskCadence(task),
      schedule: normalizeTaskCadence(task) === "recurring" ? compactAuditText(task.schedule || "weekly") : "",
      manual_review_required: Boolean(task.manual_review_required || task.manualReviewRequired || type === "requires_manual_action"),
      review_mode: task.manual_review_required || task.manualReviewRequired || type === "requires_manual_action" ? "manual_review" : "source_checked",
    });
    if (normalized.length >= 5) break;
  }
  if (!normalized.length) {
    normalized.push({
      id: "T1",
      title: "Validate the primary blocker",
      type: "requires_manual_action",
      status: "proposed",
      risk: "medium",
      why: compactAuditText(output.primary_blocker, "The audit needs one human-verified blocker before action."),
      outcome: "Confirm whether the blocker is real before any account change.",
      actions: ["Review the audit finding.", "Capture proof or mark the blocker as not applicable."],
      done: "The primary blocker is confirmed, fixed, or explicitly blocked.",
      source: "",
      section: "",
      check_id: "",
      finding_area: "data_quality",
      cadence: "one_time",
      schedule: "",
    });
  }
  return normalized.map((task, index) => ({ ...task, id: `T${index + 1}` }));
}

export function normalizeAuditOutput(output = {}, input = {}) {
  const normalized = {
    ...output,
    audit_contract_version: AUDIT_CONTRACT_VERSION,
    executive_summary: compactAuditText(output.executive_summary, "Lumy completed a first-pass performance audit and needs evidence review before campaign decisions."),
    primary_blocker: compactAuditText(output.primary_blocker || output.what_does_not_work?.[0], "Validate tracking and conversion proof before making budget decisions."),
    what_works: compactList(output.what_works || [], 6),
    what_does_not_work: compactList(output.what_does_not_work || [], 6),
    recommendations: compactList(output.recommendations || [], 6),
    missing_data: compactList(output.missing_data || [], 8),
    decision_needed: compactAuditText(output.decision_needed, "Approve the read-only repair plan, connect missing proof, or mark the audit as too incomplete."),
    confidence: clampAuditConfidence(output.confidence, "low"),
    model_used: output.model_used || "unknown",
  };
  normalized.source_coverage = Array.isArray(output.source_coverage) && output.source_coverage.length
    ? output.source_coverage.map((item) => ({
      source: compactAuditText(item.source, "Unknown"),
      status: compactAuditText(item.status, "unknown"),
      used_for: compactList(item.used_for || [], 6),
      limitations: compactList(item.limitations || [], 6),
    }))
    : auditSourceCoverage(input);
  normalized.findings = Array.isArray(output.findings) && output.findings.length
    ? output.findings.map((finding, index) => normalizeAuditFinding(finding, index)).slice(0, 5)
    : defaultAuditFindings(normalized, input);
  normalized.audit_scorecard = buildAuditScorecard(input, normalized);
  normalized.conversion_mapping_status = buildConversionMappingStatus({
    audit: normalized,
    provider_evidence: input.providerEvidence || {},
    website: { signals: input.signals || {} },
    selected_sources: input.auditOptions?.selected_sources || [],
    url: input.finalUrl || input.url || "",
  }, input);
  normalized.tasks = normalizeAuditTasks(tasksFromAuditScorecard(normalized.audit_scorecard, normalized), normalized);
  if (!normalized.what_does_not_work.length) normalized.what_does_not_work = normalized.findings.map((finding) => finding.claim).slice(0, 3);
  if (!normalized.missing_data.length) {
    normalized.missing_data = normalized.source_coverage
      .flatMap((source) => source.limitations.map((limitation) => `${source.source}: ${limitation}`))
      .slice(0, 8);
  }
  return normalized;
}

function heuristicAudit({ url, signals, screenshot, providerEvidence }) {
  const gaps = [];
  if (!signals.trackingHints.gtm && !signals.trackingHints.ga4) gaps.push("No obvious website conversion tracking script detected in public HTML.");
  if (!signals.trackingHints.metaPixel) gaps.push("No obvious Meta Pixel detected in public HTML.");
  if (!signals.ctas.length) gaps.push("No strong CTA detected from visible link/button text.");
  if (!signals.forms && !signals.conversionSignals) gaps.push("No form or conversion-oriented language detected.");
  if (!signals.pricingSignals) gaps.push("No obvious pricing/trial commercial signal detected.");
  const providerClaims = providerEvidence?.claims || [];
  const providerMissingFields = providerEvidence?.missing_fields || [];
  const providerHasData = ["available", "partial"].includes(providerEvidence?.status);
  const missingData = providerHasData
    ? providerMissingFields.map((field) => `Provider missing field: ${field}.`)
    : [
      "Google Ads performance data is not connected yet.",
      "Meta Ads performance data is not connected yet.",
      "Website conversion tracking proof is not verified yet.",
    ];
  if (screenshot.status !== "captured") missingData.push("Browser screenshot was not captured in this runtime.");

  const works = [
    signals.title ? `Page title is present: "${signals.title}".` : null,
    signals.headings.h1.length ? `Main heading found: "${signals.headings.h1[0]}".` : null,
    signals.ctas.length ? `CTA candidates found: ${signals.ctas.slice(0, 4).join(", ")}.` : null,
    screenshot.status === "captured" ? "Screenshot captured successfully." : null,
    ...providerClaims.slice(0, 2).map((claim) => claim.text),
  ].filter(Boolean);

  const primaryBlocker = gaps[0] || "Public page gives enough basic signals for a first-pass marketing audit.";
  return {
    executive_summary: gaps.length
      ? `Lumy found ${gaps.length} likely marketing/tracking gaps from the public website scan. The first task is to verify whether these are real gaps or just not visible in public HTML.`
      : "Lumy found a coherent public page with enough basic conversion signals for a first-pass audit.",
    primary_blocker: primaryBlocker,
    what_works: works.length ? works : ["The page was reachable and analyzable."],
    what_does_not_work: gaps.length ? gaps : ["No critical public-page blocker detected in the heuristic pass."],
    recommendations: [
      providerHasData
        ? "Use connected provider data as the decision source, and only use the public page scan as context."
        : "Verify website conversion tracking and ad-account evidence before making budget decisions.",
      "Map every primary CTA to the intended conversion event.",
      "Create one follow-up task for any public-page gap that blocks paid traffic decisions.",
    ],
    missing_data: missingData,
    decision_needed: "Approve the read-only task plan, connect real ad/tracking data, or mark the audit as too incomplete.",
    tasks: [
      {
        id: "T1",
        title: "Verify tracking visibility",
        type: "prepare_tracking_checklist",
        status: "proposed",
        risk: "low",
        why: primaryBlocker,
      },
      {
        id: "T2",
        title: "Draft paid traffic readiness note",
        type: "draft_campaign_change",
        status: "proposed",
        risk: "medium",
        why: "The website scan should translate into a concrete decision for budget allocation.",
      },
      {
        id: "T3",
        title: "Confirm company context gaps",
        type: "requires_manual_action",
        status: "proposed",
        risk: "low",
        why: "The audit should separate inferred company facts from facts confirmed by the client.",
      },
    ],
    confidence: signals.wordCount > 100 ? "medium" : "low",
    model_used: "heuristic-fallback",
  };
}

export function auditPrompt({ url, signals, screenshot, auditOptions, providerEvidence }) {
  return `You are Lumy, an AI performance marketing operator for AdLume.

Your job: analyze a public website URL and produce a first-pass marketing/performance audit.
Be useful even if the data is incomplete. Do not pretend you saw ad account data.
If tracking or ads data is missing, say that clearly and create verification tasks.
Audit mode: ${auditOptions?.mode || "site"}.
Selected integration sources: ${(auditOptions?.selected_sources || []).join(", ") || "none"}.
Real provider data status: ${auditOptions?.provider_data_status || "not_requested"}.
Important: selected integrations are requested connector scope only. Do not claim Google Ads or Meta Ads performance data exists unless explicit provider evidence below contains claims for that provider.
If provider evidence marks data_quality.efficiency_claims as blocked_until_mapping_validated, do not recommend scaling, increasing budget, or judging CPA/ROAS from that provider. Create a validation task instead.

Audit Contract v1:
- The audit must explain a decision, not just describe data.
- Every important conclusion must have evidence or be marked as missing proof.
- The backend will build the scorecard and repair tasks from check status. Your job is to provide evidence-backed findings and missing proof.
- Do not include Slack notification as an audit task. Slack notification is an automatic side effect after plan approval.
- If you return tasks, keep them to at most 5 grouped repair sections and make them mirror concrete audit findings. Backend may override them with deterministic section-to-plan mapping.
- CPA, ROAS, scale, pause, and hold recommendations are blocked when conversion mapping is not validated.

Return ONLY valid JSON with this shape:
{
  "audit_contract_version": "audit_contract_v1",
  "executive_summary": "string",
  "primary_blocker": "string",
  "source_coverage": [
    {"source":"Website|Google Ads|Meta Ads","status":"available|partial|not_requested|requested_not_connected|not_visible|public_hint_visible","used_for":["string"],"limitations":["string"]}
  ],
  "findings": [
    {"id":"F1","area":"offer|cta|tracking|conversion_mapping|paid_performance|data_quality|context|proof","severity":"critical|high|medium|low","claim":"string","evidence":[{"source":"string","status":"observed|missing|guardrail|assumption|needs_review","detail":"string"}],"confidence":"low|medium|high","next":"string"}
  ],
  "what_works": ["string"],
  "what_does_not_work": ["string"],
  "recommendations": ["string"],
  "missing_data": ["string"],
  "decision_needed": "string",
  "tasks": [
    {"id":"T1","title":"string","type":"prepare_tracking_checklist|draft_campaign_change|connector_required|external_write_required|requires_manual_action","status":"proposed","risk":"low|medium|high","why":"string","source":"Website|Google Ads|Meta Ads|Website tracking","section":"string","check_id":"string"}
  ],
  "confidence": "low|medium|high"
}

URL: ${url}

Extracted public website signals:
${JSON.stringify({
    title: signals.title,
    description: signals.description,
    headings: signals.headings,
    ctas: signals.ctas,
    forms: signals.forms,
    trackingHints: signals.trackingHints,
    pricingSignals: signals.pricingSignals,
    conversionSignals: signals.conversionSignals,
    wordCount: signals.wordCount,
    links: signals.links.slice(0, 10),
    screenshotStatus: screenshot.status,
    screenshotError: screenshot.error || null,
    auditMode: auditOptions?.mode || "site",
    selectedSources: auditOptions?.selected_sources || [],
    providerDataStatus: auditOptions?.provider_data_status || "not_requested",
  }, null, 2)}

Read-only provider evidence:
${JSON.stringify(providerEvidence || {
    status: "not_requested",
    claims: [],
    missing_fields: [],
  }, null, 2)}

Text sample:
${signals.textSample.slice(0, 6000)}
`;
}

async function runHaikuAudit(input) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 1800,
      temperature: 0.2,
      messages: [{ role: "user", content: auditPrompt(input) }],
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Anthropic API ${response.status}: ${body.slice(0, 240)}`);
  }
  const data = await response.json();
  const text = data.content?.map((part) => part.text || "").join("\n").trim() || "";
  const jsonText = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(jsonText);
  parsed.model_used = `anthropic:${ANTHROPIC_MODEL}`;
  return parsed;
}

function textFromOpenAiResponse(data) {
  if (data.output_text) return data.output_text;
  const parts = [];
  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (typeof content.text === "string") parts.push(content.text);
    }
  }
  return parts.join("\n").trim();
}

async function runOpenAiAudit(input) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    signal: AbortSignal.timeout(AUDIT_LLM_TIMEOUT_MS),
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: auditPrompt(input),
      temperature: 0.2,
      max_output_tokens: 1800,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`OpenAI API ${response.status}: ${body.slice(0, 240)}`);
  }
  const data = await response.json();
  const text = textFromOpenAiResponse(data);
  const jsonText = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(jsonText);
  parsed.model_used = `openai:${OPENAI_MODEL}`;
  return parsed;
}

async function runLlmAudit(input) {
  const selected = configuredLlm();
  if (!selected) return null;
  if (selected.provider === "openai") return runOpenAiAudit(input);
  if (selected.provider === "anthropic") return runHaikuAudit(input);
  return null;
}

function chatPrompt({ audit, message }) {
  return `You are Lumy, an AI performance marketing operator for AdLume.

The user is asking about the current audit plan. Answer in Polish.
Write casually, like a performance marketer talking to a client, but keep it concrete and transparent.
Do not use command-bot language like "approve latest" or "why".
Do not pretend to have Google Ads or Meta Ads access unless the audit context explicitly contains it.
If the user asks to execute an external write action, explain that it needs explicit approval first.
If the user asks for examples, give a practical draft or before/after example instead of only explaining the issue.

Current audit:
${JSON.stringify({
    url: audit.url,
    audit_mode: audit.audit_mode,
    selected_sources: audit.selected_sources,
    provider_data_status: audit.provider_data_status,
    summary: audit.audit?.executive_summary,
    primary_blocker: audit.audit?.primary_blocker,
    what_works: audit.audit?.what_works,
    gaps: audit.audit?.what_does_not_work,
    recommendations: audit.audit?.recommendations,
    tasks: audit.audit?.tasks,
    confidence: audit.audit?.confidence,
    trackingHints: audit.website?.signals?.trackingHints,
    ctas: audit.website?.signals?.ctas,
    screenshotStatus: audit.website?.screenshot?.status,
  }, null, 2)}

User question:
${message}
`;
}

function fallbackChatReply(audit, message) {
  const output = audit.audit || {};
  const tasks = output.tasks || [];
  const lower = String(message || "").toLowerCase();
  const primary = output.primary_blocker || "najważniejsza luka w obecnych danych";
  const firstTask = tasks[0]?.title || "potwierdzić pierwszy bloker";

  if (/why|dlaczego|czemu|why this|why first/.test(lower)) {
    return `Dałem "${primary}" jako pierwszy temat, bo to może zmienić decyzję o budżecie. Jeśli pomiar albo konwersje są źle zmapowane, skalowanie i pauzowanie kampanii robi się zgadywaniem. Najbezpieczniej najpierw ogarnąć: "${firstTask}".`;
  }

  if (/what next|next|co dalej|approve|wdro/.test(lower)) {
    return `Dalej zrobiłbym to spokojnie: najpierw przygotowałbym jeden konkretny krok do sprawdzenia, a dopiero potem rozbijał go na taski. Budżetu, kampanii ani trackingu nie ruszam bez osobnego zielonego światła.`;
  }

  if (/data|missing|brakuje|confidence|pewno/.test(lower)) {
    return `Pewność oceny jest teraz ${output.confidence || "niska"}, bo część danych nadal wymaga potwierdzenia. Najważniejszy brak to poprawne mapowanie konwersji i pewność, które zdarzenie naprawdę oznacza lead albo sprzedaż.`;
  }

  return `Najważniejszy temat z audytu to: "${primary}". Mogę go rozwinąć, pokazać przykład konkretnej poprawki albo rozpisać najbezpieczniejszy następny krok.`;
}

function conversionGoalFromText(value = "") {
  const normalized = normalizedSlackCommandText(value);
  if (/\b(sprzedaz|zakup|purchase|sale)\b/.test(normalized)) return "sprzedaż";
  if (/\b(lead|formularz|kontakt|demo|call|booking|rozmowa)\b/.test(normalized)) return "lead";
  if (/\b(signup|sign up|rejestrac|trial|konto)\b/.test(normalized)) return "rejestracja";
  return "";
}

export function parseConversionMappingConfirmation(message = "", audit = {}) {
  const raw = String(message || "").replace(/<[^>|]+\|([^>]+)>/g, "$1").trim();
  if (!raw) return null;
  const normalized = normalizedSlackCommandText(raw);
  const candidate = defaultConversionMappingCandidate(audit);
  const hasMappingIntent = /(konwersj|event|zdarzen|lead|sprzedaz|zakup|purchase|signup|rejestrac|complete|registration|mapping|mapowan)/i.test(normalized);
  const explicitMapping = raw.match(/\b([A-Za-z][A-Za-z0-9_ -]{2,80})\s*(?:=|->|=>|oznacza|to jest|jest)\s*([A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9 _/-]{2,80})/i);
  const rejects = /\b(nie|no|to nie|odrzuc|wrong|zly|zła|bledny|błędny)\b/i.test(normalized);

  if (explicitMapping) {
    const eventName = normalizeMappingText(explicitMapping[1], 120);
    const businessGoal = normalizeMappingText(explicitMapping[2].replace(/[.!?]+$/g, ""), 120);
    if (!eventName || !businessGoal) return null;
    return {
      status: rejects ? "rejected" : "confirmed",
      event_name: eventName,
      business_goal: businessGoal,
      provider: "Meta Ads",
      source: "slack_thread",
    };
  }

  const confirmsCandidate = /^(tak|yes|zgadza|zgadza sie|potwierdzam|dokladnie|dokładnie)\b/i.test(normalized);
  if (confirmsCandidate && candidate && hasMappingIntent) {
    return {
      status: "confirmed",
      event_name: candidate,
      business_goal: conversionGoalFromText(raw) || inferPrimaryAdEvent(audit).intent || "",
      provider: "Meta Ads",
      source: "slack_thread",
    };
  }

  if (rejects && candidate && hasMappingIntent) {
    return {
      status: "rejected",
      event_name: candidate,
      business_goal: conversionGoalFromText(raw),
      provider: "Meta Ads",
      source: "slack_thread",
    };
  }

  return null;
}

function conversionMappingSlackConfirmationReply(result = {}) {
  const confirmation = result.conversion_mapping_confirmation || {};
  const goal = confirmation.business_goal ? ` = ${confirmation.business_goal}` : "";
  if (confirmation.status === "rejected") {
    return [
      `Jasne, zapisuję: ${confirmation.event_name}${goal} nie jest właściwym mapowaniem głównej konwersji.`,
      "Dzięki temu nie będę tego traktował jako pewnej podstawy do wniosków o efektywności.",
      "Podeślij właściwy event w stylu: CompleteRegistration = lead, a zaktualizuję kontekst audytu.",
    ].join("\n");
  }
  return [
    `Git, zapisuję to w kontekście audytu: ${confirmation.event_name}${goal}.`,
    "Od teraz mogę opierać diagnozę na tym mapowaniu zamiast traktować je jako luźną hipotezę.",
    "To nadal jest zapis kontekstu, nie zmiana w GTM, Meta ani Google Ads.",
  ].join("\n");
}

export function fallbackSlackAuditQuestionReply(audit = {}, message = "") {
  const normalized = normalizedSlackCommandText(message);
  const output = audit.audit || {};
  const tasks = output.tasks || [];
  const bottleneck = slackBottleneck(audit, tasks);
  const asksCommunication = /(komunikac|copy|hero|naglow|headline|social proof|proof|dowod|zaufani|meta description|opis)/i.test(normalized);
  const asksConversion = /(konwers|cta|sciezk|formularz|lead|sprzedaz|landing)/i.test(normalized);
  const asksTracking = /(tracking|pomiar|konwersj|event|pixel|gtm|ga4|roas|cpa)/i.test(normalized);
  const asksExample = /(przyklad|pokaz|jak bys|jak to|napisz|zaproponuj|rozwin|sugerujesz|naglow|hero|headline)/i.test(normalized);

  if (asksCommunication) {
    return [
      "Jasne. W komunikacji zacząłbym od pierwszego ekranu, bo tam użytkownik musi od razu poczuć: wiem, co to robi i po co mam iść dalej.",
      "",
      "Problem widzę taki: obietnica jest jeszcze za mało konkretna. Brzmi produktowo, ale nie tłumaczy szybko efektu dla osoby, która nie chce siedzieć w panelach reklamowych.",
      asksExample ? [
        "",
        "Wybrałbym taki nagłówek:",
        "„Lumy pilnuje Twoich reklam i mówi Ci w Slacku, co naprawdę wymaga decyzji.”",
        "",
        "A pod spodem dopowiedzenie:",
        "„Łączysz stronę, Google Ads i Meta Ads. Lumy sprawdza tracking, kampanie i ścieżkę konwersji, a potem wraca z krótkimi rekomendacjami zamiast kolejnym dashboardem.”",
        "",
        "Dlaczego tak: od razu sprzedaje outcome, miejsce pracy i poziom kontroli. Nie brzmi jak kolejny panel do analizowania.",
      ].join("\n") : "",
      "",
      "Dodałbym też jeden konkretny dowód zaufania blisko CTA: wynik, case, logo albo prostą linijkę typu „testowane na realnych kontach Google Ads i Meta Ads”. Bez tego user musi za bardzo wierzyć na słowo.",
      slackSafetyLineFor(message, { intent: "communication_example" }),
    ].filter(Boolean).join("\n");
  }

  if (asksConversion) {
    return [
      "Tu patrzyłbym na jedną rzecz: czy użytkownik wie, co stanie się po kliknięciu CTA.",
      "Jeśli CTA brzmi jak ogólny audit, warto doprecyzować efekt: czy dostanie diagnozę, listę napraw, plan do Slacka, czy konkretny pierwszy krok.",
      asksExample ? "Przykład: zamiast samego „Get Your Free Audit” dałbym obok krótkie wyjaśnienie: „W 2-3 minuty sprawdzę stronę, tracking i konta reklamowe, a wynik dostaniesz w Slacku.”" : "",
      "To zmniejsza niepewność i lepiej pasuje do kierunku komunikator-first.",
      slackSafetyLineFor(message, { intent: "conversion_path" }),
    ].filter(Boolean).join("\n");
  }

  if (asksTracking) {
    const status = output.conversion_mapping_status || buildConversionMappingStatus(audit);
    const candidate = status.candidate_event?.name;
    return [
      "Tracking traktuję teraz jako temat kontrolny, nie jako miejsce do szybkiego klikania zmian.",
      "Najpierw trzeba potwierdzić, które zdarzenie naprawdę oznacza lead albo sprzedaż. Dopiero wtedy można sensownie mówić o CPA, ROAS albo skalowaniu.",
      "Na dziś najbezpieczniej przygotować checklistę pomiaru: źródło konwersji, event w Meta/Google, miejsce odpalenia na stronie i zgodność z realnym celem biznesowym.",
      candidate ? `Moja hipoteza na teraz: ${candidate}. Jeśli to faktycznie główna konwersja, odpisz po ludzku np. „${candidate} = lead” albo „${candidate} = sprzedaż”. Jeśli nie, podeślij właściwy event.` : "",
      slackSafetyLineFor(message, { intent: "tracking" }),
    ].filter(Boolean).join("\n");
  }

  return [
    `Jasne. Najważniejszy temat z audytu to teraz: ${operatorInsightForBottleneck(bottleneck)}`,
    `Dlaczego: ${bottleneck.business_impact}`,
    `Najbezpieczniejszy kolejny krok: ${polishSlackText(bottleneck.recommended_action)}`,
    "Mogę to rozwinąć na przykładzie strony, trackingowego checklistu albo konkretnego draftu copy.",
    slackSafetyLineFor(message, { bottleneck }),
  ].filter(Boolean).join("\n");
}

function deterministicSlackAuditReplyPreferred(message = "") {
  const normalized = normalizedSlackCommandText(message);
  return /(komunikac|copy|hero|naglow|headline|social proof|proof|dowod|zaufani|meta description|opis|konwers|cta|sciezk|formularz|lead|sprzedaz|landing|tracking|pomiar|event|pixel|gtm|ga4|roas|cpa)/i.test(normalized);
}

async function answerSlackAuditQuestion({ message, auditId = "" }) {
  const audit = auditId ? await loadAuditRecord(auditId) : await loadLatestAuditRecord();
  let reply = "";
  let model = "heuristic-fallback";
  if (deterministicSlackAuditReplyPreferred(message)) {
    reply = fallbackSlackAuditQuestionReply(audit, message);
  }
  try {
    if (!reply) reply = await runLlmChat({ audit, message });
    const selected = configuredLlm();
    if (reply && selected && model !== "heuristic-fallback") model = `${selected.provider}:${selected.model}`;
  } catch {
    reply = "";
  }
  if (!reply) reply = fallbackSlackAuditQuestionReply(audit, message);
  reply = polishSlackVoiceReply(reply, message);

  const record = {
    created_at: nowIso(),
    audit_id: audit.audit_id,
    user_message: String(message).slice(0, 1200),
    reply,
    model,
    source: "slack_thread",
  };
  await appendLogRecord("chat", record);
  return record;
}

async function runHaikuChat({ audit, message }) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 700,
      temperature: 0.2,
      messages: [{ role: "user", content: chatPrompt({ audit, message }) }],
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Anthropic API ${response.status}: ${body.slice(0, 240)}`);
  }
  const data = await response.json();
  return data.content?.map((part) => part.text || "").join("\n").trim() || "";
}

async function runOpenAiChat({ audit, message }) {
  if (!process.env.OPENAI_API_KEY) return null;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: chatPrompt({ audit, message }),
      temperature: 0.2,
      max_output_tokens: 700,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`OpenAI API ${response.status}: ${body.slice(0, 240)}`);
  }
  const data = await response.json();
  return textFromOpenAiResponse(data);
}

async function runLlmChat({ audit, message }) {
  const selected = configuredLlm();
  if (!selected) return null;
  if (selected.provider === "openai") return runOpenAiChat({ audit, message });
  if (selected.provider === "anthropic") return runHaikuChat({ audit, message });
  return null;
}

async function answerChat({ auditId, message }) {
  if (!message || !String(message).trim()) throw new Error("Message is required.");
  const audit = auditId ? await loadAuditRecord(auditId) : await loadLatestAuditRecord();

  let reply;
  let model = "heuristic-fallback";
  try {
    reply = await runLlmChat({ audit, message });
    const selected = configuredLlm();
    if (reply && selected) model = `${selected.provider}:${selected.model}`;
  } catch (error) {
    reply = `${fallbackChatReply(audit, message)}\n\nLLM chat error: ${error.message}`;
  }
  if (!reply) reply = fallbackChatReply(audit, message);

  const record = {
    created_at: nowIso(),
    audit_id: audit.audit_id,
    user_message: String(message).slice(0, 1200),
    reply,
    model,
  };
  await appendLogRecord("chat", record);
  return record;
}

async function createAudit(urlInput, options = {}) {
  const url = normalizeUrl(urlInput);
  const auditId = `${slugify(url)}-${Date.now()}`;
  const normalizedOptions = normalizeAuditOptions(options);
  const tester = options.req && selfServiceConnectEnabled(options.req)
    ? ensureTesterContext(options.req, options.res || null)
    : null;
  const website = await withTimeout(fetchWebsite(url), WEBSITE_FETCH_TIMEOUT_MS, "Website scan timed out.");
  const screenshot = await withTimeout(
    captureScreenshot(website.finalUrl, auditId),
    SCREENSHOT_TIMEOUT_MS,
    "Screenshot capture timed out.",
  ).catch((error) => writeFallbackScreenshot(website.finalUrl, auditId, error.message));
  const providerClients = buildAdsProviderClients(process.env);
  let providerEnv = applyProviderAccountFiltersToEnv(process.env, normalizedOptions.provider_account_filters);
  if (tester) {
    providerClients.pipedream = createPipedreamConnectClient(process.env);
    providerClients.pipedream_external_user_id = tester.external_user_id;
    const metaConnection = await readMetaConnection(tester.id);
    if (metaConnection?.access_token && metaConnection?.selected_account?.id) {
      providerEnv.LUMY_META_ADS_ACCESS_TOKEN = metaConnection.access_token;
      providerEnv.LUMY_META_ADS_ACCOUNT_ID = metaConnection.selected_account.id;
      providerEnv.LUMY_META_ADS_CURRENCY = metaConnection.selected_account.currency || providerEnv.LUMY_META_ADS_CURRENCY || "";
    }
  }
  const providerEvidence = await withTimeout(collectProviderEvidence({
    ...normalizedOptions,
    provider_clients: providerClients,
    self_service_connect: Boolean(tester),
  }, providerEnv), PROVIDER_EVIDENCE_TIMEOUT_MS, "Provider evidence timed out.").catch(() => ({
    status: "timeout",
    available_sources: [],
    missing_sources: normalizedOptions.selected_sources || [],
    items: [],
  }));
  const auditOptions = {
    ...normalizedOptions,
    provider_data_status: providerEvidence.status,
  };
  const llmInput = { url: website.finalUrl, signals: website.signals, screenshot, auditOptions };
  llmInput.providerEvidence = providerEvidence;

  let auditOutput;
  let llmError = null;
  try {
    auditOutput = await withTimeout(runLlmAudit(llmInput), AUDIT_LLM_TIMEOUT_MS + 1000, "LLM audit timed out.");
  } catch (error) {
    llmError = error.message;
  }
  if (!auditOutput) auditOutput = heuristicAudit(llmInput);
  auditOutput = normalizeAuditOutput(auditOutput, llmInput);

  const audit = {
    audit_id: auditId,
    created_at: nowIso(),
    url: website.finalUrl,
    requested_url: urlInput,
    audit_mode: auditOptions.mode,
    selected_sources: auditOptions.selected_sources,
    provider_account_filters: auditOptions.provider_account_filters,
    tester: tester ? { id: tester.id, external_user_id: tester.external_user_id } : null,
    provider_data_status: auditOptions.provider_data_status,
    provider_evidence: providerEvidence,
    status: "plan_ready",
    website: {
      http_status: website.status,
      content_type: website.contentType,
      signals: website.signals,
      screenshot,
    },
    llm_error: llmError,
    audit: auditOutput,
    context: [
      "Public website scan completed.",
      `Audit mode: ${auditOptions.mode}.`,
      auditOptions.selected_sources.length
        ? `Selected integrations: ${auditOptions.selected_sources.join(", ")}.`
        : "No integrations selected.",
      providerEvidence.status === "requested_not_connected"
        ? "Full audit requested, but real provider reads are not connected in this MVP."
        : providerEvidence.status === "not_requested"
          ? "Provider data was not requested for this run."
          : `Read-only provider evidence status: ${providerEvidence.status}.`,
      screenshot.status === "captured" ? "Screenshot captured." : `Screenshot unavailable: ${screenshot.error || "unknown"}.`,
      auditOutput.model_used === "heuristic-fallback" ? "LLM unavailable; heuristic fallback used." : `LLM audit generated with ${auditOutput.model_used}.`,
      "Plan stops before external write actions.",
    ],
  };

  await saveAuditRecord(audit);
  return audit;
}

export function taskExecutionAdapter(task = {}) {
  const type = String(task.type || "");
  const text = `${task.title || ""} ${task.outcome || ""} ${task.why || ""} ${task.check_id || ""}`.toLowerCase();
  const source = String(task.source || "").toLowerCase();
  const connector = source.includes("google")
    ? "google_ads"
    : source.includes("meta")
      ? "meta_ads"
      : source.includes("analytics") || source.includes("ga4")
        ? "ga4"
        : text.includes("gtm")
          ? "gtm"
          : "";

  if (type === "recurring_watch") {
    return {
      kind: "recurring_watch",
      mode: "local_watch_loop",
      can_auto_prepare: true,
      external_writes: false,
      required_connector: "slack_optional",
      write_policy: "recurring_watch_no_external_write",
      approval_gate: "watch_review",
      status_on_approval: "approved",
    };
  }

  if (type === "connector_required" || /connect .*proof|open connector|_readable/.test(text)) {
    return {
      kind: "connector_required",
      mode: "manual_connector",
      can_auto_prepare: false,
      external_writes: false,
      required_connector: connector,
      write_policy: "connector_required_no_external_write",
      approval_gate: "connect_read_only_source",
      status_on_approval: "blocked",
    };
  }

  if (type === "external_write_required" || task.write_intent === "external_write") {
    return {
      kind: "external_write_required",
      mode: "approval_gated_write",
      can_auto_prepare: false,
      external_writes: true,
      required_connector: connector,
      write_policy: "external_write_requires_separate_approval",
      approval_gate: "separate_write_approval",
      status_on_approval: "blocked",
    };
  }

  if (type === "prepare_tracking_checklist" || type === "draft_campaign_change") {
    return {
      kind: "draft_only",
      mode: "local_artifact",
      can_auto_prepare: true,
      external_writes: false,
      required_connector: "",
      write_policy: "draft_only_no_external_write",
      approval_gate: "task_review",
      status_on_approval: "done",
    };
  }

  return {
    kind: "manual_action",
    mode: "human_review",
    can_auto_prepare: true,
    external_writes: false,
    required_connector: connector,
    write_policy: "manual_action_no_external_write",
    approval_gate: "task_review",
    status_on_approval: "approved",
  };
}

function taskArtifact(task, audit) {
  const context = [
    task.source || task.section ? `Source: ${[task.source, task.section].filter(Boolean).join(" / ")}` : "",
    task.check_id ? `Audit check: ${task.check_id}` : "",
    task.outcome ? `Outcome: ${task.outcome}` : "",
  ].filter(Boolean).join("\n");
  const actions = Array.isArray(task.actions) && task.actions.length
    ? task.actions.map((action) => `- ${action}`).join("\n")
    : "";
  const done = task.done ? `\nDone when: ${task.done}\n` : "";
  if (task.type === "prepare_tracking_checklist") {
    return `# Tracking checklist for ${audit.url}

${context}

- Confirm the primary CTA conversion event fires on the website.
- Confirm the Google Ads conversion action maps to the same business goal.
- Confirm the Meta Pixel/CAPI event maps to the same business goal.
- Confirm the event name used in ad platforms maps to the real conversion.
- Do not scale budget until the event path is verified.
${actions ? `\nAudit-specific actions:\n${actions}\n` : ""}${done}
`;
  }
  if (task.type === "draft_campaign_change") {
    return `# Draft paid traffic action for ${audit.url}

${context}

Recommendation: ${audit.audit.primary_blocker}

Draft decision:
- Keep current budget paused from scaling until tracking confidence is higher.
- If tracking is confirmed, run one controlled iteration before scaling.
- If no conversion signal exists, stop spend or redirect it to a lower-risk test.
${actions ? `\nAudit-specific actions:\n${actions}\n` : ""}${done}
`;
  }
  if (task.type === "recurring_watch") {
    const catalogChecks = Array.isArray(task.catalog_checks) && task.catalog_checks.length
      ? task.catalog_checks.map((check) => `- ${check.frequency ? `${check.frequency}: ` : ""}${check.source} - ${check.title}${check.manual_review_required ? " (Needs manual review)" : ""}`).join("\n")
      : "";
    return `# Weekly Lumy check for ${audit.url}

${context}

Cadence: ${task.schedule || "weekly"}

- Check the account after the first repair pass and then weekly.
- Send Slack status when Slack is connected.
- Escalate only blockers that need human confirmation or separate account-write approval.
- Do not change Google Ads or Meta Ads accounts from this check.
${catalogChecks ? `\nRecurring Adloom hygiene checks:\n${catalogChecks}\n` : ""}
${actions ? `\nAudit-specific actions:\n${actions}\n` : ""}${done}
`;
  }
  return `# Manual action required

${context}

Task: ${task.title}
Reason: ${task.why}
${actions ? `\nActions:\n${actions}\n` : ""}${done}
`;
}

function taskArtifactKind(task = {}) {
  if (task.type === "prepare_tracking_checklist") return "tracking_checklist";
  if (task.type === "draft_campaign_change") return "decision_note";
  if (task.type === "connector_required") return "connector_brief";
  if (task.type === "external_write_required") return "write_approval_brief";
  if (task.type === "recurring_watch") return "recurring_watch";
  return "manual_task";
}

function taskArtifactLabel(task = {}) {
  if (task.type === "prepare_tracking_checklist") return "tracking checklist";
  if (task.type === "draft_campaign_change") return "decision note";
  if (task.type === "connector_required") return "connector brief";
  if (task.type === "external_write_required") return "write approval brief";
  if (task.type === "recurring_watch") return "weekly check";
  return "task brief";
}

function artifactPreview(content = "") {
  return String(content)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8)
    .join("\n")
    .slice(0, 900);
}

export function taskExecutionPayload(task = {}, audit = {}, location = "", content = "") {
  const label = taskArtifactLabel(task);
  const adapter = taskExecutionAdapter(task);
  if (adapter.kind === "recurring_watch") {
    return {
      status: "approved",
      result: "Weekly check registered locally. Lumy can report through Slack and keep details in the log; no account changes were made.",
      adapter,
      artifact: {
        kind: taskArtifactKind(task),
        title: task.title || label,
        location,
        summary: task.outcome || "Check weekly and escalate only items that need confirmation.",
        preview: artifactPreview(content),
        write_policy: adapter.write_policy,
        source: task.source || "",
        section: task.section || "",
        check_id: task.check_id || "",
        cadence: task.cadence || "recurring",
        schedule: task.schedule || "weekly",
        url: audit.url || "",
        catalog_checks: Array.isArray(task.catalog_checks) ? task.catalog_checks : [],
      },
    };
  }
  if (adapter.kind === "connector_required") {
    return {
      status: "needs_attention",
      result: `Needs read-only connector before Lumy can complete this task. No external account writes were made.`,
      adapter,
      artifact: {
        kind: taskArtifactKind(task),
        title: task.title || label,
        location,
        summary: task.outcome || "Connect the read-only source, then re-run or approve the task.",
        preview: artifactPreview(content),
        write_policy: adapter.write_policy,
        source: task.source || "",
        section: task.section || "",
        check_id: task.check_id || "",
        url: audit.url || "",
      },
    };
  }
  if (adapter.kind === "external_write_required") {
    return {
      status: "blocked",
      result: "External write action requires a separate approval gate. No account change was made.",
      adapter,
      artifact: {
        kind: taskArtifactKind(task),
        title: task.title || label,
        location,
        summary: task.outcome || "Prepare the write proposal, then require separate approval.",
        preview: artifactPreview(content),
        write_policy: adapter.write_policy,
        source: task.source || "",
        section: task.section || "",
        check_id: task.check_id || "",
        url: audit.url || "",
      },
    };
  }
  return {
    status: "done",
    result: `Prepared ${label}. No external account writes were made.`,
    adapter,
    artifact: {
      kind: taskArtifactKind(task),
      title: task.title || label,
      location,
      summary: task.outcome || task.done || `Prepared ${label} for review.`,
      preview: artifactPreview(content),
      write_policy: adapter.write_policy,
      source: task.source || "",
      section: task.section || "",
      check_id: task.check_id || "",
      url: audit.url || "",
    },
  };
}

export function taskStatusAfterAction(task = {}, action = "") {
  const adapter = task.execution?.adapter || taskExecutionAdapter(task);
  if (action === "approve" && task.execution?.status === "done" && adapter.status_on_approval === "done") return "done";
  if (action === "approve" && adapter.status_on_approval === "blocked") return "blocked";
  return TASK_STATUS_BY_ACTION[action] || "pending_approval";
}

function normalizeTaskBoardStatus(status = "") {
  const raw = String(status || "").trim().toLowerCase();
  if (raw === "todo") return "to_do";
  if (["blocked", "needs_attention", "needs_review"].includes(raw)) return "needs_action";
  if (["pending", "pending_approval", "approved", "queued"].includes(raw)) return "to_do";
  return TASK_BOARD_STATUSES.has(raw) ? raw : "";
}

export function taskNeedsActionForBoard(task = {}) {
  const boardStatus = normalizeTaskBoardStatus(task.board_status);
  const operatorStatus = String(task.operator_status || task.task_status || "").toLowerCase();
  const executionStatus = String(task.execution?.status || "").toLowerCase();
  const adapter = task.execution?.adapter || taskExecutionAdapter(task);
  if (boardStatus === "needs_action") return true;
  if (["connector_required", "external_write_required"].includes(adapter.kind)) return true;
  if (["blocked", "needs_attention"].includes(executionStatus)) return true;
  if (["blocked", "needs_review"].includes(operatorStatus)) return true;
  if (task.manual_review_required && executionStatus === "done" && !task.completed_at) return true;
  return false;
}

export function initialTaskBoardStatus(task = {}) {
  const adapter = task.execution?.adapter || taskExecutionAdapter(task);
  const operatorStatus = String(task.operator_status || task.task_status || "").toLowerCase();
  if (operatorStatus === "done" && task.completed_at) return "done";
  if (operatorStatus === "in_progress") return "in_progress";
  if (adapter.kind === "recurring_watch") return "in_progress";

  const needsAction = taskNeedsActionForBoard({ ...task, board_status: "" });
  if (needsAction && adapter.can_auto_prepare !== false && !task.completed_at) return "to_do";
  if (needsAction || adapter.can_auto_prepare === false) return "needs_action";
  return "to_do";
}

export function taskBoardStatus(task = {}) {
  return normalizeTaskBoardStatus(task.board_status) || initialTaskBoardStatus(task);
}

export function taskBoardStatusAfterRun(task = {}, step = "finish") {
  if (step === "start") return "in_progress";
  const adapter = task.execution?.adapter || taskExecutionAdapter(task);
  if (adapter.kind === "recurring_watch") return "in_progress";
  if (taskNeedsActionForBoard({ ...task, board_status: "" })) return "needs_action";
  return "done";
}

function taskBoardStatusAfterAction(task = {}, action = "") {
  if (action === "approve") {
    const operatorStatus = taskStatusAfterAction(task, action);
    if (operatorStatus === "done") return "done";
    if (["blocked", "needs_review"].includes(operatorStatus)) return "needs_action";
  }
  return TASK_BOARD_STATUS_BY_ACTION[action] || taskBoardStatus(task);
}

function taskOperatorStatusAfterBoardRun(task = {}, boardStatus = "") {
  if (boardStatus === "done") return "done";
  if (boardStatus === "needs_action") return task.manual_review_required ? "needs_review" : "blocked";
  if (boardStatus === "in_progress") return "in_progress";
  return task.operator_status || "pending_approval";
}

function shortSlackText(value = "", maxLength = 140) {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trim()}...`;
}

function sentenceSlackText(value = "", maxLength = 150) {
  return shortSlackText(value, maxLength).replace(/[.!?]+$/g, "");
}

function normalizedSlackCommandText(value = "") {
  return String(value || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[łŁ]/g, "l")
    .replace(/[?!.\s]+$/g, "")
    .toLowerCase();
}

const LUMY_SAFETY_LINE = "Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła.";

function lumySafetyLine() {
  return LUMY_SAFETY_LINE;
}

function slackNeedsSafetyLine(message = "", context = {}) {
  const contextText = [
    message,
    context.intent,
    context.topic,
    context.action,
    context.bottleneck?.family,
    context.bottleneck?.issue,
    context.bottleneck?.recommended_action,
  ].filter(Boolean).join(" ");
  const normalized = normalizedSlackCommandText(contextText);
  return /(budzet|kampani|tracking|pomiar|mapowan|event|pixel|piksel|gtm|ga4|roas|cpa|stawka|stawki|bid|publish|publik|write|pauz|wlacz|wylacz|skalow|negative keyword|wyklucz|approval|approve|zatwierdz|zielone swiatlo)/i.test(normalized);
}

function slackSafetyLineFor(message = "", context = {}) {
  return slackNeedsSafetyLine(message, context) ? lumySafetyLine() : "";
}

function removeLumySafetyLine(text = "") {
  return String(text || "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== LUMY_SAFETY_LINE)
    .join("\n")
    .trim();
}

function polishSlackVoiceReply(text = "", message = "", context = {}) {
  if (slackNeedsSafetyLine(message, context)) return String(text || "").trim();
  return removeLumySafetyLine(text);
}

function lumyQueueLine() {
  return "Drobnicę zbieram w kolejce i grupuję, żeby nie zasypać Cię każdym małym taskiem.";
}

function lumyQueueDetailsLine() {
  return "Jeśli chcesz zajrzeć w szczegóły albo zobaczyć, co mam teraz na tapecie, po prostu napisz.";
}

function lumyApprovalLine() {
  return "Mogę przygotować pierwszy krok i pokazać Ci go do szybkiego sprawdzenia.";
}

function lumyHelpLine() {
  return "Jeśli masz pytanie, uwagę albo chcesz sprawdzić, nad czym teraz pracuję, śmiało dawaj znać.";
}

function polishJoin(items = []) {
  const clean = items.filter(Boolean);
  if (clean.length <= 1) return clean[0] || "";
  if (clean.length === 2) return `${clean[0]} i ${clean[1]}`;
  return `${clean.slice(0, -1).join(", ")} i ${clean[clean.length - 1]}`;
}

function auditConversationTopics(audit = {}, limit = 4) {
  const output = audit.audit || audit || {};
  const topicSignals = [];
  const pushSignal = (value) => {
    const clean = String(value || "").trim();
    if (clean) topicSignals.push(clean);
  };

  (output.findings || []).forEach((finding) => {
    pushSignal(finding.area);
    pushSignal(finding.claim);
    pushSignal(finding.next);
  });
  (output.audit_scorecard?.sections || []).forEach((section) => {
    pushSignal(section.label);
    (section.groups || []).forEach((group) => {
      pushSignal(group.title);
      (group.checks || [])
        .filter((check) => check.status !== "pass" || check.manual_review_required)
        .forEach((check) => {
          pushSignal(check.area);
          pushSignal(check.id);
          pushSignal(check.title);
          pushSignal(check.detail);
          pushSignal(check.next);
        });
    });
  });
  if (!topicSignals.length) {
    (output.tasks || []).forEach((task) => {
      pushSignal(task.finding_area);
      pushSignal(task.section);
      pushSignal(task.check_id);
      pushSignal(task.title);
      pushSignal(task.outcome);
      pushSignal(task.why);
    });
  }

  const joined = topicSignals.join(" ").toLowerCase();
  const candidates = [
    [/(offer|headline|h1|title|meta description|content depth|copy|message|komunik|ofert)/, "komunikacji"],
    [/(proof|trust|testimonial|logo|review|case|privacy|social proof|opini|wynik|legal)/, "dowodu zaufania"],
    [/(\bcta\b|conversion path|lead capture|\bforms?\b|contact|thank-you|sciez|ścież|konwers)/, "ścieżki konwersji"],
    [/(core web|cwv|speed|technical|visual capture|screenshot|pagespeed|pr[eę]dk)/, "prędkości strony"],
    [/(tracking|conversion mapping|gtm|ga4|pixel|event|attribution|pomiar)/, "trackingu"],
    [/(google ads|meta ads|campaign|spend|paid|budget|search term|keyword|reklam|kampan)/, "kampanii"],
  ];
  const topics = candidates
    .filter(([pattern]) => pattern.test(joined))
    .map(([, label]) => label);
  if (topics.length) return polishJoin(topics.slice(0, limit));
  if (audit.url) return "strony i kolejnych kroków";
  return "tego, co może blokować wynik";
}

function uniqueSlackItems(items = [], limit = 4) {
  const seen = new Set();
  return (items || [])
    .map((item) => shortSlackText(polishSlackText(item), 170))
    .filter(Boolean)
    .filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

function polishSourceName(source = "") {
  const clean = String(source || "").trim();
  const lower = clean.toLowerCase();
  if (lower === "website") return "Strona";
  if (lower === "analytics") return "Analityka";
  if (lower === "audit") return "Audyt";
  if (lower === "provider") return "Źródło danych";
  if (lower === "watch") return "Monitoring";
  if (lower === "task") return "Kolejka";
  return clean;
}

function polishSlackText(value = "", fallback = "") {
  const clean = String(value || fallback || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const lower = clean.toLowerCase();
  if (lower.includes("real connector implementation is pending") || lower.includes("communication-first mvp on demo context")) {
    return "Google/Meta: connector jest zamockowany w tym MVP, więc nie udaję wniosków z kont reklamowych.";
  }
  if (lower.includes("google ads performance data is not connected yet")) {
    return "Google Ads: w tym MVP connector jest zamockowany, więc nie mam realnych danych z konta.";
  }
  if (lower.includes("meta ads performance data is not connected yet")) {
    return "Meta Ads: w tym MVP connector jest zamockowany, więc nie mam realnych danych z konta.";
  }
  if (lower.includes("strona conversion tracking proof is not verified yet")) {
    return "Strona: nie mam jeszcze potwierdzenia, że event konwersji oznacza realny lead albo sprzedaż.";
  }
  if (lower === "open connector." || lower === "open connector") {
    return "Ten connector jest poza zakresem obecnego mocku MVP.";
  }
  if (lower.includes("no readable account")) {
    return "Nie mam realnego odczytu z konta reklamowego w tym MVP.";
  }
  if (lower.includes("efficiency_claims=blocked_until_mapping_validated")) {
    return "Widzę dane o konwersjach, ale nie mam jeszcze potwierdzenia, że oznaczają realny lead albo sprzedaż.";
  }
  if (lower.includes("blocked_until_mapping_validated")) {
    return "Wnioski o CPA/ROAS są wstrzymane, dopóki nie potwierdzimy mapowania konwersji.";
  }
  if (lower.includes("date_range.start_date/end_date")) {
    return "W danych brakuje pełnego zakresu dat, więc nie chcę udawać większej precyzji niż mamy.";
  }
  if (lower.includes("meta_ads.conversion_mapping_validation")) {
    return "W Meta Ads trzeba jeszcze potwierdzić, który event oznacza realną konwersję.";
  }
  if (lower.includes("meta_ads.account_scope_validation")) {
    return "W Meta Ads trzeba jeszcze potwierdzić, czy patrzę na właściwe konto i zakres danych.";
  }
  if (lower.includes("browser screenshot was not captured")) {
    return "W tej sesji nie mam zrzutu ekranu z przeglądarki, więc część oceny strony opieram na HTML i dostępnych sygnałach.";
  }
  if (lower.includes("primary conversion still needs confirmation")) {
    return "Trzeba jeszcze potwierdzić, która konwersja jest faktycznie leadem albo sprzedażą.";
  }
  if (lower.includes("confirmed primary website conversion goal")) {
    return "potwierdzić główną konwersję na stronie";
  }
  if (lower.includes("validated meta ads conversion event mapping")) {
    return "Brakuje potwierdzonego mapowania eventu konwersji w Meta Ads.";
  }
  if (lower.includes("confirmed mapping between provider event and real lead or sale")) {
    return "potwierdzić, że event z platformy oznacza realny lead albo sprzedaż";
  }
  if (lower.includes("search terms are available")) {
    return "Mam dostęp do zapytań w Google Ads, więc mogę sprawdzić jakość intencji.";
  }
  if (lower.includes("exclude the obvious irrelevant search terms")) {
    return "wykluczyć oczywiście nietrafione zapytania, ale dopiero po szybkim sprawdzeniu intencji i konwersji.";
  }
  if (lower.includes("add one clear benefit headline")) {
    return "dopisać jeden konkretny benefit w pierwszym nagłówku.";
  }
  if (lower.includes("keep one main h1")) {
    return "zostawić jeden główny H1 i uporządkować resztę nagłówków.";
  }
  if (lower.includes("verify the real event")) {
    return "potwierdzić, który event jest realnym leadem albo sprzedażą.";
  }
  if (lower.includes("confirm optimization target")) {
    return "ustalić, czy optymalizujemy pod lead, sprzedaż czy inny etap lejka.";
  }
  if (lower === "google ads: partial" || lower === "google ads partial") {
    return "Google Ads: dane są częściowe, więc traktuję je jako kierunek, a nie pełny dowód.";
  }
  if (lower.includes("recurring ad account hygiene")) {
    return "stały przegląd higieny konta reklamowego";
  }
  if (lower.includes("website: core web vitals") || lower.includes("core web vitals")) {
    return "strona: szybkość i stabilność pierwszego widoku";
  }
  if (lower.includes("review google ads bidding context")) {
    return "sprawdzić kontekst stawek w Google Ads";
  }
  if (lower.includes("review google ads sitelink extension check")) {
    return "sprawdzić rozszerzenia sitelink w Google Ads";
  }
  if (lower.includes("cpa/roas conclusions are blocked")) {
    return "Nie wyciągam jeszcze wniosków o CPA/ROAS, dopóki mapowanie konwersji nie jest potwierdzone.";
  }
  if (lower.includes("public scan cannot prove container configuration")) {
    return "Publiczny skan nie pokazuje konfiguracji GTM, triggerów ani miejsc wysyłki eventów.";
  }
  if (lower.includes("public scan cannot prove key events")) {
    return "Publiczny skan nie potwierdza key events ani ustawień atrybucji w GA4.";
  }
  if (lower.includes("browser screenshot was not captured")) {
    return "Nie mam zrzutu ekranu z przeglądarki dla tej sesji.";
  }
  let text = clean
    .replace(/\bCustomer proof\b/gi, "Dowód zaufania")
    .replace(/\bsocial proof\b/gi, "dowód zaufania")
    .replace(/\bMeta description\b/gi, "opis w Google")
    .replace(/\bSERP\b/gi, "wynikach wyszukiwania")
    .replace(/\bCTA\b/g, "CTA")
    .replace(/\bCore Web Vitals\b/g, "Core Web Vitals")
    .replace(/\bconversion mapping\b/gi, "mapowanie konwersji")
    .replace(/\bconversion event mapping\b/gi, "mapowanie eventu konwersji")
    .replace(/\bbudget movement\b/gi, "zmianą budżetu")
    .replace(/\bSearch terms\b/gi, "Zapytania")
    .replace(/\bReview\b/gi, "Sprawdzić")
    .replace(/\bWebsite\b/gi, "Strona")
    .replace(/\bprimary event\b/gi, "główny event")
    .replace(/\bbusiness outcomes\b/gi, "wyniki biznesowe")
    .replace(/\breal lead or sale\b/gi, "realny lead albo sprzedaż");
  if (/^[A-Za-z0-9 /:().,'+-]+$/.test(text) && /add a clear.*promise|clear serp promise/i.test(text)) {
    return "Opis w Google powinien jasno mówić, co użytkownik dostanie po kliknięciu.";
  }
  return text;
}

function humanSlackObservation(item = {}) {
  const haystack = [
    item.id,
    item.area,
    item.source,
    item.section_label,
    item.group_title,
    item.title,
    item.label,
    item.claim,
    item.summary,
  ].filter(Boolean).join(" ").toLowerCase();
  if (/\bh1\b|headline|main heading|nag[lł][oó]wek/.test(haystack)) return "pierwszy nagłówek nie mówi jeszcze wystarczająco konkretnie, jaki efekt użytkownik dostanie";
  if (/meta description|serp/.test(haystack)) return "opis w Google nie mówi jeszcze wystarczająco jasno, dlaczego warto kliknąć";
  if (/google ads|search term|keyword|bidding|sitelink|campaign/.test(haystack)) return "warto najpierw sprawdzić jakość ruchu i kontekst kampanii";
  if (/meta ads|facebook|purchase|adset|ad set/.test(haystack)) return "widać dane reklamowe, ale sens konwersji nadal wymaga potwierdzenia";
  if (/tracking|gtm|ga4|pixel|tag|event|mapping|real event/.test(haystack)) return "pomiar konwersji trzeba potwierdzić, zanim oprzemy na nim decyzje budżetowe";
  if (/core web|cwv|speed|performance|pagespeed|pr[eę]dk/.test(haystack)) return "szybkość i stabilność strony mogą obniżać konwersję, szczególnie na mobile";
  if (/proof|testimonial|logo|case|trust|review|social proof|opini|dow[oó]d/.test(haystack)) return "dowód zaufania przy decyzji jest za mało konkretny";
  if (/cta|conversion path|form|lead capture|signup|checkout|conversion/.test(haystack) && !/mapping/.test(haystack)) return "ścieżka do kolejnego kroku wymaga jaśniejszego prowadzenia";
  return polishSlackText(item.title || item.label || item.claim || item.summary || item.outcome || item.group_title || "mam punkt do sprawdzenia");
}

function humanSlackNext(item = {}) {
  const raw = item.next || item.recommended_action || item.action || "";
  const haystack = [item.id, item.area, item.source, item.title, item.label, item.claim, raw].filter(Boolean).join(" ").toLowerCase();
  if (/\bh1\b|headline|main heading|add one clear benefit/.test(haystack)) return "dopisałbym jeden jasny benefit w pierwszym nagłówku, bez dokładania kolejnej warstwy tekstu";
  if (/concrete outcomes|logos|testimonial|proof/.test(haystack)) return "dodałbym konkretny wynik, logo albo krótki cytat blisko miejsca, gdzie użytkownik podejmuje decyzję";
  if (/clear.*next step|expected outcome|cta|conversion path/.test(haystack)) return "doprecyzowałbym, co stanie się po kliknięciu i jaki jest następny krok";
  if (/primary event|cpa|roas|mapping|conversion/.test(haystack)) return "najpierw potwierdziłbym, który event jest realnym leadem albo sprzedażą";
  if (/search terms|waste|intent|bids|budgets|google ads/.test(haystack)) return "przejrzałbym zapytania i oddzielił intencję zakupową od przypadkowego ruchu";
  if (/core web|cwv|speed|pagespeed/.test(haystack)) return "sprawdziłbym LCP/CLS i pierwszy widok na mobile, zanim uznamy to za problem kreatywny albo reklamowy";
  if (/meta description|serp/.test(haystack)) return "przepisałbym opis tak, żeby w wynikach Google było jasne: dla kogo jest strona i co dostaje po kliknięciu";
  return polishSlackText(raw);
}

function firstActionableTask(tasks = []) {
  return (tasks || []).find((task) => task.type !== "send_slack_update") || {};
}

function plainIssueTitle(audit = {}, tasks = []) {
  const task = firstActionableTask(tasks);
  return shortSlackText(
    task.title
      || audit.audit?.primary_blocker
      || audit.primary_blocker
      || "One important marketing issue needs attention.",
  );
}

function businessImpactForIssue(issue = "") {
  const text = String(issue || "").toLowerCase();
  if (/(tracking|conversion|ga4|gtm|pixel|tag|measurement|mapping)/.test(text)) {
    return "Nie widzimy jeszcze pewnie, które reklamy robią realne leady albo sprzedaż, więc budżet może iść w zły ruch.";
  }
  if (/(search term|keyword|query|negative)/.test(text)) {
    return "Reklamy mogą pokazywać się ludziom, którzy raczej nie zostaną klientami.";
  }
  if (/(spend|budget|roas|cpa|cost|campaign)/.test(text)) {
    return "Pieniądze mogą dalej iść w kampanie, które nie dowożą widocznego wyniku biznesowego.";
  }
  if (/(landing|page|form|cta|website)/.test(text)) {
    return "Ludzie po kliknięciu mogą nie dojść jasno do następnego kroku.";
  }
  if (/(creative|asset|ad copy|angle)/.test(text)) {
    return "Reklamy mogą nie tłumaczyć oferty wystarczająco jasno, żeby zamienić uwagę w popyt.";
  }
  return "To osłabia kolejną decyzję marketingową, dopóki tego nie sprawdzimy.";
}

function nextStepForIssue(issue = "", task = {}) {
  const action = Array.isArray(task.actions) && task.actions.length ? task.actions[0] : "";
  const text = `${issue} ${action}`.toLowerCase();
  if (/(tracking|conversion|ga4|gtm|pixel|tag|measurement|mapping)/.test(text)) {
    return "Najpierw przygotuję naprawę pomiaru i zapytam, zanim zmienię tracking.";
  }
  if (/(search term|keyword|query|negative)/.test(text)) {
    return "Przygotuję listę oczywistych wykluczeń i zapytam, zanim zmienię konto.";
  }
  if (/(spend|budget|roas|cpa|cost|campaign)/.test(text)) {
    return "Przygotuję zmianę kampanii albo budżetu i zapytam, zanim cokolwiek pójdzie live.";
  }
  if (/(landing|page|form|cta|website)/.test(text)) {
    return "Przygotuję poprawkę strony albo krótki brief i zapytam przed wdrożeniem.";
  }
  if (/(creative|asset|ad copy|angle)/.test(text)) {
    return "Przygotuję kolejny kierunek kreacji i zapytam przed startem.";
  }
  return action ? `Przygotuję to jako następny krok: ${shortSlackText(action, 120)}` : "Przygotuję następny krok i zapytam, zanim coś zmienię.";
}

const BOTTLENECK_FAMILY_COPY = {
  tracking_untrusted: {
    impact: "Nie widzimy jeszcze pewnie, które reklamy robią realne leady albo sprzedaż, więc budżet może iść w zły ruch.",
    action: "Najpierw przygotuję naprawę pomiaru i zapytam, zanim zmienię tracking.",
  },
  wasted_spend: {
    impact: "Reklamy mogą wydawać pieniądze na ludzi, którzy raczej nie zostaną klientami.",
    action: "Przygotuję sprzątanie przepalonego budżetu i zapytam, zanim zmienię konto.",
  },
  campaign_structure: {
    impact: "Pieniądze mogą dalej iść w kampanie, które nie dowożą widocznego wyniku biznesowego.",
    action: "Przygotuję zmianę kampanii i zapytam, zanim cokolwiek pójdzie live.",
  },
  landing_page: {
    impact: "Ludzie po kliknięciu mogą nie dojść jasno do następnego kroku.",
    action: "Przygotuję poprawkę strony albo krótki brief i zapytam przed wdrożeniem.",
  },
  creative: {
    impact: "Reklamy mogą nie tłumaczyć oferty wystarczająco jasno, żeby zamienić uwagę w popyt.",
    action: "Przygotuję kolejny kierunek kreacji i zapytam przed startem.",
  },
  missing_context: {
    impact: "Brakuje mi jednego faktu biznesowego, bez którego rekomendacja mogłaby być zbyt generyczna albo ryzykowna.",
    action: "Najpierw dopytam o brakujący kontekst, dopiero potem zarekomenduję zmianę na koncie.",
  },
  stable_account: {
    impact: "Na obecnych danych nie widzę pilnego blokera.",
    action: "Będę dalej pilnować tematu i odezwę się, kiedy pojawi się coś wartego decyzji.",
  },
};

function bottleneckFamilyFromText(text = "", area = "", source = "") {
  const haystack = `${text} ${area} ${source}`.toLowerCase();
  if (/(search term|search query|keyword|negative|irrelevant|waste|wasted|placement)/.test(haystack)) return "wasted_spend";
  if (/(tracking|conversion|measurement|mapping|gtm|ga4|pixel|tag|event|purchase|lead|signup|attribution)/.test(haystack)) return "tracking_untrusted";
  if (/(landing|page|form|cta|thank-you|website|conversion path|lead capture)/.test(haystack)) return "landing_page";
  if (/(creative|asset|ad copy|angle|fatigue|hook|image|video)/.test(haystack)) return "creative";
  if (/(context|persona|offer|pricing|market|business fact|company fact|missing data|missing proof|confirm)/.test(haystack)) return "missing_context";
  if (/(campaign|budget|bid|bidding|learning|spend|roas|cpa|ad set|objective|structure)/.test(haystack)) return "campaign_structure";
  if (area === "paid_performance") return "campaign_structure";
  if (["tracking", "conversion_mapping"].includes(area)) return "tracking_untrusted";
  if (["cta", "proof", "offer"].includes(area) || /website/i.test(source)) return "landing_page";
  return "missing_context";
}

function bottleneckSeverityValue(severity = "medium") {
  return { critical: 5, high: 4, medium: 3, low: 2 }[clampAuditSeverity(severity, "medium")] || 3;
}

function bottleneckConfidenceValue(confidence = "medium") {
  return { high: 1, medium: 0.75, low: 0.45 }[clampAuditConfidence(confidence, "medium")] || 0.75;
}

function bottleneckBusinessImpactValue(family = "missing_context") {
  return {
    tracking_untrusted: 5,
    wasted_spend: 4.7,
    campaign_structure: 4.1,
    landing_page: 3.7,
    creative: 3.3,
    missing_context: 3,
    stable_account: 1,
  }[family] || 3;
}

function bottleneckFixabilityValue(candidate = {}) {
  const task = candidate.task || {};
  const adapter = task.id || task.type ? taskExecutionAdapter(task) : null;
  const text = `${candidate.issue || ""} ${candidate.recommended_action || ""} ${task.type || ""}`.toLowerCase();
  if (adapter?.kind === "draft_only") return 4.2;
  if (adapter?.kind === "recurring_watch") return 3.2;
  if (adapter?.kind === "external_write_required") return 2.8;
  if (adapter?.kind === "connector_required") return 2.3;
  if (/(prepare|repair|fix|exclude|map|validate|draft)/.test(text)) return 3.6;
  if (/(connect|confirm|ask)/.test(text)) return 2.7;
  return 3;
}

function bottleneckSafetyValue(candidate = {}) {
  const task = candidate.task || {};
  const adapter = task.id || task.type ? taskExecutionAdapter(task) : null;
  if (candidate.family === "stable_account") return 1.2;
  if (adapter?.external_writes) return 0.65;
  if (candidate.family === "tracking_untrusted") return 0.95;
  if (candidate.family === "wasted_spend") return 0.9;
  if (candidate.family === "campaign_structure") return 0.8;
  return 1;
}

function bottleneckPriority(score = 0, severity = "medium") {
  if (severity === "critical" || score >= 70) return "critical";
  if (severity === "high" || score >= 45) return "high";
  if (score >= 20) return "medium";
  return "low";
}

function bottleneckExecutionMode(task = {}, family = "") {
  if (family === "stable_account") return "read_only";
  const adapter = task.id || task.type ? taskExecutionAdapter(task) : null;
  if (adapter?.external_writes) return "auto_execute_after_separate_approval";
  if (adapter?.kind === "draft_only") return "assisted_execute";
  if (adapter?.kind === "connector_required") return "manual_execute";
  if (adapter?.mode) return adapter.mode;
  return "assisted_execute";
}

function bottleneckRiskTier(task = {}, family = "") {
  const adapter = task.id || task.type ? taskExecutionAdapter(task) : null;
  if (family === "stable_account") return "T0";
  if (adapter?.external_writes) return "T4";
  return {
    tracking_untrusted: "T3",
    wasted_spend: "T2",
    campaign_structure: "T3",
    landing_page: "T1",
    creative: "T1",
    missing_context: "T1",
  }[family] || "T1";
}

function normalizeBottleneckEvidence(evidence = []) {
  return (evidence || [])
    .map((item) => {
      if (typeof item === "string") return { source: "Lumy", status: "observed", detail: shortSlackText(item, 180) };
      return {
        source: shortSlackText(item.source || "Lumy", 80),
        status: shortSlackText(item.status || "observed", 40),
        detail: shortSlackText(item.detail || item.text || item.claim || "", 180),
      };
    })
    .filter((item) => item.detail)
    .slice(0, 4);
}

function bottleneckRecommendedAction(input = {}, family = "missing_context", copy = BOTTLENECK_FAMILY_COPY.missing_context) {
  const action = input.recommended_action || input.next || input.action || "";
  if (!action) return copy.action || nextStepForIssue(input.issue || "", input.task || {});
  if (family === "tracking_untrusted" && /^(confirm|validate|map|check)\b/i.test(action)) return copy.action;
  return action;
}

function buildBottleneckCandidate(input = {}) {
  const issueText = input.issue || input.claim || input.title || "One important marketing issue needs attention.";
  const family = input.family || bottleneckFamilyFromText(
    `${issueText} ${input.recommended_action || ""}`,
    input.area || input.finding_area || "",
    input.source || "",
  );
  const severity = clampAuditSeverity(input.severity || input.risk, "medium");
  const confidence = clampAuditConfidence(input.confidence, input.source_type === "watch" ? "medium" : "medium");
  const partial = {
    family,
    issue: shortSlackText(issueText, 180),
    recommended_action: input.recommended_action || input.next || input.action || "",
    task: input.task || null,
  };
  const scoreInputs = {
    severity: bottleneckSeverityValue(severity),
    confidence: bottleneckConfidenceValue(confidence),
    business_impact: bottleneckBusinessImpactValue(family),
    fixability: bottleneckFixabilityValue(partial),
    safety: bottleneckSafetyValue(partial),
  };
  const score = Number(Object.values(scoreInputs).reduce((product, value) => product * value, 1).toFixed(2));
  const copy = BOTTLENECK_FAMILY_COPY[family] || BOTTLENECK_FAMILY_COPY.missing_context;
  return {
    family,
    trigger_type: family,
    priority: bottleneckPriority(score, severity),
    issue: partial.issue,
    observation: partial.issue,
    business_impact: input.business_impact || copy.impact || businessImpactForIssue(partial.issue),
    recommended_action: bottleneckRecommendedAction({ ...input, issue: partial.issue }, family, copy),
    approval_required: family !== "stable_account",
    risk_tier: bottleneckRiskTier(input.task || {}, family),
    execution_mode: bottleneckExecutionMode(input.task || {}, family),
    source: input.source || "",
    severity,
    confidence,
    evidence: normalizeBottleneckEvidence(input.evidence),
    score,
    score_inputs: scoreInputs,
    task_id: input.task?.id || "",
    check_id: input.check_id || "",
    source_type: input.source_type || "audit",
  };
}

function bottleneckCandidatesFromFindings(output = {}) {
  return (output.findings || []).map((finding) => buildBottleneckCandidate({
    issue: finding.claim,
    area: finding.area,
    severity: finding.severity,
    confidence: finding.confidence,
    recommended_action: finding.next,
    source: finding.evidence?.[0]?.source || "",
    evidence: finding.evidence || [],
    check_id: finding.id || "",
    source_type: "finding",
  }));
}

function bottleneckCandidatesFromTasks(tasks = []) {
  return (tasks || [])
    .filter((task) => !["send_slack_update", "recurring_watch"].includes(task.type))
    .map((task) => buildBottleneckCandidate({
      issue: task.title || task.outcome || task.why,
      area: task.finding_area,
      severity: task.risk || "medium",
      confidence: task.manual_review_required ? "medium" : "high",
      recommended_action: Array.isArray(task.actions) && task.actions.length ? task.actions[0] : task.outcome,
      source: task.source || "",
      evidence: [
        task.why ? { source: task.source || "Task", status: "observed", detail: task.why } : null,
        task.outcome ? { source: task.source || "Task", status: "planned", detail: task.outcome } : null,
      ].filter(Boolean),
      task,
      check_id: task.check_id || "",
      source_type: "task",
    }));
}

function bottleneckCandidatesFromChecks(checks = []) {
  return (checks || [])
    .filter((check) => check && check.title)
    .filter((check) => !(check.source === "slack" && check.severity === "low"))
    .map((check) => buildBottleneckCandidate({
      issue: check.title,
      severity: check.severity || "medium",
      confidence: check.confidence || "medium",
      recommended_action: check.next,
      source: check.source || "",
      evidence: [{ source: check.source || "watch", status: "observed", detail: check.detail || check.title }],
      source_type: "watch",
    }));
}

function stableBottleneck(audit = {}) {
  const issue = "Nie widzę teraz pilnego blokera.";
  return buildBottleneckCandidate({
    family: "stable_account",
    issue,
    severity: "low",
    confidence: "medium",
    source: audit.url || "Lumy",
    recommended_action: BOTTLENECK_FAMILY_COPY.stable_account.action,
    evidence: [{ source: "Lumy", status: "observed", detail: "No high-confidence candidate finding was selected." }],
    source_type: "stable",
  });
}

function operatorInsightForBottleneck(bottleneck = {}) {
  if (bottleneck.family === "tracking_untrusted") return "Nie ufam jeszcze decyzjom na bazie konwersji.";
  if (bottleneck.family === "missing_context" && /company facts|missing/i.test(bottleneck.issue || "")) {
    return "Rekomendacja będzie zbyt generyczna, dopóki nie potwierdzimy kontekstu biznesowego.";
  }
  return shortSlackText(bottleneck.issue || "Jedna rzecz w marketingu wymaga uwagi.", 160);
}

export function selectPrimaryBottleneck(audit = {}, options = {}) {
  const output = audit.audit || audit || {};
  const tasks = options.tasks || output.tasks || [];
  const candidates = [
    ...bottleneckCandidatesFromFindings(output),
    ...bottleneckCandidatesFromTasks(tasks),
    ...bottleneckCandidatesFromChecks(options.checks || []),
  ].filter((candidate) => candidate.issue && candidate.family !== "stable_account");
  const actionable = candidates
    .filter((candidate) => candidate.score >= 8)
    .sort((a, b) => {
      const scoreDelta = b.score - a.score;
      if (scoreDelta) return scoreDelta;
      return bottleneckSeverityValue(b.severity) - bottleneckSeverityValue(a.severity);
    });
  return actionable[0] || stableBottleneck(audit);
}

export function buildBottleneckSlackPayload(audit = {}, options = {}) {
  const bottleneck = selectPrimaryBottleneck(audit, options);
  const insight = operatorInsightForBottleneck(bottleneck);
  const clientLines = bottleneck.family === "stable_account"
    ? [
      "Mam pierwszy obraz.",
      "Nie widzę teraz pożaru.",
      bottleneck.recommended_action,
      lumyQueueDetailsLine(),
      lumySafetyLine(),
    ]
    : [
      `Mam jedną rzecz, którą warto ogarnąć teraz: ${insight}`,
      `Dlaczego: ${bottleneck.business_impact}`,
      `Dalej zrobiłbym tak: ${bottleneck.recommended_action}`,
      bottleneck.approval_required ? lumyApprovalLine() : "",
      lumyQueueDetailsLine(),
      lumySafetyLine(),
    ];
  const messageIdBase = `${audit.audit_id || "latest"}:${bottleneck.family}:${bottleneck.task_id || bottleneck.check_id || bottleneck.issue}`;
  return {
    bottleneck,
    client_message: clientLines.filter(Boolean).join("\n"),
    operator_payload: {
      message_id: `msg_${crypto.createHash("sha1").update(messageIdBase).digest("hex").slice(0, 12)}`,
      mode: "operator",
      trigger_type: bottleneck.trigger_type,
      priority: bottleneck.priority,
      account: audit.url || audit.audit_id || "latest",
      source: bottleneck.source,
      issue: bottleneck.issue,
      business_impact: bottleneck.business_impact,
      recommended_action: bottleneck.recommended_action,
      approval_required: bottleneck.approval_required,
      risk_tier: bottleneck.risk_tier,
      execution_mode: bottleneck.execution_mode,
      commands: ["approve latest", "reject latest", "edit latest: ...", "why", "status"],
      history_log_id: `hist_${bottleneck.task_id || bottleneck.check_id || bottleneck.family}`,
      score: bottleneck.score,
      score_inputs: bottleneck.score_inputs,
      evidence: bottleneck.evidence,
    },
  };
}

function bottleneckEvidenceSlackLines(bottleneck = {}) {
  const evidence = (bottleneck.evidence || []).filter((item) => item.detail).slice(0, 3);
  if (!evidence.length) {
    return ["- [BRAK DANYCH - do weryfikacji] Nie mam jeszcze twardego źródła, więc traktuję to jako hipotezę."];
  }
  return evidence.map((item) => {
    const source = polishSourceName(item.source || "Lumy");
    return `- ${source}: ${shortSlackText(polishSlackText(item.detail), 170)}`;
  });
}

function auditMissingProofSlackLines(audit = {}) {
  const output = audit.audit || audit || {};
  const sourceCoverageMissing = (output.source_coverage || [])
    .filter((source) => source.status && source.status !== "available")
    .map((source) => {
      const label = polishSourceName(source.label || source.source || source.id || "Źródło");
      const limitation = Array.isArray(source.limitations) ? source.limitations.find(Boolean) : "";
      const status = source.status === "partial"
        ? "dane są częściowe"
        : source.status === "not_visible"
          ? "nie widać tego w publicznym skanie"
          : source.status;
      return `${label}: ${limitation || source.reason || status}`;
    });
  return uniqueSlackItems([
    ...(output.missing_data || []),
    ...(audit.provider_evidence?.missing_fields || []),
    ...sourceCoverageMissing,
  ], 4);
}

function auditScorecardChecks(audit = {}) {
  const sections = audit.audit?.audit_scorecard?.sections || [];
  return sections.flatMap((section) => (section.groups || []).flatMap((group) => (group.checks || []).map((check) => ({
    ...check,
    section_id: section.id || "",
    section_label: section.label || section.source || section.id || "",
    group_id: group.id || "",
    group_title: group.title || group.label || group.id || "",
  }))));
}

function mockAdsHandoffProviderSet(audit = {}) {
  return new Set((audit.provider_evidence?.items || [])
    .filter((item) => item?.adapter === "mock_ads_handoff" || item?.source_type === "mock_handoff")
    .map((item) => item.provider)
    .filter((provider) => ["Google Ads", "Meta Ads"].includes(provider)));
}

function adsProviderLabelFromAuditItem(item = {}) {
  const haystack = [
    item.provider,
    item.source,
    item.section_id,
    item.section_label,
    item.group_id,
    item.group_title,
    item.id,
    item.check_id,
    item.title,
    item.label,
  ].filter(Boolean).join(" ").toLowerCase();
  if (/google[_ -]?ads|google ads/.test(haystack)) return "Google Ads";
  if (/meta[_ -]?ads|meta ads|facebook/.test(haystack)) return "Meta Ads";
  return "";
}

function isMockAdsHandoffAuditItem(item = {}, mockProviders = new Set()) {
  const provider = adsProviderLabelFromAuditItem(item);
  return Boolean(provider && mockProviders.has(provider));
}

function auditFindingsForTopic(audit = {}, topic = {}) {
  const terms = topic.terms || [];
  const sources = topic.sources || [];
  const areas = topic.areas || [];
  const checks = auditScorecardChecks(audit);
  const findings = audit.audit?.findings || [];
  const tasks = audit.audit?.tasks || [];
  const searchable = (item = {}) => [
    item.source,
    item.section_label,
    item.group_title,
    item.area,
    item.title,
    item.label,
    item.claim,
    item.summary,
    item.outcome,
    item.next,
    item.type,
  ].filter(Boolean).join(" ").toLowerCase();
  const sourceMatches = (item = {}) => !sources.length || sources.some((source) => searchable(item).includes(source.toLowerCase()));
  const areaMatches = (item = {}) => !areas.length || areas.includes(item.area) || areas.some((area) => searchable(item).includes(area.toLowerCase()));
  const termMatches = (item = {}) => !terms.length || terms.some((term) => searchable(item).includes(term.toLowerCase()));
  return [
    ...checks.filter((item) => sourceMatches(item) && (areaMatches(item) || termMatches(item))),
    ...findings.filter((item) => sourceMatches(item) && (areaMatches(item) || termMatches(item))),
    ...tasks.filter((item) => sourceMatches(item) && (areaMatches(item) || termMatches(item))),
  ]
    .filter((item) => !isMockAdsHandoffAuditItem(item, mockAdsHandoffProviderSet(audit)))
    .filter((item) => item.status !== "pass")
    .slice(0, 3);
}

function auditTopicLine(item = {}) {
  const source = item.source || item.section_label || "";
  const observation = humanSlackObservation(item);
  const next = humanSlackNext(item);
  return [
    `- ${source ? `${polishSourceName(source)}: ` : ""}${sentenceSlackText(observation, 150)}.`,
    next ? `  Dalej: ${sentenceSlackText(next, 165)}.` : "",
  ].filter(Boolean).join("\n");
}

function auditTopicThreadMessage(topic = {}, audit = {}) {
  const items = auditFindingsForTopic(audit, topic);
  const seen = new Set();
  const lines = items.length
    ? items.map(auditTopicLine).filter((line) => {
      const key = line.split("\n")[0].toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 2)
    : [`- [BRAK DANYCH - do weryfikacji] ${topic.empty}`];
  return [
    `*${topic.title}*`,
    ...lines,
  ].join("\n");
}

function mockAdsHandoffThreadMessage(audit = {}) {
  const providers = [...mockAdsHandoffProviderSet(audit)];
  if (!providers.length) return "";
  const title = providers.length === 2 ? "Google Ads / Meta Ads" : providers[0];
  const scope = providers.length === 2 ? "Google Ads i Meta Ads" : providers[0];
  return [
    `*${title}*`,
    `- W tej wersji MVP nie udaję wniosków z kont reklamowych. ${scope} działa teraz jako mock/handoff dla zespołu technicznego.`,
    "- Teraz sensownie pracuję na stronie, ścieżce konwersji i pomiarze. Realne dane reklamowe wrócą, kiedy connector będzie podpięty.",
  ].join("\n");
}

function conversionMappingStatusSlackLines(audit = {}) {
  const status = audit.audit?.conversion_mapping_status || buildConversionMappingStatus(audit);
  const candidate = status.candidate_event;
  const lines = [];
  if (candidate?.name) {
    const confidenceLine = candidate.confidence === "confirmed"
      ? "to mapowanie jest potwierdzone w kontekście audytu"
      : `traktuję to jako ${candidate.confidence === "high" ? "mocną hipotezę" : "hipotezę do potwierdzenia"}`;
    lines.push(`- Status pomiaru: główny event to ${candidate.name}; ${confidenceLine}.`);
  } else if (status.status !== "validated") {
    lines.push("- Status pomiaru: nie mam jeszcze jednego eventu, któremu mogę zaufać przy decyzjach budżetowych.");
  }
  if ((status.missing_proof || []).length) {
    lines.push(`- Do potwierdzenia: ${sentenceSlackText(polishSlackText(status.missing_proof[0]), 170)}.`);
  }
  if ((status.blocked_decisions || []).length) {
    lines.push("- Wstrzymuję wnioski o CPA/ROAS, skalowaniu i budżecie, dopóki ten event nie jest potwierdzony.");
  }
  return lines.slice(0, 3);
}

export function operatorThreadDetails(audit = {}) {
  const missingProof = auditMissingProofSlackLines(audit);
  const bottleneck = slackBottleneck(audit, audit.audit?.tasks || []);
  const mappingLines = conversionMappingStatusSlackLines(audit);
  const mockProviders = mockAdsHandoffProviderSet(audit);
  const baseTopics = [
    {
      title: "Komunikacja i dowód zaufania",
      sources: ["Website"],
      areas: ["proof", "offer", "trust", "copy"],
      terms: ["social proof", "testimonial", "case", "guarantee", "proof", "communication", "offer", "headline", "copy"],
      empty: "Nie widzę jeszcze twardego wniosku o proofie albo komunikacji z obecnych danych.",
    },
    {
      title: "Ścieżka konwersji",
      sources: ["Website"],
      areas: ["conversion", "conversion_path", "cro"],
      terms: ["conversion", "cta", "form", "checkout", "signup", "lead", "path"],
      empty: "Nie mam jeszcze wystarczająco mocnego sygnału o samej ścieżce konwersji.",
    },
    {
      title: "Tracking",
      sources: ["Website", "GTM", "GA4", "Analytics", "Meta Ads"],
      areas: ["tracking", "conversion_mapping"],
      terms: ["tracking", "measurement", "conversion mapping", "event", "pixel", "tag"],
      empty: "Tracking nadal wymaga potwierdzenia źródeł, zanim oprę na nim decyzje budżetowe.",
    },
  ];
  const adsTopics = [
    {
      title: "Google Ads",
      sources: ["Google Ads"],
      areas: ["paid_performance", "data_quality", "conversion_mapping"],
      terms: ["google ads", "search terms", "campaign", "spend", "clicks"],
      empty: "Google Ads jest czytelny przez Pipeboard, ale ten audyt nie wskazał osobnego punktu do rozpisania w tym wątku.",
    },
    {
      title: "Meta Ads",
      sources: ["Meta Ads"],
      areas: ["paid_performance", "data_quality", "conversion_mapping"],
      terms: ["meta ads", "facebook", "campaign", "purchase", "spend", "conversion"],
      empty: "Meta Ads jest czytelne przez Pipeboard, ale conversion mapping nadal ogranicza pewność rekomendacji.",
    },
  ];
  const topics = [
    ...baseTopics.map((topic) => auditTopicThreadMessage(topic, audit)),
    mockProviders.size
      ? mockAdsHandoffThreadMessage(audit)
      : adsTopics.map((topic) => auditTopicThreadMessage(topic, audit)),
  ].flat().filter(Boolean);
  const final = [
    "*Co zrobiłbym najpierw*",
    `- ${operatorInsightForBottleneck(bottleneck)}`,
    `- Dlaczego: ${bottleneck.business_impact}`,
    `- Następny bezpieczny krok: ${polishSlackText(bottleneck.recommended_action)}`,
    ...mappingLines,
    missingProof.length ? "- Czego jeszcze nie wiem na pewno:" : "",
    ...missingProof.map((item) => `  - ${item}`),
    "- Nie oceniam jeszcze CPA/ROAS ani skalowania, dopóki mapowanie konwersji nie jest potwierdzone.",
  ].filter(Boolean).join("\n");
  return [...topics, final];
}

export function whySlackMessage(audit = {}, options = {}) {
  const output = audit.audit || audit || {};
  const tasks = options.tasks || output.tasks || [];
  const bottleneck = selectPrimaryBottleneck(audit, { tasks, checks: options.checks || [] });
  const missingProof = auditMissingProofSlackLines(audit);
  return [
    "Jasne, pokazuję, dlaczego wybrałem właśnie ten temat.",
    `Dlaczego ten temat pierwszy: ${operatorInsightForBottleneck(bottleneck)}`,
    `Wpływ na decyzję: ${bottleneck.business_impact}`,
    "Na czym to opieram:",
    ...bottleneckEvidenceSlackLines(bottleneck),
    missingProof.length ? "Czego jeszcze nie wiem na pewno:" : "",
    ...missingProof.map((item) => `- ${item}`),
    `Najbezpieczniejszy następny krok: ${polishSlackText(bottleneck.recommended_action)}`,
    lumyQueueDetailsLine(),
    lumySafetyLine(),
  ].filter(Boolean).join("\n");
}

function gtmProposalCommandFor(proposal = {}) {
  const phrase = proposal.capability?.approval_phrase || "";
  if (phrase === "TAK_GTM_PUBLISH") return "approve gtm publish <version_id>";
  if (phrase === "TAK_GTM_DELETE") return "approve gtm delete latest";
  if (phrase === "TAK_GTM_WRITE") return "approve gtm write latest";
  return "";
}

export function buildGtmSlackOperatorPayload(proposal = {}, options = {}) {
  const publishStep = Boolean(proposal.capability?.publish_step);
  const command = gtmProposalCommandFor(proposal);
  const request = proposal.request || {};
  const scope = {
    account_id: request.accountId || options.account_id || "",
    container_id: request.containerId || options.container_id || "",
    workspace_id: request.workspaceId || options.workspace_id || "",
    target: request.entityId || "latest",
  };
  return {
    mode: "operator",
    surface: "marek_slack_only",
    platform: "GTM",
    proposal_status: proposal.status || "unknown",
    action: {
      resource: request.resource || "",
      operation: request.operation || "",
      summary: proposal.diff?.summary || "",
      risk_tier: proposal.capability?.risk_tier || "",
      execution_mode: proposal.capability?.execution_mode || "",
      approval_required: Boolean(proposal.capability?.approval_required),
      approval_phrase: proposal.capability?.approval_phrase || "",
      command,
    },
    approval_flow: {
      scope,
      write_allowed: true,
      publish_allowed: true,
      publish_is_separate_gate: true,
      steps: [
        {
          stage: "workspace_change",
          effect: "Create/update/revert/sync a GTM workspace draft only.",
          command: "approve gtm write latest",
          confirmation: "TAK_GTM_WRITE",
        },
        {
          stage: "verify_preview",
          effect: "Verify the draft through read-after-write and GTM Preview where possible.",
          command: "gtm status",
          confirmation: "",
        },
        {
          stage: "live_publish",
          effect: "Publish an already prepared container version to the live GTM container.",
          command: "approve gtm publish <version_id>",
          confirmation: "TAK_GTM_PUBLISH",
        },
      ],
    },
    guardrails: [
      "Slack messages go to Marek/operator workspace during MVP.",
      "Workspace writes and live publish are separate approval gates.",
      "A publish command must name a concrete version id before live release.",
      "No customer-facing Slack message is sent by this operator payload.",
    ],
    history_log_id: `hist_gtm_${request.operation || "action"}_${request.entityId || "latest"}`,
  };
}

export function gtmSlackApprovalMessage(proposal = {}, options = {}) {
  const payload = buildGtmSlackOperatorPayload(proposal, options);
  if (proposal.ok === false) {
    return [
      "GTM proposal is not ready.",
      proposal.errors?.length ? `Blocked: ${proposal.errors.join("; ")}` : "",
      "No GTM change was made.",
    ].filter(Boolean).join("\n");
  }
  return [
    "GTM action prepared for Marek approval.",
    `Change: ${payload.action.summary || "GTM action proposal"}`,
    `Risk: ${payload.action.risk_tier || "unknown"}`,
    payload.action.command ? `Approve workspace change: reply \`${payload.action.command}\`.` : "This action does not require a write approval.",
    payload.action.approval_phrase ? `Internal confirmation: \`${payload.action.approval_phrase}\`.` : "",
    payload.action.approval_phrase === "TAK_GTM_PUBLISH"
      ? "This is the live publish gate. It must reference a concrete container version."
      : "Publish is not bundled. After preview/version verification, use `approve gtm publish <version_id>`.",
    "No GTM change was made by this Slack message.",
  ].filter(Boolean).join("\n");
}

function slackBottleneck(audit = {}, tasks = []) {
  return buildBottleneckSlackPayload(audit, { tasks }).bottleneck;
}

function detailsSlackLink(audit = {}, req) {
  if (!audit.audit_id || !req) return "";
  return `Pełny zapis w panelu: ${implementationUrl(audit.audit_id, req)}`;
}

export function approvalSlackMessage(audit, req, tasks = []) {
  const sourceTasks = tasks.length ? tasks : (audit.audit?.tasks || []);
  const bottleneck = slackBottleneck(audit, sourceTasks);
  return [
    "Git, biorę pierwszy krok.",
    `Na tapecie: ${operatorInsightForBottleneck(bottleneck)}`,
    `Dlaczego to ważne: ${bottleneck.business_impact}`,
    `Dalej: ${bottleneck.recommended_action}`,
    lumyQueueLine(),
    lumySafetyLine(),
    detailsSlackLink(audit, req),
  ].filter(Boolean).join("\n");
}

export function operatorSlackMessage(event, context = {}) {
  const req = context.req || (context.baseUrl ? requestFromBaseUrl(context.baseUrl) : undefined);
  if (event === "slack_connected") {
    return [
      "Cześć, jestem Lumy, Twój wirtualny performance manager.",
      "Przejmuję temat reklam, a Ty zapnij pasy i się zrelaksuj.",
      "Będę pisać krótko: tylko kiedy coś ma znaczenie albo potrzebuję decyzji.",
      lumyHelpLine(),
      `${lumySafetyLine()} Zaczynamy? :)`,
    ].join("\n");
  }
  if (event === "plan_ready") {
    const audit = context.audit || {};
    const topics = auditConversationTopics(audit);
    return [
      `Sprawdziłem ${audit.url || "to konto"}.`,
      `Mam kilka wniosków odnośnie ${topics}.`,
      "Mam też rekomendacje i plan naprawczy ;)",
      "Szczegóły każdego punktu wrzuciłem w wątku, żeby nie robić ściany tekstu.",
      "Albo po prostu napisz, czego potrzebujesz - chętnie pomogę z czymkolwiek.",
      lumySafetyLine(),
    ].filter(Boolean).join("\n");
  }
  if (event === "plan_approved") {
    return approvalSlackMessage(context.audit || {}, req, context.tasks || []);
  }
  if (event === "needs_action") {
    const report = context.report || {};
    const bottleneck = selectPrimaryBottleneck({}, { checks: report.checks || [] });
    if (bottleneck.family === "stable_account") return buildBottleneckSlackPayload({}, { checks: [] }).client_message;
    return [
      `Mam jedną rzecz, którą warto teraz ogarnąć: ${operatorInsightForBottleneck(bottleneck)}`,
      `Dlaczego: ${bottleneck.business_impact}`,
      `Dalej zrobiłbym tak: ${bottleneck.recommended_action}`,
      lumyQueueDetailsLine(),
      lumySafetyLine(),
    ].filter(Boolean).join("\n");
  }
  return "";
}

function appendSlackTargetCandidate(candidates, channel, source) {
  const cleanChannel = String(channel || "").trim();
  if (!cleanChannel) return;
  if (candidates.some((candidate) => candidate.channel === cleanChannel)) return;
  candidates.push({ channel: cleanChannel, source });
}

export function pipedreamSlackTargetCandidates({ env = process.env, status = {}, auth = {} } = {}) {
  const candidates = [];
  appendSlackTargetCandidate(candidates, env.LUMY_PIPEDREAM_SLACK_CHANNEL_ID, "configured_channel");
  appendSlackTargetCandidate(candidates, status.external_id, "pipedream_external_id");
  appendSlackTargetCandidate(candidates, auth.user_id, "auth_user_id");
  return candidates;
}

function publicSlackAttempt(attempt = {}) {
  return {
    source: attempt.source || "unknown",
    ok: Boolean(attempt.ok),
    reason: attempt.reason || attempt.error || "",
  };
}

function logSlackNotificationResult(event, result = {}, tester = null) {
  const testerHash = tester?.id
    ? crypto.createHash("sha256").update(tester.id).digest("hex").slice(0, 12)
    : "";
  console.info(JSON.stringify({
    event: "lumy_slack_notification",
    notification_event: event,
    ok: Boolean(result.ok),
    provider: result.provider || "unknown",
    status: result.ok ? "sent" : "needs_attention",
    reason: result.ok ? "" : String(result.reason || result.error || "unknown").slice(0, 120),
    target_source: result.target_source || "",
    tester_hash: testerHash,
    attempts: Array.isArray(result.attempts) ? result.attempts.map(publicSlackAttempt).slice(0, 6) : [],
  }));
}

export function extractFirstUrlFromText(text) {
  const raw = String(text || "");
  const markdownMatch = raw.match(/\]\((https?:\/\/[^)\s]+)\)/i);
  if (markdownMatch) return markdownMatch[1];
  const plainMatch = raw.match(/https?:\/\/[^\s)]+/i);
  return plainMatch ? plainMatch[0].replace(/[.,;]+$/, "") : "";
}

function rawTextFromToolResult(payload) {
  if (!payload) return "";
  if (typeof payload === "string") return payload;
  if (typeof payload.raw === "string") return payload.raw;
  if (typeof payload.url === "string") return payload.url;
  if (typeof payload.authorization_url === "string") return payload.authorization_url;
  if (Array.isArray(payload.content)) {
    return payload.content.map((item) => item?.text || "").filter(Boolean).join("\n");
  }
  return JSON.stringify(payload);
}

export function connectorConnectedReturnUrl(req, provider, status = "connected") {
  const url = new URL(publicBaseUrl(req));
  if (provider === "slack") {
    url.searchParams.set("slack", status);
  } else {
    url.searchParams.set("ads", `${provider}_${status}`);
  }
  if (status !== "connected") url.hash = "connect";
  return url.toString();
}

function cleanConnectorString(value, fallback = "") {
  const raw = value ?? fallback;
  return String(raw || "").trim();
}

function pipeboardConnectUrl(env = process.env) {
  return cleanConnectorString(env.LUMY_PIPEBOARD_CONNECT_URL || env.PIPEBOARD_CONNECT_URL || "https://mcp.pipeboard.co/auth/signin");
}

export function managedConnectorActionPayload(provider, {
  authProvider,
  source,
  configured,
  message,
  connectUrl = "",
  returnPath = "",
  writePolicy = "read_only_mcp_no_external_writes",
} = {}) {
  return {
    ok: Boolean(configured),
    provider,
    status: configured ? "configured_externally" : "configuration_required",
    auth_provider: authProvider,
    source,
    message,
    action_label: configured ? "Open external connector" : "Connector setup needed",
    external_url: configured ? cleanConnectorString(connectUrl) : "",
    return_path: returnPath,
    write_policy: writePolicy,
  };
}

async function startPipedreamConnectorOAuth(req, res, provider, wantsJson) {
  const tester = ensureTesterContext(req, res);
  const client = createPipedreamConnectClient(process.env);
  if (!client) throw httpError(503, "Pipedream Connect is not configured.");
  const appSlug = pipedreamAppSlugForProvider(provider, process.env);
  if (!appSlug) {
    throw httpError(
      501,
      provider === "meta"
        ? "Pipedream Meta Ads app slug is not configured. Set LUMY_PIPEDREAM_META_APP_SLUG after confirming the Meta Marketing API app/custom adapter."
        : "Pipedream app slug is not configured for this provider.",
    );
  }

  const result = await client.createConnectLink(provider, {
    externalUserId: tester.external_user_id,
    successRedirectUri: connectorConnectedReturnUrl(req, provider, "connected"),
    errorRedirectUri: connectorConnectedReturnUrl(req, provider, "error"),
  });

  if (wantsJson) {
    jsonResponse(res, 200, {
      ok: true,
      provider,
      auth_provider: "pipedream",
      status: "authorization_required",
      app_slug: result.app_slug,
      tester,
      authorization_url: result.authorization_url,
    });
    return;
  }
  redirectResponse(res, result.authorization_url);
}

function metaRedirectUri(req) {
  if (process.env.LUMY_META_REDIRECT_URI) return process.env.LUMY_META_REDIRECT_URI;
  return `${publicBaseUrl(req)}/api/meta/callback`;
}

async function startMetaOAuth(req, res, wantsJson) {
  const tester = ensureTesterContext(req, res);
  if (!hasMetaOAuthConfig(process.env)) {
    throw httpError(503, "Meta OAuth is not configured yet. Add LUMY_META_APP_ID and LUMY_META_APP_SECRET on the server.");
  }
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const state = crypto.randomUUID();
  await saveMetaOAuthState(state, tester, requestUrl.searchParams.get("return_to") || "/");
  const authorizationUrl = buildMetaOAuthUrl({
    state,
    redirectUri: metaRedirectUri(req),
    env: process.env,
  });
  if (wantsJson) {
    jsonResponse(res, 200, {
      ok: true,
      provider: "meta",
      auth_provider: "meta_oauth",
      status: "authorization_required",
      tester,
      authorization_url: authorizationUrl,
    });
    return;
  }
  redirectResponse(res, authorizationUrl);
}

async function startConnectorOAuth(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const provider = String(requestUrl.searchParams.get("provider") || "").toLowerCase();
  const wantsJson = requestUrl.searchParams.get("mode") === "json"
    || String(req.headers.accept || "").includes("application/json");
  if (!["google", "meta", "slack"].includes(provider)) throw httpError(400, "Unsupported connector provider.");
  const authProvider = activeConnectorAuthProvider(req, provider);
  if (["google", "meta"].includes(provider) && authProvider === "mock") {
    const payload = mockConnectorActionPayload(provider);
    if (wantsJson) {
      jsonResponse(res, 200, payload);
      return;
    }
    redirectResponse(res, payload.return_path);
    return;
  }
  if (provider === "meta" && authProvider === "meta_oauth") {
    await startMetaOAuth(req, res, wantsJson);
    return;
  }
  if (provider === "slack" && authProvider === "slack_oauth") {
    await startSlackOAuth(req, res, wantsJson);
    return;
  }
  if (authProvider === "pipedream") {
    await startPipedreamConnectorOAuth(req, res, provider, wantsJson);
    return;
  }
  if (provider === "google" && authProvider === "pipeboard") {
    const status = pipeboardGoogleStatus(process.env);
    const payload = managedConnectorActionPayload(provider, {
      authProvider: "pipeboard",
      source: "pipeboard_mcp",
      configured: status.configured,
      message: status.configured
        ? "Google Ads jest ogarniany przez Pipeboard. Otworzę Pipeboard - tam podepnij albo wybierz konto, a potem wróć do Lumy i odśwież status."
        : "Configure LUMY_PIPEBOARD_MCP_API_TOKEN after connecting Google Ads in Pipeboard.",
      connectUrl: pipeboardConnectUrl(process.env),
      returnPath: "/?ads=google_connected",
    });
    if (wantsJson) {
      jsonResponse(res, status.configured ? 200 : 503, payload);
      return;
    }
    redirectResponse(res, payload.external_url || payload.return_path);
    return;
  }
  if (provider === "meta" && authProvider === "pipeboard") {
    const status = pipeboardMetaStatus(process.env);
    const payload = managedConnectorActionPayload(provider, {
      authProvider: "pipeboard",
      source: "pipeboard_mcp",
      configured: status.configured,
      message: status.configured
        ? "Meta Ads jest ogarniane przez Pipeboard. Otworzę Pipeboard - tam podepnij albo wybierz konto, a potem wróć do Lumy i odśwież status."
        : "Configure LUMY_PIPEBOARD_MCP_API_TOKEN after connecting Meta Ads in Pipeboard.",
      connectUrl: pipeboardConnectUrl(process.env),
      returnPath: "/?ads=meta_connected",
    });
    if (wantsJson) {
      jsonResponse(res, status.configured ? 200 : 503, payload);
      return;
    }
    redirectResponse(res, payload.external_url || payload.return_path);
    return;
  }
  if (provider === "meta" && authProvider === "adweave") {
    const status = adweaveMetaStatus(process.env);
    const payload = {
      ok: status.configured,
      provider,
      status: status.configured ? "configured_externally" : "configuration_required",
      auth_provider: "adweave",
      source: "adweave_mcp",
      message: status.configured
        ? "Meta Ads is managed in AdWeave. Use the readiness status to confirm the connected Meta account."
        : "Configure LUMY_ADWEAVE_MCP_API_TOKEN after connecting Meta Ads in AdWeave.",
      return_path: "/?ads=meta_connected",
      write_policy: "read_only_mcp_no_external_writes",
    };
    if (wantsJson) {
      jsonResponse(res, status.configured ? 200 : 503, payload);
      return;
    }
    redirectResponse(res, payload.return_path);
    return;
  }
  if (!["google", "meta"].includes(provider)) throw httpError(400, "Flyweel connector fallback supports ads providers only.");

  const client = createFlyweelBridgeClient(process.env);
  if (!client?.connectAdPlatform) throw httpError(503, "Flyweel OAuth handoff is not configured.");

  const result = await client.connectAdPlatform(provider, "adlume-vision-mvp");
  const text = rawTextFromToolResult(result);
  const url = extractFirstUrlFromText(text);
  if (url) {
    if (wantsJson) {
      jsonResponse(res, 200, { ok: true, provider, status: "authorization_required", authorization_url: url });
      return;
    }
    redirectResponse(res, url);
    return;
  }
  if (/already connected/i.test(text)) {
    const returnPath = `/?ads=${encodeURIComponent(`${provider}_connected`)}`;
    if (wantsJson) {
      jsonResponse(res, 200, { ok: true, provider, status: "already_connected", return_path: returnPath });
      return;
    }
    redirectResponse(res, returnPath);
    return;
  }
  throw httpError(502, "Flyweel did not return an authorization URL.");
}

async function finishMetaOAuth(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const error = requestUrl.searchParams.get("error");
  if (error) throw new Error(`Meta OAuth error: ${error}`);
  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const expected = await readMetaOAuthState(state);
  if (!code || !state || !expected?.tester_id || expected.state !== state) {
    throw new Error("Meta OAuth callback is missing or has invalid state.");
  }

  const token = await exchangeMetaCode({
    code,
    redirectUri: metaRedirectUri(req),
    env: process.env,
  });
  const [user, rawAccounts] = await Promise.all([
    fetchMetaUser(token.access_token, process.env),
    fetchMetaAdAccounts(token.access_token, process.env),
  ]);
  const accounts = rawAccounts.map((account) => ({
    id: account.id || "",
    account_id: account.account_id || "",
    name: account.name || "",
    currency: account.currency || "",
    account_status: Number.isFinite(Number(account.account_status)) ? Number(account.account_status) : null,
    timezone_name: account.timezone_name || "",
    business_name: account.business?.name || "",
  })).filter((account) => account.id || account.account_id);
  const selected = chooseMetaAdAccount(accounts, process.env.LUMY_META_DEFAULT_ACCOUNT_ID);
  if (!selected) throw new Error("Meta connected, but no ad account was available for this user.");
  const expiresIn = Number(token.expires_in);
  await saveMetaConnection(expected.tester_id, {
    connected_at: nowIso(),
    auth_provider: "meta_oauth",
    access_token: token.access_token,
    token_type: token.token_type || "bearer",
    token_source: token.source,
    expires_at: Number.isFinite(expiresIn) ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    user: { id: user.id || "", name: user.name || "" },
    accounts,
    selected_account: selected,
    scopes: metaOAuthStatus(process.env).scopes,
  });
  await deleteMetaOAuthState(state);
  redirectResponse(res, addAdsConnectedSignal("meta", expected.return_to || "/"));
}

function slackPostBody(channel, text, options = {}) {
  return {
    channel,
    text,
    ...(options.thread_ts ? { thread_ts: options.thread_ts } : {}),
  };
}

async function sendPipedreamSlackPost(client, tester, accountId, candidate, text, options = {}) {
  try {
    const payload = await client.proxyRequest({
      externalUserId: tester.external_user_id,
      accountId,
      url: "https://slack.com/api/chat.postMessage",
      method: "POST",
      body: slackPostBody(candidate.channel, text, options),
    });
    const slackPayload = payload?.data && typeof payload.data === "object" ? payload.data : payload;
    if (slackPayload?.ok === false) {
      return {
        ok: false,
        provider: "pipedream",
        source: candidate.source,
        reason: slackPayload.error || "Slack API rejected the message.",
      };
    }
    return {
      ok: true,
      provider: "pipedream",
      target_source: candidate.source,
      target: candidate.channel,
      channel: slackPayload?.channel || candidate.channel,
      ts: slackPayload?.ts || "",
    };
  } catch (error) {
    return {
      ok: false,
      provider: "pipedream",
      source: candidate.source,
      reason: String(error.message || error).slice(0, 180),
    };
  }
}

async function postPipedreamSlackMessage(text, req, knownStatus = null, options = {}) {
  if (!req) return { ok: false, reason: "No tester request context for Pipedream Slack." };
  const tester = ensureTesterContext(req, null);
  const status = knownStatus || await pipedreamConnectorReadiness("slack", tester);
  if (!status.connected || !status.account_id) {
    return { ok: false, reason: "Slack is not connected for this tester." };
  }
  const client = createPipedreamConnectClient(process.env);
  if (!client?.proxyRequest) return { ok: false, reason: "Pipedream Connect proxy is not configured." };
  const attempts = [];
  let auth = {};
  try {
    if (!process.env.LUMY_PIPEDREAM_SLACK_CHANNEL_ID) {
      auth = await client.proxyRequest({
        externalUserId: tester.external_user_id,
        accountId: status.account_id,
        url: "https://slack.com/api/auth.test",
        method: "POST",
        body: {},
      });
    }
  } catch (error) {
    attempts.push({ source: "auth.test", ok: false, reason: String(error.message || error).slice(0, 180) });
  }

  const candidates = pipedreamSlackTargetCandidates({ env: process.env, status, auth });
  if (options.channel) candidates.unshift({ channel: options.channel, source: "thread_channel" });
  for (const candidate of candidates) {
    const result = await sendPipedreamSlackPost(client, tester, status.account_id, candidate, text, options);
    attempts.push(result.ok ? { source: candidate.source, ok: true } : result);
    if (result.ok) return { ...result, attempts };
  }

  if (auth?.user_id) {
    try {
      const dm = await client.proxyRequest({
        externalUserId: tester.external_user_id,
        accountId: status.account_id,
        url: "https://slack.com/api/conversations.open",
        method: "POST",
        body: { users: auth.user_id },
      });
      const dmChannel = dm?.channel?.id || dm?.data?.channel?.id || "";
      if (dmChannel) {
        const result = await sendPipedreamSlackPost(
          client,
          tester,
          status.account_id,
          { channel: dmChannel, source: "opened_dm" },
          text,
          options,
        );
        attempts.push(result.ok ? { source: "opened_dm", ok: true } : result);
        if (result.ok) return { ...result, attempts };
      }
    } catch (error) {
      attempts.push({ source: "opened_dm", ok: false, reason: String(error.message || error).slice(0, 180) });
    }
  }

  return {
    ok: false,
    provider: "pipedream",
    reason: attempts.find((attempt) => attempt.reason)?.reason || "Slack account is connected, but no working DM or channel target is available.",
    attempts,
  };
}

async function postSlackMessage(text, req = null, knownPipedreamStatus = null, options = {}) {
  if (req && selfServiceConnectEnabled(req, "slack")) {
    return postPipedreamSlackMessage(text, req, knownPipedreamStatus, options);
  }
  const tester = req ? ensureTesterContext(req, null) : null;
  const installation = await readSlackInstallation(tester?.id);
  const token = installation?.access_token || process.env.SLACK_BOT_TOKEN;
  const target = options.channel || slackMessageTarget(installation, process.env, { allowGlobalChannel: !tester });
  if (!token || !target) {
    return { ok: false, skipped: true, reason: "Slack is not connected yet." };
  }
  const channel = options.channel || await resolveSlackPostChannel(token, target);
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(slackPostBody(channel, text, options)),
  });
  return response.json();
}

async function notifyConnectorConnected(body = {}, req = null) {
  const provider = String(body.provider || "").toLowerCase();
  if (provider !== "slack") {
    return { ok: true, provider, notification: { status: "not_needed" } };
  }
  const tester = req ? ensureTesterContext(req, null) : null;
  let slackStatus = null;
  if (tester && selfServiceConnectEnabled(req, "slack")) {
    slackStatus = await pipedreamConnectorReadiness("slack", tester);
  } else if (tester) {
    slackStatus = await slackStatusForTester(tester);
  }
  if (tester) {
    const notificationState = await readSlackNotificationState(tester.id);
    if (
      notificationState?.connected_welcome?.sent_at
      && notificationState.connected_welcome.account_id
      && notificationState.connected_welcome.account_id === slackStatus.account_id
    ) {
      const alreadySent = { ok: true, provider, notification: { status: "already_sent" } };
      logSlackNotificationResult("slack_connected", { ok: true, provider: slackStatus.auth_provider || "slack_oauth", target_source: "already_sent" }, tester);
      return alreadySent;
    }
  }
  let slackResult = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 850 * attempt));
    slackResult = await postSlackMessage(operatorSlackMessage("slack_connected"), req, slackStatus);
    if (slackResult.ok) break;
    if (tester && selfServiceConnectEnabled(req, "slack")) {
      slackStatus = await pipedreamConnectorReadiness("slack", tester);
    }
  }
  if (tester && slackResult?.ok) {
    await saveSlackNotificationState(tester.id, {
      connected_welcome: {
        sent_at: nowIso(),
        account_id: slackStatus?.account_id || "",
        target_source: slackResult.target_source || "native_slack",
      },
    });
  }
  logSlackNotificationResult("slack_connected", slackResult || { ok: false, reason: "Slack message not sent." }, tester);
  return {
    ok: Boolean(slackResult.ok),
    provider,
    notification: slackResult.ok
      ? { status: "sent" }
      : { status: "needs_attention", reason: slackResult.reason || slackResult.error || "Slack message not sent." },
  };
}

export function slackMessageTarget(installation = {}, env = process.env, options = {}) {
  const installationTarget = installation?.default_channel_id
    || installation?.incoming_webhook?.channel_id
    || installation?.authed_user?.id
    || installation?.authed_user_id
    || "";
  if (installationTarget) return installationTarget;
  return options.allowGlobalChannel === false ? "" : env.SLACK_CHANNEL_ID || "";
}

async function resolveSlackPostChannel(token, target) {
  if (!/^U[A-Z0-9]+$/i.test(String(target || ""))) return target;
  try {
    const response = await fetch("https://slack.com/api/conversations.open", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ users: target, return_im: false }),
    });
    const payload = await response.json();
    if (payload.ok && payload.channel?.id) return payload.channel.id;
    console.warn("Slack DM open failed:", payload.error || "unknown_error");
  } catch (error) {
    console.warn("Slack DM open failed:", error.message);
  }
  return target;
}

async function postSlackMessageToChannel(text, channel, teamId = "", options = {}) {
  const installation = await readSlackInstallationForTeam(teamId);
  const token = installation?.access_token || process.env.SLACK_BOT_TOKEN;
  if (!token || !channel) {
    return { ok: false, skipped: true, reason: "Slack is not connected yet." };
  }
  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(slackPostBody(channel, text, options)),
  });
  return response.json();
}

async function fetchLatestSlackThreadReply(event = {}, teamId = "") {
  const channel = event.channel || event.message?.channel || "";
  const threadTs = event.message?.thread_ts || event.message?.ts || event.thread_ts || "";
  if (!channel || !threadTs) return null;
  const installation = await readSlackInstallationForTeam(teamId);
  const token = installation?.access_token || process.env.SLACK_BOT_TOKEN;
  if (!token) return null;
  const url = new URL("https://slack.com/api/conversations.replies");
  url.searchParams.set("channel", channel);
  url.searchParams.set("ts", threadTs);
  url.searchParams.set("limit", "20");
  const response = await fetch(url, {
    headers: { "Authorization": `Bearer ${token}` },
  });
  const payload = await response.json().catch(() => ({}));
  if (!payload.ok) {
    console.warn("Slack thread replies fetch failed:", payload.error || "unknown_error");
    return null;
  }
  const latestReplyTs = String(event.message?.latest_reply || event.latest_reply || "").trim();
  const candidates = (payload.messages || [])
    .filter((item) => item?.ts && item.ts !== threadTs)
    .filter((item) => !item.bot_id && item.subtype !== "bot_message" && !item.hidden)
    .filter((item) => String(item.text || "").trim());
  const reply = (latestReplyTs && candidates.find((item) => item.ts === latestReplyTs))
    || candidates.at(-1);
  if (!reply) return null;
  return {
    channel,
    team_id: teamId || event.team || "",
    text: String(reply.text || "").trim(),
    thread_ts: threadTs,
    ts: reply.ts,
    user: reply.user || "",
    source: "thread_reply_lookup",
  };
}

export async function normalizeSlackTextEvent(event = {}, teamId = "", options = {}) {
  if (!event) return null;
  const eventTeamId = teamId || event.team || "";
  if (event.subtype === "message_replied") {
    const fetchThreadReply = options.fetchThreadReply || fetchLatestSlackThreadReply;
    return fetchThreadReply(event, eventTeamId);
  }
  if (event.bot_id || event.subtype === "bot_message" || event.hidden) return null;
  const text = String(event.text || "").trim();
  if (!text) return null;
  const threadTs = event.thread_ts && event.thread_ts !== event.ts ? event.thread_ts : "";
  return {
    channel: event.channel || "",
    team_id: eventTeamId,
    text,
    thread_ts: threadTs,
    ts: event.ts || event.event_ts || "",
    user: event.user || "",
    source: "message_event",
  };
}

function rememberRecentSlackMessage(message = {}) {
  const ts = message.ts || message.event_ts || "";
  const fallback = crypto.createHash("sha1").update([
    message.channel || "",
    message.thread_ts || "",
    message.user || "",
    message.text || "",
  ].join(":")).digest("hex");
  const key = [message.channel || "", ts || fallback].join(":");
  if (RECENT_SLACK_MESSAGE_SET.has(key)) return false;
  RECENT_SLACK_MESSAGE_SET.add(key);
  RECENT_SLACK_MESSAGE_KEYS.push(key);
  while (RECENT_SLACK_MESSAGE_KEYS.length > RECENT_SLACK_MESSAGE_LIMIT) {
    const oldKey = RECENT_SLACK_MESSAGE_KEYS.shift();
    RECENT_SLACK_MESSAGE_SET.delete(oldKey);
  }
  return true;
}

function slackThreadPostOptions(message = {}) {
  return message.thread_ts ? { thread_ts: message.thread_ts } : {};
}

async function postSlackReplyToMessage(message = {}, text = "") {
  return postSlackMessageToChannel(text, message.channel, message.team_id || "", slackThreadPostOptions(message));
}

async function postPlanReadySlackNotification(audit, options = {}) {
  const text = operatorSlackMessage("plan_ready", {
    audit,
    req: options.req,
    baseUrl: options.baseUrl,
  });
  const main = options.channel
    ? await postSlackMessageToChannel(text, options.channel, options.teamId || "")
    : await postSlackMessage(text, options.req);
  const channel = main?.channel || options.channel || main?.target || "";
  const threadTs = main?.ts || "";
  const threadReplies = [];
  const detailMessages = operatorThreadDetails(audit);
  if (main?.ok && channel && threadTs) {
    for (const reply of detailMessages) {
      const result = options.channel
        ? await postSlackMessageToChannel(reply, channel, options.teamId || "", { thread_ts: threadTs })
        : await postSlackMessage(reply, options.req, null, { channel, thread_ts: threadTs });
      threadReplies.push({
        ok: Boolean(result?.ok),
        channel: result?.channel || channel,
        ts: result?.ts || "",
        error: result?.error || result?.reason || "",
      });
    }
  }
  return {
    ...main,
    thread_replies: {
      attempted: Boolean(main?.ok && channel && threadTs),
      sent: threadReplies.filter((reply) => reply.ok).length,
      total: detailMessages.length,
      failed: threadReplies.filter((reply) => !reply.ok).length,
    },
  };
}

function verifySlackSignature(req, rawBody) {
  if (!process.env.SLACK_SIGNING_SECRET) {
    return process.env.NODE_ENV !== "production";
  }
  const timestamp = req.headers["x-slack-request-timestamp"];
  const signature = req.headers["x-slack-signature"];
  if (!timestamp || !signature) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) return false;
  const base = `v0:${timestamp}:${rawBody}`;
  const expected = `v0=${crypto.createHmac("sha256", process.env.SLACK_SIGNING_SECRET).update(base).digest("hex")}`;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
  } catch {
    return false;
  }
}

export function extractUrlFromSlackText(text) {
  const source = String(text || "");
  const slackLink = source.match(/<((?:https?:\/\/)[^|>\s]+)(?:\|[^>]*)?>/i);
  if (slackLink?.[1]) return slackLink[1];
  const plainUrl = source.match(/https?:\/\/[^\s<>|]+/i)?.[0] || "";
  return plainUrl.replace(/[),.;!?]+$/g, "");
}

export function parseSlackApprovalCommand(text) {
  const source = String(text || "").trim();
  const natural = normalizedSlackCommandText(source)
    .replace(/[,;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^(dawaj|lecimy|lecmy|dzialaj|rob|zaczynamy|przygotuj|przygotuj plan|przygotuj nastepny krok|mozesz dzialac|mozesz robic|brzmi dobrze|brzmi to dobrze|git dzialaj|ok dzialaj|okej dzialaj|jasne dzialaj|dobra dzialaj|dobra lecimy|dobra lecmy|ok dawaj|okej dawaj|jasne dawaj)$/.test(natural)) {
    return { audit_id: "", latest: true };
  }
  const match = source.match(/^(approve|approved|accept|akceptuj|zaakceptuj)(?:\s+plan)?(?:\s+(.+))?$/i);
  if (!match) return null;
  const target = String(match[2] || "").trim();
  if (!target || /^(latest|last|ostatni|ostatnia)$/i.test(target)) {
    return { audit_id: "", latest: true };
  }
  const auditId = target.split(/\s+/)[0] || "";
  const normalized = normalizeAuditId(auditId);
  return normalized.error ? { audit_id: "", latest: false, error: normalized.error } : { audit_id: normalized.audit_id, latest: false };
}

export function parseSlackWhyCommand(text) {
  const source = normalizedSlackCommandText(text);
  const match = source.match(/^(dlaczego to wazne|dlaczego to pierwsze|czemu to pierwsze|dlaczego tak|czemu tak|skad to wiesz|pokaz dowody|why|dlaczego|czemu|dowody|evidence)(?:\s+(.+))?$/i);
  if (!match) return null;
  return { action: "why", target: String(match[2] || "latest").trim() || "latest" };
}

export function parseSlackTaskCommand(text) {
  const source = String(text || "").trim();
  const normalizedSource = normalizedSlackCommandText(source);
  if (/^(status|tasks|task status|queue|kolejka|status zadan|pokaz status|co masz w kolejce|pokaz kolejke|pokaz drobnice|co to znaczy drobnica|drobnica|status drobnicy|co jest w kolejce|co masz do zrobienia|co masz na tapecie|co masz teraz na tapecie|nad czym pracujesz|nad czym teraz pracujesz|czym sie zajmujesz|czym sie teraz zajmujesz|co teraz robisz)$/i.test(normalizedSource)) {
    return { action: "status" };
  }
  if (/^(check|watch|run watch|sprawdz|sprawdz jeszcze raz|sprawdz status|anomaly check)$/i.test(normalizedSource)) {
    return { action: "watch" };
  }

  const naturalTask = normalizedSource.match(/^(dawaj|rusz|rob|zrob|startuj|zacznij)\s+(?:punkt\s+|task\s+|zadanie\s+)?([a-z0-9_-]+)$/i);
  if (naturalTask) {
    return { action: "approve", task_ref: String(naturalTask[2] || "").trim() };
  }

  const match = source.match(/^(approve|accept|akceptuj|zaakceptuj|start|block|blocked|zablokuj|done|finish|gotowe|ukoncz|reset)\s+(?:task|step|zadanie)?\s*([a-z0-9_-]+)?/i);
  if (!match) return null;
  const verb = match[1].toLowerCase();
  const ref = String(match[2] || "").trim();
  const action = {
    accept: "approve",
    akceptuj: "approve",
    zaakceptuj: "approve",
    blocked: "block",
    zablokuj: "block",
    finish: "done",
    gotowe: "done",
    ukoncz: "done",
  }[verb] || verb;
  if (action === "approve" && /^(latest|last|plan|ostatni|ostatnia)$/i.test(ref)) return null;
  if (!TASK_ACTIONS.has(action)) return { action: "", task_ref: ref, error: "Task action is invalid." };
  if (!ref) return { action, task_ref: "", error: "Task id is required. Use `approve task 01`, `block task 02`, or `done task 01`." };
  return { action, task_ref: ref };
}

export function parseSlackGtmCommand(text) {
  const source = String(text || "").trim();
  if (/^(gtm\s+status|status\s+gtm)$/i.test(source)) {
    return { scope: "gtm", action: "status" };
  }
  if (/^(gtm\s+why|why\s+gtm)(?:\s+(.+))?$/i.test(source)) {
    return { scope: "gtm", action: "why", target: source.split(/\s+/).slice(2).join(" ") || "latest" };
  }
  const prepare = source.match(/^(?:gtm\s+prepare|prepare\s+gtm)(?:\s+(.+))?$/i);
  if (prepare) {
    return { scope: "gtm", action: "prepare", target: String(prepare[1] || "latest").trim() };
  }
  const reject = source.match(/^(?:reject|odrzuc)\s+gtm(?:\s+(.+))?$/i);
  if (reject) {
    return { scope: "gtm", action: "reject", target: String(reject[1] || "latest").trim() };
  }
  const approval = source.match(/^(approve|approved|accept|akceptuj|zaakceptuj)\s+gtm\s+(write|change|delete|remove|publish|opublikuj)(?:\s+(.+))?$/i);
  if (!approval) return null;
  const verb = approval[2].toLowerCase();
  const rawTarget = String(approval[3] || "").trim();
  const action = {
    change: "approve_write",
    write: "approve_write",
    delete: "approve_delete",
    remove: "approve_delete",
    publish: "approve_publish",
    opublikuj: "approve_publish",
  }[verb] || "";
  if (!GTM_SLACK_COMMAND_ACTIONS.has(action)) {
    return { scope: "gtm", action: "", target: rawTarget, error: "GTM action is invalid." };
  }
  if (action === "approve_publish" && (!rawTarget || /^(latest|last|ostatni|ostatnia)$/i.test(rawTarget))) {
    return {
      scope: "gtm",
      action,
      target: rawTarget || "latest",
      approval_phrase: "TAK_GTM_PUBLISH",
      error: "Publish requires a concrete GTM container version id.",
    };
  }
  return {
    scope: "gtm",
    action,
    target: rawTarget || "latest",
    approval_phrase: action === "approve_publish"
      ? "TAK_GTM_PUBLISH"
      : action === "approve_delete"
        ? "TAK_GTM_DELETE"
        : "TAK_GTM_WRITE",
  };
}

export function gtmSlackCommandResponse(command = {}) {
  if (!command || command.scope !== "gtm") return "";
  if (command.error) {
    return [
      `GTM command blocked: ${command.error}`,
      "No GTM change was made.",
    ].join("\n");
  }
  if (command.action === "status") {
    const status = gtmFullAdapterStatus(process.env);
    return [
      "GTM operator loop status:",
      `Mode: ${status.mode}`,
      `Executor bridge: ${status.runtime_executor_configured ? "configured" : "not configured"}`,
      "Write gate: `approve gtm write latest`.",
      "Publish gate: `approve gtm publish <version_id>`.",
    ].join("\n");
  }
  if (command.action === "prepare") {
    return [
      "GTM prepare command received.",
      "Use the current GTM proposal endpoint to generate a concrete diff first.",
      "No GTM change was made.",
    ].join("\n");
  }
  if (command.action === "why") {
    return [
      "GTM write and publish are separate because a workspace draft can be verified before the live container changes.",
      "Marek Slack is the MVP operator surface; client-facing Slack remains off until recommendations are proven.",
    ].join("\n");
  }
  if (command.action === "reject") {
    return "GTM proposal rejected. No GTM change was made.";
  }
  return [
    `GTM ${command.action.replace(/^approve_/, "")} approval received for ${command.target || "latest"}.`,
    `Required confirmation: \`${command.approval_phrase}\`.`,
    "No GTM change was made because no pending proposal executor is attached to this Slack message yet.",
    "Next implementation step: bind the latest stored GTM proposal to this command, then call the guarded GTM executor.",
  ].join("\n");
}

function isLatestTarget(value = "") {
  return !value || /^(latest|last|ostatni|ostatnia)$/i.test(String(value || "").trim());
}

function gtmStoredProposalMismatch(record = {}, command = {}) {
  const required = record.approval?.phrase || record.proposal?.capability?.approval_phrase || "";
  if (!required) return "The stored GTM proposal does not require this approval command.";
  if (required !== command.approval_phrase) {
    return `Latest GTM proposal requires ${required}, but command supplied ${command.approval_phrase}.`;
  }
  if (command.action === "approve_publish") {
    const entityId = record.target?.entityId || record.proposal?.request?.entityId || "";
    if (!record.approval?.publish_step && !record.proposal?.capability?.publish_step) {
      return "Latest GTM proposal is not a publish proposal.";
    }
    if (!entityId || entityId !== command.target) {
      return `Publish command targets version ${command.target}, but latest proposal targets ${entityId || "no version"}.`;
    }
  }
  return "";
}

function gtmExecutorForRuntime() {
  return null;
}

function gtmCommandOutcomeMessage(outcome = {}) {
  if (!outcome.ok && outcome.error) {
    return [
      `GTM command blocked: ${outcome.error}`,
      "No GTM change was made.",
    ].join("\n");
  }
  const result = outcome.result || {};
  if (result.status === "executed") {
    return [
      `GTM ${outcome.command?.action?.replace(/^approve_/, "") || "action"} executed for proposal ${outcome.proposal_id}.`,
      "Verification is required before any next step.",
    ].join("\n");
  }
  if (result.status === "executor_not_configured") {
    return [
      `GTM approval accepted for proposal ${outcome.proposal_id}.`,
      "Executor bridge is not configured in this runtime, so no GTM change was made.",
      "The proposal remains ready for assisted execution through the local MCP session or GTM UI.",
    ].join("\n");
  }
  if (result.status === "approval_required") {
    return [
      `GTM approval blocked for proposal ${outcome.proposal_id}.`,
      `Required confirmation: ${result.required_confirmation || "unknown"}.`,
      "No GTM change was made.",
    ].join("\n");
  }
  return [
    `GTM command processed for proposal ${outcome.proposal_id}.`,
    `Status: ${result.status || "unknown"}.`,
    "No live publish is implied unless the status says executed for a publish proposal.",
  ].join("\n");
}

export async function executeStoredGtmProposalCommand(record = {}, command = {}, options = {}) {
  if (!record?.proposal_id) {
    return { ok: false, status: "blocked", command, error: "No stored GTM proposal is available." };
  }
  if (command?.error) {
    return { ok: false, status: "blocked", proposal_id: record.proposal_id, command, error: command.error };
  }
  const mismatch = gtmStoredProposalMismatch(record, command);
  if (mismatch) {
    return { ok: false, status: "blocked", proposal_id: record.proposal_id, command, error: mismatch };
  }
  const result = await executeGtmAction({
    ...(record.request_input || {}),
    execute: true,
    approval_phrase: command.approval_phrase,
    requested_by: "slack_operator",
  }, {
    executor: options.executor || gtmExecutorForRuntime(),
  });
  return {
    ok: result.status === "executed",
    status: result.status,
    proposal_id: record.proposal_id,
    command,
    result,
  };
}

export async function handleSlackGtmCommand(command = {}, options = {}) {
  if (!command || command.scope !== "gtm") return "";
  if (command.error || ["status", "why"].includes(command.action)) return gtmSlackCommandResponse(command);

  const loadLatest = options.loadLatestProposal || loadLatestGtmProposalRecord;
  const saveRecord = options.saveProposal || saveGtmProposalRecord;

  if (command.action === "prepare") {
    try {
      const record = await loadLatest();
      return [
        gtmSlackApprovalMessage(record.proposal || {}),
        `Proposal id: ${record.proposal_id}`,
      ].filter(Boolean).join("\n");
    } catch {
      return [
        "No pending GTM proposal found.",
        "Prepare one through `/api/providers/gtm/actions` first. No GTM change was made.",
      ].join("\n");
    }
  }

  let record;
  try {
    record = !isLatestTarget(command.target) && command.action !== "approve_publish"
      ? await loadGtmProposalRecord(command.target)
      : await loadLatest();
  } catch {
    return [
      "No pending GTM proposal found.",
      "No GTM change was made.",
    ].join("\n");
  }

  if (command.action === "reject") {
    const updated = {
      ...record,
      status: "rejected",
      rejected_at: nowIso(),
      last_command: command,
    };
    await saveRecord(updated);
    return `GTM proposal ${record.proposal_id} rejected. No GTM change was made.`;
  }

  const outcome = await executeStoredGtmProposalCommand(record, command, options);
  await saveRecord({
    ...record,
    status: outcome.status || "processed",
    last_command: command,
    last_result: outcome.result || { status: outcome.status, error: outcome.error || "" },
    executed_at: outcome.ok ? nowIso() : record.executed_at || "",
  });
  return gtmCommandOutcomeMessage(outcome);
}

function taskQueueStatus(task = {}) {
  return task.operator_status || task.task_status || (
    task.execution?.status === "needs_attention" ? "blocked"
      : task.execution?.status === "done" ? "done"
        : "pending_approval"
  );
}

function taskStatusLabel(status) {
  return {
    pending_approval: "czeka na zgodę",
    approved: "zaakceptowane",
    in_progress: "w trakcie",
    needs_review: "do sprawdzenia",
    blocked: "wstrzymane",
    done: "zrobione",
    queued: "w kolejce",
  }[status] || "do sprawdzenia";
}

function taskReference(task, index) {
  return String(index + 1).padStart(2, "0");
}

function taskMatchesReference(task, index, reference) {
  const ref = String(reference || "").trim().toLowerCase();
  if (!ref) return false;
  if (ref === taskReference(task, index)) return true;
  if (/^\d+$/.test(ref) && Number(ref) === index + 1) return true;
  return String(task.id || "").toLowerCase() === ref;
}

function taskSummary(tasks = []) {
  const actionableTasks = tasks.filter((task) => task.type !== "send_slack_update");
  const communicationTasks = tasks.filter((task) => task.type === "send_slack_update");
  const summary = {
    total: actionableTasks.length,
    pending_approval: 0,
    approved: 0,
    in_progress: 0,
    needs_review: 0,
    blocked: 0,
    done: 0,
    queued: 0,
    communication: communicationTasks.length,
    board: { to_do: 0, in_progress: 0, needs_action: 0, done: 0 },
  };
  actionableTasks.forEach((task) => {
    const status = taskQueueStatus(task);
    summary[status] = (summary[status] || 0) + 1;
    const boardStatus = taskBoardStatus(task);
    summary.board[boardStatus] = (summary.board[boardStatus] || 0) + 1;
  });
  return summary;
}

export function taskQueueSlackMessage(approval = {}) {
  const tasks = (approval.tasks || []).filter((task) => task.type !== "send_slack_update");
  if (!tasks.length) {
    return [
      "Na razie nie mam aktywnej kolejki.",
      "Najpierw potrzebuję jednego zatwierdzonego kierunku, potem rozbiję go na kroki i będę pokazywać status na żądanie.",
      lumySafetyLine(),
    ].join("\n");
  }
  const summary = taskSummary(tasks);
  const current = tasks.find((task) => ["approved", "in_progress"].includes(taskQueueStatus(task))) || tasks.find((task) => taskQueueStatus(task) !== "done") || tasks[0];
  const currentIndex = tasks.indexOf(current);
  const activePreview = tasks
    .filter((task) => taskQueueStatus(task) !== "done")
    .slice(0, 3)
    .map((task) => {
      const index = tasks.indexOf(task);
      return `- ${taskReference(task, index)} ${shortSlackText(polishSlackText(task.title || task.id || "następny krok"), 100)} (${taskStatusLabel(taskQueueStatus(task))})`;
    });
  const background = (summary.queued || 0) + (summary.approved || 0) + (summary.in_progress || 0) + (summary.needs_review || 0);
  return [
    "Jasne, pokazuję, co mam w kolejce.",
    "Układam to w kilka grup, żeby nie robić z tego ściany alertów:",
    `Na tapecie: ${taskReference(current, currentIndex)} ${shortSlackText(polishSlackText(current.title || current.id || "następny krok"), 110)}`,
    `Czeka na Twoje zielone światło: ${summary.pending_approval || 0}`,
    `W tle / do sprawdzenia: ${background}`,
    `Wstrzymane: ${summary.blocked || 0}`,
    `Zrobione: ${summary.done || 0}`,
    activePreview.length ? "Najbliższe punkty:" : "",
    ...activePreview,
    "Jeśli chcesz, żebym ruszył konkretny punkt, napisz po prostu który. Jeśli chcesz świeży check, napisz: sprawdź jeszcze raz.",
    lumySafetyLine(),
  ].filter(Boolean).join("\n");
}

export function currentWorkSlackMessage(audit = {}) {
  const tasks = audit.audit?.tasks || [];
  const bottleneck = slackBottleneck(audit, tasks);
  return [
    `Na tapecie mam teraz: ${operatorInsightForBottleneck(bottleneck)}`,
    `Dlaczego to ma znaczenie: ${bottleneck.business_impact}`,
    `Najbezpieczniejszy następny krok: ${polishSlackText(bottleneck.recommended_action)}`,
    tasks.length ? `W tle mam ${tasks.filter((task) => task.type !== "send_slack_update").length} większe punkty z audytu. Nie będę Ci nimi spamować jeden po drugim.` : "",
    "Jeśli chcesz, mogę rozwinąć szczegóły albo przejść punkt po punkcie.",
    lumySafetyLine(),
  ].filter(Boolean).join("\n");
}

function requestFromBaseUrl(baseUrl) {
  const url = new URL(baseUrl);
  return {
    headers: {
      host: url.host,
      "x-forwarded-proto": url.protocol.replace(":", ""),
    },
  };
}

async function rememberSlackChannel(channel, teamId = "") {
  if (!channel) return;
  const installation = await readSlackInstallationForTeam(teamId);
  if (!installation?.access_token) return;
  await saveSlackInstallation({
    ...installation,
    default_channel_id: channel,
    updated_at: nowIso(),
  }, installation.tester_id);
}

async function handleSlackTextEvent(event, baseUrl, teamId = "") {
  const message = await normalizeSlackTextEvent(event, teamId);
  if (!message?.channel || !message.text) return;
  if (!rememberRecentSlackMessage(message)) return;
  const channel = message.channel;
  const eventTeamId = message.team_id || teamId || event.team || "";
  await rememberSlackChannel(channel, eventTeamId);
  const text = message.text || "";
  const reply = (replyText) => postSlackReplyToMessage(message, replyText);
  const gtmCommand = parseSlackGtmCommand(text);
  if (gtmCommand) {
    await reply(await handleSlackGtmCommand(gtmCommand));
    return;
  }

  const whyCommand = parseSlackWhyCommand(text);
  if (whyCommand) {
    try {
      await reply(whySlackMessage(await loadLatestAuditRecord()));
    } catch (error) {
      await reply("Nie mam jeszcze ostatniego audytu do wyjaśnienia. Podeślij adres strony, np. https://example.com.");
    }
    return;
  }

  const taskCommand = parseSlackTaskCommand(text);
  if (taskCommand) {
    if (taskCommand.error) {
      await reply(`Task action failed: ${taskCommand.error}`);
      return;
    }
    try {
      if (taskCommand.action === "status") {
        try {
          await reply(taskQueueSlackMessage(await loadLatestApprovalRecord()));
        } catch {
          await reply(currentWorkSlackMessage(await loadLatestAuditRecord()));
        }
        return;
      }
      if (taskCommand.action === "watch") {
        const report = await runWatch({});
        await reply(watchSlackMessage(report));
        return;
      }
      const latest = await loadLatestApprovalRecord();
      const result = await updateTaskStatus({
        audit_id: latest.audit_id,
        task_ref: taskCommand.task_ref,
        action: taskCommand.action,
        source: "slack",
      });
      await reply(`Git. ${result.task.title || "Ten punkt"} jest teraz: ${taskStatusLabel(taskQueueStatus(result.task))}.`);
    } catch (error) {
      await reply(`Task action failed: ${error.message}`);
    }
    return;
  }

  const approvalCommand = parseSlackApprovalCommand(text);
  if (approvalCommand) {
    if (approvalCommand.error) {
      await reply(`Nie mogę tego zatwierdzić: ${approvalCommand.error}`);
      return;
    }
    try {
      const result = await approvePlan(approvalCommand.audit_id || (await loadLatestAuditRecord()).audit_id, requestFromBaseUrl(baseUrl));
      if (!result.tasks?.some((task) => task.type === "send_slack_update" && task.execution?.status === "done")) {
        await reply(`Mam zgodę, ale status Slacka wymaga sprawdzenia dla audytu ${result.audit_id}.`);
      }
    } catch (error) {
      await reply(`Nie mogę tego zatwierdzić: ${error.message}`);
    }
    return;
  }

  const url = extractUrlFromSlackText(text);
  if (!url) {
    if (message.thread_ts) {
      try {
        const latestAudit = await loadLatestAuditRecord();
        const conversionConfirmation = parseConversionMappingConfirmation(text, latestAudit);
        if (conversionConfirmation) {
          const result = await updateConversionMappingConfirmation({
            ...conversionConfirmation,
            audit_id: latestAudit.audit_id,
          }, "slack_thread");
          await reply(conversionMappingSlackConfirmationReply(result));
          return;
        }
        const answer = await answerSlackAuditQuestion({ message: text });
        await reply(answer.reply);
      } catch (error) {
        await reply(`Mam ten wątek, ale nie mam jeszcze audytu, do którego mogę się odnieść. Podeślij adres strony albo odpal najpierw audit. (${error.message})`);
      }
      return;
    }
    await reply("Podeślij adres strony, np. https://example.com, a zrobię szybki przegląd i wrócę z pierwszymi wnioskami.");
    return;
  }

  await reply(`Jasne, sprawdzam ${url}. Wrócę z krótkim podsumowaniem i planem naprawczym.`);
  try {
    const audit = await createAudit(url);
    await postPlanReadySlackNotification(audit, { channel, teamId: eventTeamId, baseUrl });
  } catch (error) {
    await postSlackMessageToChannel(`Audit failed for ${url}: ${error.message}`, channel, eventTeamId);
  }
}

export function slackEventShouldRunBeforeAck(event = {}) {
  if (!event || event.bot_id || event.subtype === "bot_message" || event.hidden) return false;
  if (event.subtype === "message_replied") return true;
  const text = String(event.text || "").trim();
  if (!text) return false;
  if (extractUrlFromSlackText(text)) return false;
  if (event.thread_ts && event.thread_ts !== event.ts) return true;
  return Boolean(
    parseSlackWhyCommand(text)
    || parseSlackTaskCommand(text)
    || parseSlackApprovalCommand(text)
    || parseSlackGtmCommand(text)
  );
}

async function handleSlackEvents(req, res) {
  const rawBody = await readRawBody(req);
  if (!verifySlackSignature(req, rawBody)) {
    jsonResponse(res, 401, { error: "Invalid Slack signature." });
    return;
  }

  const payload = JSON.parse(rawBody || "{}");
  if (payload.type === "url_verification") {
    jsonResponse(res, 200, { challenge: payload.challenge });
    return;
  }

  if (payload.type === "event_callback") {
    const baseUrl = publicBaseUrl(req);
    const teamId = payload.team_id || payload.event?.team || "";
    const handle = () => handleSlackTextEvent(payload.event, baseUrl, teamId);
    if (slackEventShouldRunBeforeAck(payload.event)) {
      try {
        await handle();
      } catch (error) {
        console.error("Slack event handling failed:", error.message);
      }
      jsonResponse(res, 200, { ok: true });
      return;
    }
    jsonResponse(res, 200, { ok: true });
    handle().catch((error) => {
      console.error("Slack event handling failed:", error.message);
    });
    return;
  }

  jsonResponse(res, 200, { ok: true });
}

function slackRedirectUri(req) {
  if (process.env.SLACK_REDIRECT_URI) return process.env.SLACK_REDIRECT_URI;
  return `${publicBaseUrl(req)}/api/slack/callback`;
}

async function slackStatusForTester(tester = null) {
  const installation = await readSlackInstallation(tester?.id);
  const messageTarget = slackMessageTarget(installation, process.env, { allowGlobalChannel: !tester });
  return {
    connected: Boolean(installation?.access_token || (!tester && process.env.SLACK_BOT_TOKEN)),
    mode: installation?.access_token ? "slack_oauth" : (!tester && process.env.SLACK_BOT_TOKEN ? "manual-token" : "not-connected"),
    oauth_configured: Boolean(process.env.SLACK_CLIENT_ID && process.env.SLACK_CLIENT_SECRET),
    socket_mode_configured: Boolean(process.env.SLACK_APP_TOKEN),
    events_configured: Boolean(process.env.SLACK_SIGNING_SECRET),
    channel_configured: Boolean(messageTarget),
    team: installation?.team ? { id: installation.team.id, name: installation.team.name } : null,
    bot_user_id: installation?.bot_user_id || null,
    account_id: teamIdFromSlackInstallation(installation) || null,
    auth_provider: "slack_oauth",
    status_label: installation?.access_token ? "Ready" : "Connect",
    action_label: installation?.access_token ? "Reconnect" : "Connect Slack",
    scopes: SLACK_BOT_SCOPES,
  };
}

async function slackStatus(req = null, res = null) {
  if (req && selfServiceConnectEnabled(req, "slack")) {
    return pipedreamSlackStatus(ensureTesterContext(req, res));
  }
  const tester = req ? ensureTesterContext(req, res) : null;
  return slackStatusForTester(tester);
}

async function startSlackOAuth(req, res, wantsJson = false) {
  if (!process.env.SLACK_CLIENT_ID || !process.env.SLACK_CLIENT_SECRET) {
    if (wantsJson) {
      jsonResponse(res, 503, { error: "Slack OAuth is not configured yet." });
      return;
    }
    htmlResponse(res, 503, `<!doctype html>
<title>Slack OAuth is not configured</title>
<body style="font-family:system-ui;padding:40px;max-width:760px">
  <h1>Slack OAuth is not configured yet.</h1>
  <p>Add <code>SLACK_CLIENT_ID</code>, <code>SLACK_CLIENT_SECRET</code>, and <code>PUBLIC_BASE_URL</code> or <code>SLACK_REDIRECT_URI</code>.</p>
  <p>For Slack Events API, also add <code>SLACK_SIGNING_SECRET</code>. <code>SLACK_APP_TOKEN</code> is only needed for local Socket Mode.</p>
  <p>Then add the same redirect URL and Events request URL in the Slack app settings.</p>
  <a href="/#connect">Back to Lumy</a>
</body>`);
    return;
  }

  const tester = ensureTesterContext(req, res);
  const state = crypto.randomUUID();
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  await saveSlackOAuthState(state, tester, requestUrl.searchParams.get("return_to") || "/");

  const redirectUri = slackRedirectUri(req);
  const params = new URLSearchParams({
    client_id: process.env.SLACK_CLIENT_ID,
    scope: SLACK_BOT_SCOPES.join(","),
    redirect_uri: redirectUri,
    state,
  });
  const authorizationUrl = `https://slack.com/oauth/v2/authorize?${params.toString()}`;
  if (wantsJson) {
    jsonResponse(res, 200, {
      ok: true,
      provider: "slack",
      auth_provider: "slack_oauth",
      status: "authorization_required",
      tester,
      authorization_url: authorizationUrl,
    });
    return;
  }
  redirectResponse(res, authorizationUrl);
}

async function finishSlackOAuth(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const error = requestUrl.searchParams.get("error");
  if (error) throw new Error(`Slack OAuth error: ${error}`);
  if (!code || !state) throw new Error("Slack OAuth callback is missing code or state.");

  const expected = await readSlackOAuthState(state);
  if (!expected?.state || expected.state !== state) throw new Error("Slack OAuth state mismatch.");
  const testerId = normalizeTesterId(expected.tester_id);
  if (!testerId) throw new Error("Slack OAuth state is missing tester context.");
  if (testerIdFromCookieHeader(req.headers.cookie || "") !== testerId) {
    setTesterCookie(res, req, testerId);
    req.headers.cookie = `${req.headers.cookie || ""}; ${TESTER_COOKIE_NAME}=${encodeURIComponent(testerId)}`;
  }

  const body = new URLSearchParams({
    client_id: process.env.SLACK_CLIENT_ID,
    client_secret: process.env.SLACK_CLIENT_SECRET,
    code,
    redirect_uri: slackRedirectUri(req),
  });
  const response = await fetch("https://slack.com/api/oauth.v2.access", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const payload = await response.json();
  if (!payload.ok) throw new Error(`Slack OAuth failed: ${payload.error || "unknown_error"}`);

  await saveSlackInstallation({
    installed_at: nowIso(),
    app_id: payload.app_id,
    team: payload.team,
    enterprise: payload.enterprise || null,
    scope: payload.scope,
    authed_user: payload.authed_user || null,
    bot_user_id: payload.bot_user_id,
    access_token: payload.access_token,
    token_type: payload.token_type,
    incoming_webhook: payload.incoming_webhook || null,
  }, testerId);

  await deleteSlackOAuthState(state);

  postSlackMessage(operatorSlackMessage("slack_connected"), req).catch((notifyError) => {
    console.warn("Slack connected notification failed:", notifyError.message);
  });

  redirectResponse(res, addSlackConnectedSignal(expected.return_to || "/"));
}

async function approvePlan(auditId, req, options = {}) {
  const normalized = normalizeAuditId(auditId);
  if (normalized.error) throw httpError(400, normalized.error);

  const audit = await loadAuditRecord(normalized.audit_id);
  const existingContext = await loadContextRecord(normalized.audit_id);
  const decisionContext = buildDecisionContext(audit, existingContext || {});
  await saveContextRecord(decisionContext);
  const executed = [];
  const slackRecords = [];

  for (const task of approvalTasksForAudit(audit, options.selected_fix_ids || [])) {
    const taskRecord = {
      ...task,
      audit_id: normalized.audit_id,
      approved_at: nowIso(),
      operator_status: task.type === "send_slack_update" ? "queued" : "pending_approval",
      execution: { status: "pending" },
    };

    if (task.type === "send_slack_update") {
      taskRecord.execution = { status: "pending", result: "Slack notification queued after plan approval." };
      slackRecords.push(taskRecord);
    } else if (EXECUTABLE_TASK_TYPES.has(task.type)) {
      const artifact = taskArtifact(task, audit);
      const result = await saveTaskArtifact(normalized.audit_id, task.id, artifact);
      taskRecord.execution = taskExecutionPayload(task, audit, result, artifact);
      if (["needs_attention", "blocked"].includes(taskRecord.execution.status)) {
        taskRecord.operator_status = "blocked";
      } else if (taskRecord.execution.status === "done") {
        taskRecord.operator_status = taskRecord.manual_review_required ? "needs_review" : "done";
      } else if (taskRecord.execution.status === "approved") {
        taskRecord.operator_status = "approved";
      }
    } else {
      taskRecord.execution = { status: "needs_attention", result: `No executor for ${task.type}.` };
    }

    taskRecord.board_status = task.type === "send_slack_update" ? "to_do" : initialTaskBoardStatus(taskRecord);
    taskRecord.board_updated_at = taskRecord.approved_at;
    executed.push(taskRecord);
  }

  if (!slackRecords.length) {
    const slackTask = {
      id: "AUTO_SLACK_UPDATE",
      title: "Notify Slack",
      type: "send_slack_update",
      status: "proposed",
      risk: "low",
      why: "Share the approved plan and primary blocker with the connected workspace.",
      audit_id: normalized.audit_id,
      approved_at: nowIso(),
      execution: { status: "pending", result: "Slack notification queued after plan approval." },
    };
    slackRecords.push(slackTask);
    executed.push(slackTask);
  }

  const approvedWork = executed.filter((task) => task.type !== "send_slack_update");
  const slackMessage = operatorSlackMessage("plan_approved", { audit, req, tasks: approvedWork });
  const slackResult = await postSlackMessage(slackMessage, req);
  const slackExecution = slackResult.ok
    ? { status: "done", result: "Slack message sent." }
    : { status: "needs_attention", result: slackResult.reason || slackResult.error || "Slack message not sent." };
  slackRecords.forEach((record, index) => {
    record.operator_status = index === 0
      ? (slackResult.ok ? "done" : "blocked")
      : "done";
    record.execution = index === 0
      ? slackExecution
      : { status: "done", result: "Covered by the approval Slack notification." };
    record.board_status = record.operator_status === "done" ? "done" : "needs_action";
    record.board_updated_at = nowIso();
  });

  for (const taskRecord of executed) {
    await appendLogRecord("tasks", taskRecord);
  }

  const decision = { created_at: nowIso(), audit_id: normalized.audit_id, decision: "approved", tasks: executed.length };
  await appendLogRecord("decisions", decision);
  const approval = {
    ok: true,
    audit_id: normalized.audit_id,
    approved_at: decision.created_at,
    tasks: executed,
    task_summary: taskSummary(executed),
    slack_message: slackMessage,
    selected_fix_ids: compactList(options.selected_fix_ids || [], 500),
    context_saved: true,
  };
  await saveApprovalRecord(approval);
  return approval;
}

async function notifyApprovedPlan(auditId, req) {
  const normalized = normalizeAuditId(auditId);
  if (normalized.error) throw httpError(400, normalized.error);
  const audit = await loadAuditRecord(normalized.audit_id);
  const approval = await loadApprovalRecord(normalized.audit_id);
  const approvedWork = (approval.tasks || []).filter((task) => task.type !== "send_slack_update");
  const slackMessage = operatorSlackMessage("plan_approved", { audit, req, tasks: approvedWork });
  const slackResult = await postSlackMessage(slackMessage, req);
  const slackExecution = slackResult.ok
    ? { status: "done", result: "Slack message sent." }
    : { status: "needs_attention", result: slackResult.reason || slackResult.error || "Slack message not sent." };
  let updatedSlackTask = false;
  const tasks = (approval.tasks || []).map((task) => {
    if (task.type !== "send_slack_update") return task;
    updatedSlackTask = true;
    return {
      ...task,
      operator_status: slackResult.ok ? "done" : "blocked",
      board_status: slackResult.ok ? "done" : "needs_action",
      board_updated_at: nowIso(),
      execution: slackExecution,
      notified_at: nowIso(),
    };
  });
  if (!updatedSlackTask) {
    tasks.push({
      id: "AUTO_SLACK_UPDATE",
      title: "Notify Slack",
      type: "send_slack_update",
      status: "proposed",
      risk: "low",
      why: "Share the approved plan and primary blocker with the connected workspace.",
      audit_id: normalized.audit_id,
      approved_at: approval.approved_at || nowIso(),
      operator_status: slackResult.ok ? "done" : "blocked",
      board_status: slackResult.ok ? "done" : "needs_action",
      board_updated_at: nowIso(),
      execution: slackExecution,
      notified_at: nowIso(),
    });
  }
  const updated = {
    ...approval,
    ok: true,
    tasks,
    task_summary: taskSummary(tasks),
    slack_message: slackMessage,
    updated_at: nowIso(),
  };
  await saveApprovalRecord(updated);
  await appendLogRecord("tasks", {
    audit_id: normalized.audit_id,
    type: "send_slack_update",
    operator_status: slackResult.ok ? "done" : "blocked",
    execution: slackExecution,
    updated_at: updated.updated_at,
  });
  return updated;
}

async function planStatus(auditId) {
  let approval;
  if (auditId) {
    const normalized = normalizeAuditId(auditId);
    if (normalized.error) throw httpError(400, normalized.error);
    try {
      approval = await loadApprovalRecord(normalized.audit_id);
    } catch {
      const audit = await loadAuditRecord(normalized.audit_id);
      return { ok: true, audit, execution: null };
    }
  } else {
    approval = await loadLatestApprovalRecord();
  }

  const audit = await loadAuditRecord(approval.audit_id);
  return { ok: true, audit, execution: approval };
}

function recalculatePilotQuality(checks = []) {
  const failed = checks.filter((check) => !check.pass);
  const criticalFailed = failed.filter((check) => check.critical);
  return {
    status: criticalFailed.length ? "fail" : failed.length ? "review" : "pass",
    checks,
    failed: failed.map((check) => check.id),
    critical_failed: criticalFailed.map((check) => check.id),
  };
}

function normalizePilotQuality(autoQuality = {}, inputChecks = []) {
  const overrides = new Map((Array.isArray(inputChecks) ? inputChecks : [])
    .map((check) => [String(check?.id || "").trim(), check])
    .filter(([id]) => id));
  const checks = (autoQuality.checks || []).map((check) => {
    const override = overrides.get(check.id) || {};
    return {
      id: check.id,
      label: check.label,
      critical: Boolean(check.critical),
      pass: typeof override.pass === "boolean" ? override.pass : Boolean(check.pass),
      detail: compactAuditText(override.detail || check.detail || "", ""),
      user_note: compactAuditText(override.user_note || "", ""),
    };
  });
  return recalculatePilotQuality(checks);
}

function normalizePilotScope(input = {}, audit = {}) {
  const selectedSources = Array.isArray(input.selected_sources)
    ? input.selected_sources
    : Array.isArray(audit.selected_sources) ? audit.selected_sources : [];
  return {
    client_name: compactAuditText(input.client_name || "AdLume", "AdLume"),
    account_name: compactAuditText(input.account_name || "", ""),
    date_range: compactAuditText(input.date_range || "", ""),
    website_url: compactAuditText(input.website_url || audit.url || "", audit.url || ""),
    selected_sources: compactList(selectedSources, 6),
  };
}

export function normalizePilotFeedback(input = {}) {
  const values = {};
  for (const question of PILOT_FEEDBACK_QUESTIONS) {
    values[question.id] = compactAuditText(input[question.id] || "", "");
  }
  const answered = Object.values(values).filter(Boolean).length;
  return {
    questions: PILOT_FEEDBACK_QUESTIONS,
    values,
    answered,
    complete: answered >= PILOT_FEEDBACK_QUESTIONS.length,
  };
}

export function buildPilotReview(auditRecord = {}, saved = {}, input = {}) {
  const audit = auditRecord.audit || {};
  const autoQuality = gradePilotAudit(auditRecord);
  const quality = normalizePilotQuality(autoQuality, input.quality_checks || saved.quality?.checks || []);
  const feedback = normalizePilotFeedback(input.feedback || saved.feedback?.values || {});
  const scope = normalizePilotScope(input.scope || saved.scope || {}, auditRecord);
  const sourceCoverage = audit.source_coverage || [];
  const taskCount = Array.isArray(audit.tasks) ? audit.tasks.length : 0;
  const conversionMappingStatus = audit.conversion_mapping_status?.status || "";
  const createdAt = saved.created_at || nowIso();
  const updatedAt = input.persist ? nowIso() : saved.updated_at || "";
  return {
    ok: true,
    kind: "one_client_pilot_review",
    audit_id: auditRecord.audit_id,
    created_at: createdAt,
    updated_at: updatedAt,
    status: feedback.complete ? "complete" : "draft",
    scope,
    summary: {
      score: audit.audit_scorecard?.score ?? null,
      primary_blocker: audit.primary_blocker || "",
      task_count: taskCount,
      quality_status: quality.status,
      conversion_mapping_status: conversionMappingStatus,
      source_count: sourceCoverage.length,
      selected_sources: compactList(auditRecord.selected_sources || [], 6),
    },
    quality,
    feedback,
    write_policy: "review_only_no_external_writes",
  };
}

async function getPilotReview(auditId = "") {
  const audit = auditId ? await loadAuditRecord(auditId) : await loadLatestAuditRecord();
  const saved = await loadPilotReviewRecord(audit.audit_id);
  return buildPilotReview(audit, saved || {});
}

async function updatePilotReview(body = {}) {
  const normalized = normalizeAuditId(body.audit_id);
  if (normalized.error) throw httpError(400, normalized.error);
  const audit = await loadAuditRecord(normalized.audit_id);
  const saved = await loadPilotReviewRecord(normalized.audit_id);
  const review = buildPilotReview(audit, saved || {}, {
    persist: true,
    scope: body.scope || {},
    quality_checks: body.quality_checks || [],
    feedback: body.feedback || {},
  });
  await savePilotReviewRecord(review);
  await appendLogRecord("decisions", {
    created_at: review.updated_at,
    audit_id: review.audit_id,
    decision: "pilot_review_saved",
    quality_status: review.quality.status,
    feedback_complete: review.feedback.complete,
    decision_after_audit: review.feedback.values.decision_after_audit || "",
    most_useful: review.feedback.values.most_useful || "",
    what_failed: review.feedback.values.generic_or_unneeded || "",
    next_test: review.feedback.values.next_test || "",
  });
  return review;
}

async function updateTaskStatus(body = {}) {
  const action = String(body.action || "").trim().toLowerCase();
  if (!TASK_ACTIONS.has(action)) throw httpError(400, "Task action is invalid.");

  let approval;
  if (body.audit_id) {
    const normalized = normalizeAuditId(body.audit_id);
    if (normalized.error) throw httpError(400, normalized.error);
    approval = await loadApprovalRecord(normalized.audit_id);
  } else {
    approval = await loadLatestApprovalRecord();
  }

  const taskRef = String(body.task_id || body.task_ref || "").trim();
  const index = (approval.tasks || []).findIndex((task, taskIndex) => taskMatchesReference(task, taskIndex, taskRef));
  if (index < 0) throw httpError(404, `Task not found: ${taskRef || "missing"}`);

  const updatedAt = nowIso();
  const task = approval.tasks[index];
  task.operator_status = taskStatusAfterAction(task, action);
  task.board_status = taskBoardStatusAfterAction(task, action);
  task.board_updated_at = updatedAt;
  task.updated_at = updatedAt;
  task.last_action = {
    action,
    source: String(body.source || "panel").slice(0, 40),
    note: String(body.note || "").slice(0, 500),
    at: updatedAt,
  };
  if (action === "approve") task.task_approved_at = updatedAt;
  if (action === "done" || task.operator_status === "done") task.completed_at = updatedAt;
  if (action === "block") {
    task.blocked_at = updatedAt;
    task.needs_action_at = updatedAt;
  }
  if (action === "reset") {
    delete task.task_approved_at;
    delete task.completed_at;
    delete task.blocked_at;
    delete task.needs_action_at;
  }

  approval.updated_at = updatedAt;
  approval.task_summary = taskSummary(approval.tasks || []);
  await saveApprovalRecord(approval);
  await appendLogRecord("decisions", {
    created_at: updatedAt,
    audit_id: approval.audit_id,
    decision: `task_${action}`,
    task_id: task.id || taskRef,
    source: task.last_action.source,
  });
  return { ok: true, audit_id: approval.audit_id, task, execution: approval };
}

async function runTaskLifecycle(body = {}) {
  const step = String(body.step || body.action || "").trim().toLowerCase();
  if (!["start", "finish"].includes(step)) throw httpError(400, "Task run step must be start or finish.");

  let approval;
  if (body.audit_id) {
    const normalized = normalizeAuditId(body.audit_id);
    if (normalized.error) throw httpError(400, normalized.error);
    approval = await loadApprovalRecord(normalized.audit_id);
  } else {
    approval = await loadLatestApprovalRecord();
  }

  const taskRef = String(body.task_id || body.task_ref || "").trim();
  const index = (approval.tasks || []).findIndex((task, taskIndex) => taskMatchesReference(task, taskIndex, taskRef));
  if (index < 0) throw httpError(404, `Task not found: ${taskRef || "missing"}`);

  const task = approval.tasks[index];
  if (task.type === "send_slack_update") throw httpError(400, "Communication tasks are handled by the notification flow.");

  const updatedAt = nowIso();
  const nextBoardStatus = taskBoardStatusAfterRun(task, step);
  task.board_status = nextBoardStatus;
  task.board_updated_at = updatedAt;
  task.operator_status = taskOperatorStatusAfterBoardRun(task, nextBoardStatus);
  task.updated_at = updatedAt;
  task.last_action = {
    action: `lumy_${step}`,
    source: String(body.source || "lumy_board").slice(0, 40),
    note: String(body.note || "").slice(0, 500),
    at: updatedAt,
  };
  if (step === "start" && !task.started_at) task.started_at = updatedAt;
  if (step === "finish") task.lumy_finished_at = updatedAt;
  if (nextBoardStatus === "done") task.completed_at = updatedAt;
  if (nextBoardStatus === "needs_action") task.needs_action_at = updatedAt;

  approval.updated_at = updatedAt;
  approval.task_summary = taskSummary(approval.tasks || []);
  await saveApprovalRecord(approval);
  await appendLogRecord("decisions", {
    created_at: updatedAt,
    audit_id: approval.audit_id,
    decision: `task_lumy_${step}`,
    task_id: task.id || taskRef,
    board_status: nextBoardStatus,
    source: task.last_action.source,
  });
  return { ok: true, audit_id: approval.audit_id, task, execution: approval };
}

export function buildWatchReport(audit = {}, context = {}, approval = null, slack = {}) {
  const checks = [];
  const companyContext = context.company_context || buildCompanyContext(audit);
  const missingCompanyFacts = (companyContext.questions || []).filter((question) => question.status === "missing");
  const anomalies = context.anomaly_flags || detectAuditAnomalies(audit);
  const taskCounts = approval ? taskSummary(approval.tasks || []) : null;

  anomalies.forEach((flag) => {
    checks.push({
      severity: flag.severity || "medium",
      title: flag.title,
      detail: flag.detail,
      next: flag.next,
      source: "anomaly",
    });
  });

  if (missingCompanyFacts.length) {
    checks.push({
      severity: "medium",
      title: `${missingCompanyFacts.length} company facts need confirmation`,
      detail: missingCompanyFacts.slice(0, 4).map((question) => question.label).join(", "),
      next: "Open Context and fill the missing facts before deeper automation.",
      source: "context",
    });
  }

  if (taskCounts && (taskCounts.pending_approval || taskCounts.blocked)) {
    checks.push({
      severity: taskCounts.blocked ? "high" : "medium",
      title: "Task queue needs a decision",
      detail: `${taskCounts.pending_approval || 0} pending approval; ${taskCounts.blocked || 0} blocked.`,
      next: "Approve, block, or mark the next task done from the panel or Slack.",
      source: "tasks",
    });
  }

  if (!slack.connected) {
    checks.push({
      severity: "low",
      title: "Slack is not connected",
      detail: "Lumy can still create local task state, but status updates will wait.",
      next: "Connect Slack when workspace reporting is needed.",
      source: "slack",
    });
  }

  const high = checks.filter((check) => check.severity === "high").length;
  const medium = checks.filter((check) => check.severity === "medium").length;
  return {
    ok: true,
    audit_id: audit.audit_id,
    run_at: nowIso(),
    status: high ? "needs_attention" : medium ? "review" : "clear",
    summary: {
      checks: checks.length,
      high,
      medium,
      low: checks.filter((check) => check.severity === "low").length,
      tasks: taskCounts,
      missing_company_facts: missingCompanyFacts.length,
    },
    checks: checks.slice(0, 10),
    write_policy: "read_only_no_external_writes",
  };
}

export function watchSlackMessage(report = {}) {
  const bottleneck = selectPrimaryBottleneck({}, { checks: report.checks || [] });
  if (bottleneck.family === "stable_account") return buildBottleneckSlackPayload({}, { checks: [] }).client_message;
  return [
    "Mam jedną rzecz, która wymaga uwagi.",
    `Najważniejsze teraz: ${operatorInsightForBottleneck(bottleneck)}`,
    `Dlaczego to ważne: ${bottleneck.business_impact}`,
    `Co zrobię dalej: ${bottleneck.recommended_action}`,
    lumyQueueLine(),
    lumySafetyLine(),
  ].filter(Boolean).join("\n");
}

async function runWatch(body = {}, req = null) {
  let audit;
  if (body.audit_id) {
    const normalized = normalizeAuditId(body.audit_id);
    if (normalized.error) throw httpError(400, normalized.error);
    audit = await loadAuditRecord(normalized.audit_id);
  } else {
    audit = await loadLatestAuditRecord();
  }
  const savedContext = await loadContextRecord(audit.audit_id);
  const context = buildDecisionContext(audit, savedContext || {});
  let approval = null;
  try {
    approval = await loadApprovalRecord(audit.audit_id);
  } catch {
    approval = null;
  }
  const report = buildWatchReport(audit, context, approval, await slackStatus(req));
  report.slack_message = watchSlackMessage(report);
  if (body.notify === true) {
    const slackResult = await postSlackMessage(operatorSlackMessage("needs_action", { report }), req);
    report.notification = slackResult.ok
      ? { status: "sent" }
      : { status: "needs_attention", result: slackResult.reason || slackResult.error || "Slack message not sent." };
  }
  return report;
}

async function resetTesterConnections(req = null, res = null) {
  const tester = req ? ensureTesterContext(req, res) : null;
  const usePipedreamAds = req && selfServiceConnectEnabled(req, "google");
  const usePipedreamSlack = req && selfServiceConnectEnabled(req, "slack");
  if (!usePipedreamSlack) {
    await deleteSlackInstallation(tester?.id);
  }
  if (tester) await deleteMetaConnection(tester.id);
  let pipedreamReset = null;
  if (process.env.LUMY_ALLOW_PIPEDREAM_TEST_RESET === "true" && tester && usePipedreamAds) {
    const client = createPipedreamConnectClient(process.env);
    if (client?.deleteExternalUser) {
      pipedreamReset = await client.deleteExternalUser(tester.external_user_id);
    }
  }
  return {
    ok: true,
    tester: tester ? { id: tester.id, external_user_id: tester.external_user_id } : null,
    reset: {
      browser_state: "client_cleared",
      slack: usePipedreamSlack ? "pipedream_external_user_scope" : "tester_slack_installation_deleted",
      pipedream: pipedreamReset ? "external_user_deleted" : "not_enabled",
      ads: usePipedreamAds ? "pipedream_external_user_scope" : "browser_state_only",
    },
    limits: {
      ads_disconnect: pipedreamReset ? "Pipedream tester user was deleted and can reconnect from scratch." : "Set LUMY_ALLOW_PIPEDREAM_TEST_RESET=true with Pipedream Connect env to delete only this tester's external user on reset.",
      meta_oauth: "Meta OAuth tester connection was deleted locally. Server app credentials stay in Secret Manager.",
    },
  };
}

async function providerStatus() {
  const flyweelBridge = flyweelBridgeStatus(process.env);
  const pipeboardMeta = pipeboardMetaStatus(process.env);
  const pipeboardGoogle = pipeboardGoogleStatus(process.env);
  const adweaveMeta = adweaveMetaStatus(process.env);
  const pipedream = pipedreamConnectStatus(process.env);
  const metaOAuth = metaOAuthStatus(process.env);
  const flyweelNote = flyweelBridge.mode === "remote_mcp_http"
    ? "Node runtime can call the configured Flyweel remote MCP HTTP endpoint."
    : flyweelBridge.mode === "bridge_http"
      ? "Node runtime can call the configured local Flyweel bridge."
      : "Flyweel is not configured in this runtime.";
  return {
    active_provider: process.env.LUMY_MCP_PROVIDER || "none",
    active_ads_provider: adsProviderStatus(process.env),
    adapters: {
      flyweel_mcp_ads_readonly: {
        configured: process.env.LUMY_ADS_PROVIDER === "flyweel" || process.env.LUMY_ADS_PROVIDER === "auto",
        runtime_available: flyweelBridge.configured,
        bridge: flyweelBridge,
        role: "legacy read-only fallback for paid ads evidence; do not treat Meta conversion mapping as source of truth",
        note: flyweelNote,
      },
      ga4_manual_snapshot: {
        configured: Boolean(process.env.LUMY_GA4_SNAPSHOT_PATH),
        role: "supporting measurement snapshot, not the primary full-audit source",
      },
      gtm_full_mcp: {
        ...gtmFullAdapterStatus(process.env),
        role: "full GTM proposal/dry-run/execute adapter; actual writes require explicit confirmation and a configured executor bridge",
      },
      google_ads_manual_snapshot: {
        configured: Boolean(process.env.LUMY_GOOGLE_ADS_SNAPSHOT_PATH),
        role: "primary read-only spend/performance evidence adapter",
      },
      google_ads_api_readonly: {
        configured: hasGoogleAdsLiveConfig(process.env),
        role: "live Google Ads read-only reporting via OAuth token + developer token",
        required_env: [
          "LUMY_GOOGLE_ADS_CUSTOMER_ID",
          "LUMY_GOOGLE_ADS_DEVELOPER_TOKEN",
          "LUMY_GOOGLE_ADS_ACCESS_TOKEN or refresh-token OAuth envs",
        ],
      },
      meta_ads_manual_snapshot: {
        configured: Boolean(process.env.LUMY_META_ADS_SNAPSHOT_PATH),
        role: "primary read-only spend/performance evidence adapter",
      },
      meta_marketing_api_readonly: {
        configured: hasMetaAdsLiveConfig(process.env),
        role: "live Meta Marketing API campaign insights read",
        required_env: [
          "LUMY_META_ADS_ACCOUNT_ID",
          "LUMY_META_ADS_ACCESS_TOKEN",
        ],
      },
      meta_oauth_self_service: {
        configured: metaOAuth.configured,
        graph_version: metaOAuth.graph_version,
        scopes: metaOAuth.scopes,
        role: "self-service Meta login owned by Lumy; testers connect an ad account without entering tokens or app credentials",
        required_env: [
          "LUMY_META_APP_ID",
          "LUMY_META_APP_SECRET",
        ],
      },
      meta_ads_official_mcp: {
        configured: Boolean(process.env.LUMY_META_OFFICIAL_MCP_ACCESS_TOKEN || process.env.LUMY_META_OFFICIAL_MCP_URL),
        endpoint: process.env.LUMY_META_OFFICIAL_MCP_URL || "https://mcp.facebook.com/ads",
        resource_metadata_url: "https://mcp.facebook.com/.well-known/oauth-protected-resource/ads",
        required_scopes: ["ads_management", "ads_read", "catalog_management", "business_management", "pages_show_list"],
        role: "preferred Meta Ads MCP candidate before paid providers; external connector inventory is verified, backend OAuth bridge is missing",
        write_policy: "full_scope_connect_allowed_live_spend_requires_approval",
        companion_cli: {
          package: "meta-ads",
          version_verified: "1.0.1",
          configured: Boolean(process.env.LUMY_META_ADS_CLI_PATH && process.env.LUMY_META_ADS_ACCESS_TOKEN && process.env.LUMY_META_ADS_ACCOUNT_ID),
          required_env: [
            "LUMY_META_ADS_CLI_PATH",
            "LUMY_META_ADS_ACCESS_TOKEN",
            "LUMY_META_ADS_ACCOUNT_ID",
          ],
          auth_limitation: "Official CLI is installed/verified locally, but its documented auth path requires ACCESS_TOKEN and AD_ACCOUNT_ID; it does not inherit the external MCP OAuth session.",
        },
        verification_needed: "External connector UI verified read/write tools including paused create campaign/ad set/ad/creative. Codex CLI and generic mcp-remote cannot complete login because Meta rejects dynamic client registration for this client. Official PyPI meta-ads 1.0.1 exposes the needed CLI commands, but local auth still requires ACCESS_TOKEN and AD_ACCOUNT_ID. Lumy Slack will not see this connector until the backend has an official token/bridge; otherwise test a managed OAuth provider fallback. Avoid a custom Meta developer app unless the risk is explicitly accepted.",
      },
      adweave_meta_ads_mcp: {
        configured: adweaveMeta.configured,
        runtime_available: adweaveMeta.auth_configured,
        status: adweaveMeta.mode,
        endpoint: adweaveMeta.endpoint,
        host: adweaveMeta.host,
        read_tools: adweaveMeta.read_tools,
        role: "low-cost managed OAuth MCP backend for Meta Ads read inventory/evidence before Flyweel fallback",
        write_policy: "read_only_mcp_allowlist_no_external_writes",
        smoke_command: "ADWEAVE_MCP_API_TOKEN=... npm run smoke:adweave",
        verification_needed: "Tool inventory smoke listed 66 Meta Ads tools and the backend now uses only read tools. Current live account-read smoke can still return Meta OAuth code 190 Bad signature; if readiness shows that, reconnect Meta inside AdWeave before relying on account evidence.",
      },
      pipeboard_ads_mcp: {
        configured: pipeboardMeta.configured || pipeboardGoogle.configured,
        runtime_available: pipeboardMeta.auth_configured || pipeboardGoogle.auth_configured,
        status: pipeboardMeta.configured ? pipeboardMeta.mode : pipeboardGoogle.mode,
        endpoints: {
          meta: pipeboardMeta.endpoint,
          google: redactPipeboardEndpoint(pipeboardEndpointFor("google", process.env)),
        },
        role: "final managed OAuth MCP direction for Meta Ads and Google Ads after official Meta MCP backend bridge failed and AdWeave free-tier calls were frozen",
        write_policy: "read_only_mcp_allowlist_no_external_writes",
        read_tools: {
          meta: pipeboardMeta.read_tools,
          google: pipeboardGoogle.read_tools,
        },
        smoke_command: "PIPEBOARD_API_TOKEN=... npm run smoke:pipeboard",
        verification_needed: "Local Meta claim release was verified on 2026-05-22 with read-only account inventory and last_7d insights. Google tools/list was verified with read-only account/campaign/metric/search-term/GAQL candidates; Lumy now has a read-only Google Pipeboard adapter path, but live Google snapshot validation and deploy remain approval-gated. No paid checkout, activation, budget change, Slack send, production secret change, or ad mutation without explicit approval.",
      },
      pipedream: {
        configured: hasPipedreamConnectConfig(process.env),
        connect: pipedream,
        role: "managed auth/proxy adapter for Google Ads; Meta Ads should move to official MCP or direct Marketing API after verification",
      },
      composio: {
        configured: Boolean(process.env.COMPOSIO_API_KEY),
        role: "third-party Meta Ads fallback/spike adapter, not selected for the low-cost MVP path",
      },
      zapier: {
        configured: Boolean(process.env.ZAPIER_MCP_URL),
        role: "workflow glue fallback",
      },
    },
    execution_stack: providerExecutionStackStatus(),
    write_policy: "draft_or_requires_approval",
  };
}

function rejectionMessage(result) {
  if (!result || result.status !== "rejected") return "";
  return String(result.reason?.message || result.reason || "Flyweel MCP status call failed.").slice(0, 160);
}

async function adsIntegrationReadiness() {
  const runtimeProviderStatus = adsProviderStatus(process.env);
  const bridgeStatus = flyweelBridgeStatus(process.env);
  const client = buildAdsProviderClients(process.env).flyweel;
  let setupStatus = {};
  let accountStatus = {};
  let connectionStatus = {};
  let runtimeError = "";

  if (client?.getSetupStatus && client?.listAdAccounts && client?.getConnectionStatus) {
    const [setupResult, accountsResult, connectionResult] = await Promise.allSettled([
      client.getSetupStatus(),
      client.listAdAccounts(),
      client.getConnectionStatus(),
    ]);
    if (setupResult.status === "fulfilled") setupStatus = setupResult.value || {};
    if (accountsResult.status === "fulfilled") accountStatus = accountsResult.value || {};
    if (connectionResult.status === "fulfilled") connectionStatus = connectionResult.value || {};
    if (!Object.keys(setupStatus).length && !Object.keys(accountStatus).length) {
      runtimeError = rejectionMessage(setupResult) || rejectionMessage(accountsResult) || rejectionMessage(connectionResult);
    }
  } else if (bridgeStatus.configured) {
    runtimeError = "Flyweel runtime is configured for metrics, but account readiness status is unavailable.";
  }

  return normalizeAdsIntegrationReadiness({
    setupStatus,
    accountStatus,
    connectionStatus,
    bridgeStatus,
    providerStatus: runtimeProviderStatus,
    runtimeError,
  });
}

async function integrationsStatus(req = null, res = null) {
  const tester = req ? ensureTesterContext(req, res) : null;
  const googleAuthProvider = req ? activeConnectorAuthProvider(req, "google") : "";
  const metaAuthProvider = req ? activeConnectorAuthProvider(req, "meta") : "";
  const managedAdsProviders = new Set(["pipedream", "pipeboard", "adweave", "flyweel", "meta_oauth", "mock"]);
  const useManagedAds = req && (managedAdsProviders.has(googleAuthProvider) || managedAdsProviders.has(metaAuthProvider));
  const usePipedreamSlack = req && selfServiceConnectEnabled(req, "slack");
  const slack = usePipedreamSlack ? await pipedreamSlackStatus(tester) : await slackStatus(req, res);
  let ads = useManagedAds ? await pipedreamAdsIntegrationReadiness(tester) : await adsIntegrationReadiness();
  if (!adsConnectorMockModeEnabled(process.env)) {
    try {
      ads = mergeAdsRuntimeEvidenceIntoReadiness(ads, await loadLatestAuditRecord());
    } catch {
      // Latest audit evidence is optional. Connector readiness should still render without it.
    }
  }
  const gtm = gtmFullAdapterStatus(process.env);
  return {
    ok: true,
    generated_at: nowIso(),
    auth_provider: useManagedAds || usePipedreamSlack ? "hybrid" : "legacy",
    slack_auth_provider: slack.auth_provider || (usePipedreamSlack ? "pipedream" : "slack_oauth"),
    ads_auth_provider: ads.active_ads_provider?.requested || (useManagedAds ? "hybrid" : "legacy"),
    tester: tester ? {
      id: tester.id,
      external_user_id: tester.external_user_id,
    } : null,
    website: {
      key: "website",
      label: "Website",
      connected: true,
      readable: true,
      status_label: "Ready",
      action_label: "Run site audit",
    },
    slack: {
      key: "slack",
      label: "Slack",
      connected: Boolean(slack.connected),
      readable: Boolean(slack.connected && slack.channel_configured),
      oauth_configured: Boolean(slack.oauth_configured),
      channel_configured: Boolean(slack.channel_configured),
      auth_provider: slack.auth_provider || (usePipedreamSlack ? "pipedream" : "slack_oauth"),
      mode: slack.mode,
      team: slack.team || null,
      bot_user_id: slack.bot_user_id || null,
      status_label: slack.connected
        ? (slack.channel_configured ? "Ready" : "Reconnect to choose DM")
        : (slack.oauth_configured ? "Connect Lumy" : (usePipedreamSlack ? "Pipedream setup needed" : "OAuth not configured")),
      action_label: slack.connected && slack.channel_configured
        ? "Ready for updates"
        : (slack.oauth_configured ? "Connect Slack" : (usePipedreamSlack ? "Configure Pipedream" : "Configure Slack OAuth")),
      write_policy: "user_authorized_oauth_only",
    },
    ads,
    gtm: {
      key: "gtm",
      label: "Google Tag Manager",
      connected: Boolean(gtm.account_id && gtm.container_id),
      readable: true,
      write_ready: Boolean(gtm.runtime_executor_configured),
      auth_provider: gtm.adapter,
      account_id: gtm.account_id,
      container_id: gtm.container_id,
      workspace_id: gtm.workspace_id,
      status_label: gtm.runtime_executor_configured
        ? "Full GTM ready"
        : "Full adapter ready; executor bridge needed for writes",
      action_label: "Prepare GTM action",
      write_policy: gtm.write_policy,
      approval_phrases: gtm.approval_phrases,
    },
    summary: {
      site_audit_ready: true,
      full_audit_ready: ads.full_audit_ready,
      auth_connected_ads_sources: ads.auth_connected_sources || ads.readable_sources || [],
      readable_ads_sources: ads.readable_sources,
      private_tester_workflow_ready: Boolean(slack.connected && slack.channel_configured && ads.full_audit_ready),
    },
    write_policy: "draft_or_requires_approval",
  };
}

async function serveStatic(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const safePath = path.normalize(decodeURIComponent(requestUrl.pathname)).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(ROOT, safePath === "/" ? "index.html" : safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("Not file");
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

async function handleApi(req, res) {
  try {
    if (req.method === "GET" && req.url === "/api/health") {
      const llm = llmHealth();
      const slack = await slackStatus(req, res);
      jsonResponse(res, 200, {
        ok: true,
        storage: STORAGE_BACKEND,
        demo_access: DEMO_ACCESS_HASH ? "enabled" : "disabled",
        llm: `${llm.provider}:${llm.model}`,
        llm_provider: llm.provider,
        llm_model: llm.model,
        llm_status: llm,
        slack_bot: slack.connected && (slack.socket_mode_configured || slack.events_configured),
        slack,
      });
      return;
    }

    if (req.method === "GET" && req.url === "/api/slack/status") {
      jsonResponse(res, 200, await slackStatus(req, res));
      return;
    }

    if (req.method === "POST" && req.url === "/api/slack/events") {
      await handleSlackEvents(req, res);
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/slack/connect")) {
      await startSlackOAuth(req, res);
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/slack/callback")) {
      await finishSlackOAuth(req, res);
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/integrations/connect")) {
      await startConnectorOAuth(req, res);
      return;
    }

    if (req.method === "POST" && req.url === "/api/integrations/connected") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await notifyConnectorConnected(body, req));
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/meta/callback")) {
      await finishMetaOAuth(req, res);
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/providers/actions")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      jsonResponse(res, 200, {
        ok: true,
        ...providerExecutionStackStatus(),
        actions: listProviderExecutionActions({
          platform: requestUrl.searchParams.get("platform") || "",
          mode: requestUrl.searchParams.get("mode") || "",
          max_risk_tier: requestUrl.searchParams.get("max_risk_tier") || "",
        }),
      });
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/providers/gtm/actions")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      const maxRisk = String(requestUrl.searchParams.get("max_risk_tier") || "").trim().toUpperCase();
      const actions = listGtmFullCapabilities().filter((action) => {
        if (!maxRisk) return true;
        const order = { T0: 0, T1: 1, T2: 2, T3: 3, T4: 4 };
        return order[action.risk_tier] <= order[maxRisk];
      });
      jsonResponse(res, 200, {
        ok: true,
        ...gtmFullAdapterStatus(process.env),
        actions,
      });
      return;
    }

    if (req.method === "POST" && req.url === "/api/providers/gtm/actions") {
      const body = await readJsonBody(req);
      const result = await executeGtmAction(body);
      let storedProposal = null;
      if (result.ok && result.capability?.approval_required) {
        const record = buildGtmProposalRecord(result, body);
        storedProposal = await saveGtmProposalRecord(record);
      }
      jsonResponse(res, 200, {
        ...result,
        gtm_proposal: storedProposal ? {
          proposal_id: storedProposal.proposal_id,
          status: storedProposal.status,
          approval: storedProposal.approval,
          target: storedProposal.target,
        } : null,
        slack_operator_payload: storedProposal?.slack_operator_payload || (result.ok ? buildGtmSlackOperatorPayload(result) : null),
        slack_message: result.ok ? gtmSlackApprovalMessage(result) : "",
      });
      return;
    }

    if (req.method === "GET" && req.url === "/api/providers/status") {
      jsonResponse(res, 200, await providerStatus());
      return;
    }

    if (req.method === "GET" && req.url === "/api/integrations/status") {
      jsonResponse(res, 200, await integrationsStatus(req, res));
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/audit/current")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      const auditId = requestUrl.searchParams.get("audit_id");
      jsonResponse(res, 200, auditId ? await loadAuditRecord(auditId) : await loadLatestAuditRecord());
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/audit/pdf")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      const auditId = requestUrl.searchParams.get("audit_id");
      const audit = auditId ? await loadAuditRecord(auditId) : await loadLatestAuditRecord();
      pdfResponse(res, await renderAuditPdf(audit), auditPdfFileName(audit));
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/plan/status")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      jsonResponse(res, 200, await planStatus(requestUrl.searchParams.get("audit_id") || ""));
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/context")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      jsonResponse(res, 200, await getDecisionContext(requestUrl.searchParams.get("audit_id") || ""));
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/pilot/review")) {
      const requestUrl = new URL(req.url, `http://${req.headers.host}`);
      jsonResponse(res, 200, await getPilotReview(requestUrl.searchParams.get("audit_id") || ""));
      return;
    }

    if (req.method === "POST" && req.url === "/api/tester/reset-connections") {
      jsonResponse(res, 200, await resetTesterConnections(req, res));
      return;
    }

    if (req.method === "POST" && req.url === "/api/audit/run") {
      const body = await readJsonBody(req);
      const audit = await createAudit(body.url, {
        mode: body.mode,
        selected_sources: body.selected_sources,
        provider_account_filters: body.provider_account_filters,
        req,
        res,
      });
      if (body.notify_slack !== false) {
        const slackResult = await postPlanReadySlackNotification(audit, { req });
        audit.operator_notification = slackResult.ok
          ? { status: "sent", channel: "slack", thread_replies: slackResult.thread_replies || null }
          : { status: "skipped", channel: "slack", reason: slackResult.reason || slackResult.error || "Slack message not sent." };
      }
      jsonResponse(res, 200, audit);
      return;
    }

    if (req.method === "POST" && req.url === "/api/plan/approve") {
      const body = await readJsonBody(req);
      const result = await approvePlan(body.audit_id, req, { selected_fix_ids: body.selected_fix_ids || [] });
      jsonResponse(res, 200, result);
      return;
    }

    if (req.method === "POST" && req.url === "/api/plan/notify") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await notifyApprovedPlan(body.audit_id, req));
      return;
    }

    if (req.method === "POST" && req.url === "/api/tasks/update") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await updateTaskStatus(body));
      return;
    }

    if (req.method === "POST" && req.url === "/api/tasks/run") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await runTaskLifecycle(body));
      return;
    }

    if (req.method === "POST" && req.url === "/api/watch/run") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await runWatch(body, req));
      return;
    }

    if (req.method === "POST" && req.url === "/api/pilot/review") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await updatePilotReview(body));
      return;
    }

    if (req.method === "POST" && req.url === "/api/context") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await updateDecisionContext(body));
      return;
    }

    if (req.method === "POST" && req.url === "/api/conversion-mapping/confirm") {
      const body = await readJsonBody(req);
      jsonResponse(res, 200, await updateConversionMappingConfirmation(body, "api"));
      return;
    }

    if (req.method === "POST" && req.url === "/api/chat") {
      const body = await readJsonBody(req);
      const result = await answerChat({ auditId: body.audit_id, message: body.message });
      jsonResponse(res, 200, result);
      return;
    }

    jsonResponse(res, 404, { error: "Not found" });
  } catch (error) {
    jsonResponse(res, error.statusCode || 500, { error: error.message });
  }
}

function startHttpServer() {
  const server = createServer(async (req, res) => {
    if (await enforceDemoAccess(req, res)) return;
    if (req.url?.startsWith("/api/")) {
      await handleApi(req, res);
      return;
    }
    await serveStatic(req, res);
  });
  server.listen(PORT, HOST, () => {
    const llm = llmHealth();
    console.log(`Lumy MVP running at http://${HOST}:${PORT}/`);
    console.log(`LLM: ${llm.provider}:${llm.model}`);
  });
  return server;
}

async function startSlackBot() {
  const { App } = await import("@slack/bolt");
  const installation = await readSlackInstallation();
  const botToken = installation?.access_token || process.env.SLACK_BOT_TOKEN;
  if (!botToken || !process.env.SLACK_APP_TOKEN) {
    console.log("Slack bot not started. Missing Slack OAuth installation/manual bot token or SLACK_APP_TOKEN.");
    return;
  }
  const app = new App({
    token: botToken,
    appToken: process.env.SLACK_APP_TOKEN,
    socketMode: true,
  });

  const handleText = async ({ text, say }) => {
    const url = extractUrlFromSlackText(text);
    if (!url) {
      await say("Send `audit https://example.com` and I will come back with one clear next step.");
      return;
    }
    await say(`Got it. I am checking ${url} and will come back with one clear next step.`);
    const audit = await createAudit(url);
    const main = await say(operatorSlackMessage("plan_ready", { audit, baseUrl: publicBaseUrl() }));
    if (main?.ts) {
      for (const reply of operatorThreadDetails(audit)) {
        await say({ text: reply, thread_ts: main.ts });
      }
    }
  };

  app.event("app_mention", async ({ event, say }) => handleText({ text: event.text || "", say }));
  app.message(/^audit\s+/i, async ({ message, say }) => handleText({ text: message.text || "", say }));

  await app.start();
  console.log("Lumy Slack bot is running in Socket Mode.");
}

if (IS_CLI_ENTRYPOINT) {
  startHttpServer();
  if (process.argv.includes("--slack")) {
    startSlackBot().catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
  }
}
