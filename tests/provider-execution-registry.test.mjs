import test from "node:test";
import assert from "node:assert/strict";
import {
  listProviderExecutionActions,
  providerExecutionAction,
  providerExecutionStackStatus,
} from "../providers/execution-action-registry.mjs";

test("low-cost execution stack keeps paid all-in-one providers out of MVP path", () => {
  const status = providerExecutionStackStatus();
  assert.equal(status.version, "low_cost_execution_stack_2026_05_21");
  assert.equal(status.cost_policy.includes("$0/mo"), true);
  assert.equal(status.adapters.stape_gtm_mcp.provider, "GTM");
  assert.equal(status.adapters.stape_gtm_mcp.status, "read_verified_write_candidate");
  assert.equal(status.adapters.stape_ga4_mcp.provider, "GA4");
  assert.equal(status.adapters.stape_ga4_mcp.status, "endpoint_verified_auth_required");
  assert.equal(status.adapters.meta_ads_official_mcp_cli.status, "official_tools_verified_backend_auth_missing");
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /dynamic client registration/);
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /paused-by-default/);
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /Official PyPI meta-ads 1\.0\.1/);
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /ACCESS_TOKEN/);
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /third-party Attainment Labs/);
  assert.match(status.adapters.meta_ads_official_mcp_cli.verification_needed, /npm meta-ads 0\.17\.0/);
  assert.equal(status.blocked_until_verified.includes("official_meta_backend_auth_bridge"), true);
  assert.equal(status.blocked_until_verified.includes("official_meta_cli_access_token_source"), true);
  assert.equal(status.adapters.adweave_meta_ads_mcp.status, "managed_oauth_fallback_tools_listed");
  assert.match(status.adapters.adweave_meta_ads_mcp.verification_needed, /paused by default/);
  assert.match(status.adapters.adweave_meta_ads_mcp.verification_needed, /scripts\/adweave_mcp_smoke\.mjs/);
  assert.match(status.adapters.adweave_meta_ads_mcp.verification_needed, /66 tools/);
  assert.equal(status.adapters.google_ads_official_mcp.status, "not_configured_read_only_candidate");
});

test("action registry exposes a single interface across multiple low-cost adapters", () => {
  const actions = listProviderExecutionActions();
  assert.equal(actions.length >= 26, true);
  assert.equal(actions.some((action) => action.adapter === "stape_gtm_mcp"), true);
  assert.equal(actions.some((action) => action.adapter === "stape_ga4_mcp"), true);
  assert.equal(actions.some((action) => action.adapter === "meta_ads_official_mcp_cli"), true);
  assert.equal(actions.some((action) => action.adapter === "google_ads_official_mcp"), true);
  assert.equal(actions.every((action) => action.action_id && action.platform && action.risk_tier && action.execution_mode), true);
});

test("GTM registry covers full guarded write lifecycle", () => {
  const gtmActions = listProviderExecutionActions({ platform: "GTM" });
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_create_conversion_tag" && action.execute === true), true);
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_create_variable" && action.execute === true), true);
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_update_trigger" && action.approval_required === true), true);
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_quick_preview_workspace" && action.risk_tier === "T1"), true);
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_create_container_version" && action.approval_required === true), true);
  assert.equal(gtmActions.some((action) => action.action_id === "gtm_publish_container_version" && action.execute === false), true);
});

test("Google Ads official MCP actions are read-only while writes stay assisted", () => {
  const googleActions = listProviderExecutionActions({ platform: "Google Ads" });
  const official = googleActions.filter((action) => action.adapter === "google_ads_official_mcp");
  const writeCandidates = googleActions.filter((action) => action.adapter === "google_ads_api_or_pipedream_proxy");
  assert.equal(official.length > 0, true);
  assert.equal(official.every((action) => action.risk_tier === "T0" && action.execute === true), true);
  assert.equal(writeCandidates.length > 0, true);
  assert.equal(writeCandidates.every((action) => action.execution_mode === "assisted_execute" && action.execute === false), true);
});

test("risk filter keeps safe read actions available for first spike", () => {
  const safeActions = listProviderExecutionActions({ max_risk_tier: "T0" });
  assert.equal(safeActions.length > 0, true);
  assert.equal(safeActions.every((action) => action.risk_tier === "T0"), true);
  assert.equal(safeActions.some((action) => action.action_id === "meta_get_insights"), true);
  assert.equal(safeActions.some((action) => action.action_id === "gtm_list_workspace"), true);
});

test("specific action lookup returns approval and fallback details", () => {
  const action = providerExecutionAction("gtm_create_conversion_tag");
  assert.equal(action.platform, "GTM");
  assert.equal(action.approval_required, true);
  assert.equal(action.dry_run, true);
  assert.equal(action.manual_fallback.includes("manual"), true);
});
