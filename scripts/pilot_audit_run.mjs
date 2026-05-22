import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gradePilotAudit } from "../pilot-quality.mjs";

const DEFAULT_BASE_URL = "http://127.0.0.1:5220";
const DEFAULT_TEST_URL = "https://adlume.co";
const DEFAULT_SOURCES = ["Google Ads", "Meta Ads"];

export { gradePilotAudit };

function headers(json = true) {
  const demoToken = process.env.DEMO_ACCESS_TOKEN || process.env.TEST_DEMO_ACCESS_TOKEN || "";
  return {
    ...(json ? { "content-type": "application/json" } : {}),
    ...(demoToken ? { "x-demo-access-token": demoToken } : {}),
  };
}

async function request(baseUrl, requestPath, options = {}) {
  const response = await fetch(`${baseUrl}${requestPath}`, {
    ...options,
    headers: {
      ...headers(options.body !== undefined),
      ...(options.headers || {}),
    },
  });
  const bodyText = await response.text();
  let body;
  try {
    body = bodyText ? JSON.parse(bodyText) : {};
  } catch {
    body = { raw: bodyText };
  }
  if (!response.ok) {
    throw new Error(`${options.method || "GET"} ${requestPath} -> ${response.status}: ${body.error || bodyText}`);
  }
  return body;
}

async function optionalRequest(baseUrl, requestPath, options = {}) {
  try {
    return await request(baseUrl, requestPath, options);
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

async function maybeWriteReport(report) {
  const reportPath = process.env.PILOT_REPORT_PATH || "";
  if (!reportPath) return "";
  const absolutePath = path.resolve(reportPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  return absolutePath;
}

export async function runPilotAudit(options = {}) {
  const baseUrl = (options.baseUrl || process.env.BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const testUrl = options.testUrl || process.env.TEST_URL || DEFAULT_TEST_URL;
  const selectedSources = options.selectedSources || DEFAULT_SOURCES;
  const audit = await request(baseUrl, "/api/audit/run", {
    method: "POST",
    body: JSON.stringify({
      url: testUrl,
      mode: "full",
      selected_sources: selectedSources,
      notify_slack: false,
    }),
  });
  const auditId = audit.audit_id;
  const context = auditId
    ? await optionalRequest(baseUrl, `/api/context?audit_id=${encodeURIComponent(auditId)}`, { headers: headers(false) })
    : null;
  const watch = auditId
    ? await optionalRequest(baseUrl, "/api/watch/run", {
      method: "POST",
      body: JSON.stringify({ audit_id: auditId }),
    })
    : null;
  const quality = gradePilotAudit(audit);
  const report = {
    ok: true,
    kind: "one_client_pilot_audit",
    base_url: baseUrl,
    test_url: testUrl,
    selected_sources: selectedSources,
    audit_id: auditId,
    contract: audit.audit?.audit_contract_version || "",
    score: audit.audit?.audit_scorecard?.score ?? null,
    task_count: Array.isArray(audit.audit?.tasks) ? audit.audit.tasks.length : 0,
    primary_blocker: audit.audit?.primary_blocker || "",
    conversion_mapping_status: audit.audit?.conversion_mapping_status || null,
    missing_data: audit.audit?.missing_data || [],
    quality,
    context_missing: context?.company_context?.questions?.filter((question) => question.status === "missing").map((question) => question.id) || [],
    watch_status: watch?.status || "",
    watch_checks: Array.isArray(watch?.checks) ? watch.checks.length : 0,
  };
  const savedPath = await maybeWriteReport(report);
  if (savedPath) report.report_path = savedPath;
  return report;
}

async function main() {
  const report = await runPilotAudit();
  console.log(JSON.stringify(report, null, 2));
  if (process.env.PILOT_STRICT === "true" && report.quality.status === "fail") {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(fileURLToPath(import.meta.url)).href
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  });
}
