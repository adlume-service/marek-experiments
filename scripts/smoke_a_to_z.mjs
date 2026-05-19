const baseUrl = (process.env.BASE_URL || process.argv[2] || "http://127.0.0.1:5220").replace(/\/$/, "");
const testUrl = process.env.TEST_URL || "https://adlume.co";
const demoToken = process.env.DEMO_ACCESS_TOKEN || process.env.TEST_DEMO_ACCESS_TOKEN || "";

const localTarget = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(baseUrl);
if (!localTarget && process.env.ALLOW_PROD_A_TO_Z_SMOKE !== "true") {
  throw new Error("A-Z smoke approves a plan and may notify Slack. Set ALLOW_PROD_A_TO_Z_SMOKE=true for non-local targets.");
}

function headers(json = true) {
  return {
    ...(json ? { "content-type": "application/json" } : {}),
    ...(demoToken ? { "x-demo-access-token": demoToken } : {}),
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...headers(options.body !== undefined),
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!response.ok) {
    throw new Error(`${options.method || "GET"} ${path} -> ${response.status}: ${body.error || text}`);
  }
  return body;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const audit = await request("/api/audit/run", {
  method: "POST",
  body: JSON.stringify({
    url: testUrl,
    mode: "full",
    selected_sources: ["Google Ads", "Meta Ads"],
  }),
});

assert(audit.audit_id, "audit_id missing");
assert(audit.audit?.audit_contract_version === "audit_contract_v1", "audit contract v1 missing");
assert(Number.isInteger(audit.audit?.audit_scorecard?.score), "scorecard score missing");
assert(Array.isArray(audit.audit?.tasks) && audit.audit.tasks.length > 0, "repair tasks missing");

const approval = await request("/api/plan/approve", {
  method: "POST",
  body: JSON.stringify({ audit_id: audit.audit_id }),
});

const actionable = (approval.tasks || []).filter((task) => task.type !== "send_slack_update");
assert(actionable.length > 0, "no actionable tasks created");
assert(actionable.every((task) => {
  const policy = task.execution?.artifact?.write_policy || "";
  return policy.endsWith("no_external_write") || policy === "external_write_requires_separate_approval";
}), "unsafe task artifact policy");
assert(actionable.some((task) => task.execution?.adapter?.kind === "draft_only" && task.execution?.artifact?.write_policy === "draft_only_no_external_write"), "draft artifacts missing");

const firstTask = actionable.find((task) => task.execution?.adapter?.kind === "draft_only" && task.execution?.status === "done") || actionable[0];
const taskUpdate = await request("/api/tasks/update", {
  method: "POST",
  body: JSON.stringify({
    audit_id: audit.audit_id,
    task_id: firstTask.id,
    action: "approve",
    source: "a-z-smoke",
  }),
});
if (firstTask.execution?.adapter?.kind === "draft_only") {
  assert(taskUpdate.task?.operator_status === "done", "prepared draft task did not close after approval");
} else {
  assert(["approved", "blocked"].includes(taskUpdate.task?.operator_status), "non-draft task status did not stay gated");
}

const watch = await request("/api/watch/run", {
  method: "POST",
  body: JSON.stringify({ audit_id: audit.audit_id }),
});
assert(watch.write_policy === "read_only_no_external_writes", "watch write policy changed");

const restored = await request(`/api/plan/status?audit_id=${encodeURIComponent(audit.audit_id)}`, {
  headers: headers(false),
});
assert(restored.execution?.audit_id === audit.audit_id, "plan status did not restore approved execution");

console.log(JSON.stringify({
  ok: true,
  base_url: baseUrl,
  audit_id: audit.audit_id,
  score: audit.audit.audit_scorecard.score,
  tasks: actionable.length,
  first_task_status: taskUpdate.task.operator_status,
  first_artifact: firstTask.execution.artifact.kind,
  watch_status: watch.status,
  slack: (approval.tasks || []).find((task) => task.type === "send_slack_update")?.execution?.status || "not_created",
  write_policy: watch.write_policy,
}, null, 2));
