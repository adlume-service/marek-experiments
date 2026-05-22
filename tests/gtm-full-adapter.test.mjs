import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGtmActionProposal,
  buildGtmMcpToolCall,
  executeGtmAction,
  gtmFullAdapterStatus,
  listGtmFullCapabilities,
  normalizeGtmActionRequest,
} from "../providers/gtm-full-adapter.mjs";

const BASE = {
  accountId: "6214771888",
  containerId: "176152339",
  workspaceId: "112",
};

test("full GTM adapter exposes read, write, preview, and publish capabilities", () => {
  const actions = listGtmFullCapabilities();
  assert.equal(actions.some((action) => action.resource === "tag" && action.operation === "create"), true);
  assert.equal(actions.some((action) => action.resource === "trigger" && action.operation === "create"), true);
  assert.equal(actions.some((action) => action.resource === "workspace" && action.operation === "quickPreview"), true);
  assert.equal(actions.some((action) => action.resource === "version" && action.operation === "publish"), true);
  assert.equal(actions.some((action) => action.action_id === "gtm_workspace_get_status"), true);
  assert.equal(actions.some((action) => action.action_id === "gtm_workspace_quick_preview"), true);
  assert.equal(actions.find((action) => action.resource === "version" && action.operation === "publish").approval_phrase, "TAK_GTM_PUBLISH");
});

test("GTM registry action ids map to concrete MCP tool calls", () => {
  const toolCall = buildGtmMcpToolCall({
    ...BASE,
    action_id: "gtm_create_conversion_tag",
    createOrUpdateConfig: {
      name: "AdLume - Test conversion",
      type: "html",
      paused: true,
      firingTriggerId: ["2147479553"],
    },
  });
  assert.equal(toolCall.tool, "gtm_tag");
  assert.equal(toolCall.args.action, "create");
  assert.equal(toolCall.args.accountId, BASE.accountId);
  assert.equal(toolCall.args.workspaceId, BASE.workspaceId);
  assert.equal(toolCall.args.createOrUpdateConfig.paused, true);
});

test("GTM proposal shows diff and approval guard without executing", () => {
  const proposal = buildGtmActionProposal({
    ...BASE,
    resource: "trigger",
    operation: "create",
    config: { name: "AdLume - Lead submit", type: "customEvent", eventName: "lead_submit" },
  });
  assert.equal(proposal.ok, true);
  assert.equal(proposal.status, "proposal_ready");
  assert.equal(proposal.capability.approval_required, true);
  assert.equal(proposal.capability.approval_phrase, "TAK_GTM_WRITE");
  assert.equal(proposal.diff.proposed_tool_call.tool, "gtm_trigger");
  assert.equal(proposal.diff.not_included.some((item) => item.includes("publish")), true);
});

test("GTM execution blocks external writes without explicit approval phrase", async () => {
  let called = false;
  const result = await executeGtmAction({
    ...BASE,
    resource: "tag",
    operation: "create",
    execute: true,
    config: { name: "AdLume - Blocked tag", type: "html", paused: true },
  }, {
    executor: async () => {
      called = true;
      return { ok: true };
    },
  });
  assert.equal(result.status, "approval_required");
  assert.equal(result.required_confirmation, "TAK_GTM_WRITE");
  assert.equal(called, false);
});

test("GTM execution can call an injected executor after approval", async () => {
  const calls = [];
  const result = await executeGtmAction({
    ...BASE,
    resource: "tag",
    operation: "create",
    execute: true,
    approval_phrase: "TAK_GTM_WRITE",
    config: { name: "AdLume - Approved tag", type: "html", paused: true },
  }, {
    executor: async (toolCall) => {
      calls.push(toolCall);
      return { tagId: "123", name: toolCall.args.createOrUpdateConfig.name };
    },
  });
  assert.equal(result.status, "executed");
  assert.equal(result.executed, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].tool, "gtm_tag");
});

test("GTM publish requires publish-specific approval", async () => {
  const result = await executeGtmAction({
    ...BASE,
    resource: "version",
    operation: "publish",
    containerVersionId: "109",
    fingerprint: "abc",
    execute: true,
    approval_phrase: "TAK_GTM_WRITE",
  }, {
    executor: async () => ({ ok: true }),
  });
  assert.equal(result.status, "approval_required");
  assert.equal(result.required_confirmation, "TAK_GTM_PUBLISH");
});

test("GTM adapter validates required ids and config", () => {
  const request = normalizeGtmActionRequest({
    resource: "tag",
    operation: "update",
    accountId: BASE.accountId,
    containerId: BASE.containerId,
    workspaceId: BASE.workspaceId,
  });
  assert.equal(request.errors.some((error) => error.includes("tagId")), true);
  assert.equal(request.errors.some((error) => error.includes("fingerprint")), true);
  assert.equal(request.errors.some((error) => error.includes("createOrUpdateConfig")), true);
});

test("GTM adapter status is explicit about executor bridge", () => {
  const status = gtmFullAdapterStatus({});
  assert.equal(status.mode, "full_propose_dry_run_execute_guarded");
  assert.equal(status.runtime_executor_configured, false);
  assert.equal(status.approval_phrases.includes("TAK_GTM_PUBLISH"), true);
});
