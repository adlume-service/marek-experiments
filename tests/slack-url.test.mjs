import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { addSlackConnectedSignal, adsConnectorMockModeEnabled, approvalSlackMessage, auditPrompt, buildBottleneckSlackPayload, buildConversionMappingStatus, buildDecisionContext, buildGtmProposalRecord, buildGtmSlackOperatorPayload, buildWatchReport, connectorConnectedReturnUrl, currentWorkSlackMessage, detectAuditAnomalies, executeStoredGtmProposalCommand, extractFirstUrlFromText, extractUrlFromSlackText, fallbackSlackAuditQuestionReply, gtmSlackApprovalMessage, gtmSlackCommandResponse, handleSlackGtmCommand, implementationUrl, initialTaskBoardStatus, managedConnectorActionPayload, mergeAdsRuntimeEvidenceIntoReadiness, mockAdsIntegrationReadiness, mockConnectorActionPayload, normalizeAuditId, normalizeAuditOptions, normalizeAuditOutput, normalizeContextPayload, normalizeConversionMappingConfirmation, normalizeSlackTextEvent, operatorSlackMessage, operatorThreadDetails, parseConversionMappingConfirmation, parseSlackApprovalCommand, parseSlackGtmCommand, parseSlackTaskCommand, parseSlackWhyCommand, pipedreamSlackTargetCandidates, runtimeAdsEvidenceSourcesFromAudit, safeLocalReturnPath, selectPrimaryBottleneck, slackEventShouldRunBeforeAck, slackMessageTarget, taskBoardStatus, taskBoardStatusAfterRun, taskExecutionAdapter, taskExecutionPayload, taskQueueSlackMessage, taskStatusAfterAction, testerIdFromCookieHeader, watchSlackMessage, whySlackMessage } from "../server.mjs";
import { buildGtmActionProposal } from "../providers/gtm-full-adapter.mjs";
import { collectProviderEvidence, summarizeGa4Snapshot, summarizePaidAdsSnapshot } from "../providers/read-only-snapshots.mjs";
import { adsProviderOrder, requestedAdsProvider } from "../providers/ads-provider.mjs";
import { adweaveMetaStatus, createAdweaveMcpClient, fetchAdweaveMetaAdsSnapshot } from "../providers/adweave-meta-readonly.mjs";
import { buildAdsProviderClients, createFlyweelBridgeClient, createFlyweelMcpHttpClient, flyweelBridgeStatus, hasFlyweelBridgeConfig } from "../providers/flyweel-bridge-client.mjs";
import { buildFlyweelAdsQuery, fetchFlyweelPaidAdsSnapshots } from "../providers/flyweel-readonly.mjs";
import { createPipeboardAdsMcpClient, fetchPipeboardGoogleAdsSnapshot, fetchPipeboardMetaAdsSnapshot, pipeboardGoogleStatus, pipeboardMetaStatus } from "../providers/pipeboard-ads-readonly.mjs";
import { normalizeAdsIntegrationReadiness } from "../providers/integration-readiness.mjs";
import { fetchGoogleAdsSnapshot, fetchMetaAdsSnapshot, hasGoogleAdsLiveConfig, hasMetaAdsLiveConfig } from "../providers/live-ads-readonly.mjs";
import { buildMetaOAuthUrl, chooseMetaAdAccount, exchangeMetaCode, fetchMetaAdAccounts, hasMetaOAuthConfig, metaOAuthStatus } from "../providers/meta-oauth-client.mjs";
import { createPipedreamConnectClient, pipedreamAppSlugForProvider, pipedreamConnectStatus, pipedreamExternalUserId } from "../providers/pipedream-connect-client.mjs";

test("extracts plain URL from Slack message", () => {
  assert.equal(extractUrlFromSlackText("audit https://adlume.co"), "https://adlume.co");
});

test("extracts URL from Slack autolink markup", () => {
  assert.equal(extractUrlFromSlackText("audit this site: <http://adlume.co|adlume.co>"), "http://adlume.co");
});

test("strips trailing punctuation from plain URL", () => {
  assert.equal(extractUrlFromSlackText("audit https://adlume.co."), "https://adlume.co");
});

test("extracts OAuth URLs from plain text and markdown links", () => {
  assert.equal(
    extractFirstUrlFromText("Click [Connect Google Ads](https://accounts.google.com/o/oauth2/v2/auth?client_id=x) now"),
    "https://accounts.google.com/o/oauth2/v2/auth?client_id=x",
  );
  assert.equal(
    extractFirstUrlFromText("Open https://example.com/connect."),
    "https://example.com/connect",
  );
});

test("parses Slack approval commands", () => {
  assert.deepEqual(parseSlackApprovalCommand("approve latest"), { audit_id: "", latest: true });
  assert.deepEqual(parseSlackApprovalCommand("dawaj"), { audit_id: "", latest: true });
  assert.deepEqual(parseSlackApprovalCommand("OK, działaj"), { audit_id: "", latest: true });
  assert.deepEqual(parseSlackApprovalCommand("brzmi dobrze"), { audit_id: "", latest: true });
  assert.deepEqual(parseSlackApprovalCommand("możesz działać"), { audit_id: "", latest: true });
  assert.deepEqual(parseSlackApprovalCommand("zaakceptuj plan adlume-co-1778568424972"), {
    audit_id: "adlume-co-1778568424972",
    latest: false,
  });
  assert.equal(parseSlackApprovalCommand("audit https://adlume.co"), null);
  assert.equal(parseSlackApprovalCommand("approve ../secret").error, "audit_id is invalid.");
});

test("parses Slack task commands before plan approval commands", () => {
  assert.deepEqual(parseSlackTaskCommand("approve task 01"), { action: "approve", task_ref: "01" });
  assert.deepEqual(parseSlackTaskCommand("block task T2"), { action: "block", task_ref: "T2" });
  assert.deepEqual(parseSlackTaskCommand("done 03"), { action: "done", task_ref: "03" });
  assert.deepEqual(parseSlackTaskCommand("status"), { action: "status" });
  assert.deepEqual(parseSlackTaskCommand("co masz w kolejce?"), { action: "status" });
  assert.deepEqual(parseSlackTaskCommand("co masz na tapecie?"), { action: "status" });
  assert.deepEqual(parseSlackTaskCommand("nad czym teraz pracujesz?"), { action: "status" });
  assert.deepEqual(parseSlackTaskCommand("pokaż drobnicę"), { action: "status" });
  assert.deepEqual(parseSlackTaskCommand("watch"), { action: "watch" });
  assert.deepEqual(parseSlackTaskCommand("sprawdź jeszcze raz"), { action: "watch" });
  assert.deepEqual(parseSlackTaskCommand("dawaj 01"), { action: "approve", task_ref: "01" });
  assert.equal(parseSlackTaskCommand("approve latest"), null);
});

test("parses generic Slack why commands before URL fallback", () => {
  assert.deepEqual(parseSlackWhyCommand("why"), { action: "why", target: "latest" });
  assert.deepEqual(parseSlackWhyCommand("dlaczego to ważne?"), { action: "why", target: "latest" });
  assert.deepEqual(parseSlackWhyCommand("pokaż dowody"), { action: "why", target: "latest" });
  assert.equal(parseSlackWhyCommand("watch"), null);
});

test("normalizes direct Slack thread replies so responses stay in the thread", async () => {
  const message = await normalizeSlackTextEvent({
    type: "message",
    channel: "C123",
    team: "T123",
    user: "U123",
    text: "rozwiń komunikację",
    ts: "1779457000.000200",
    thread_ts: "1779456000.000100",
  }, "T123");

  assert.equal(message.text, "rozwiń komunikację");
  assert.equal(message.channel, "C123");
  assert.equal(message.team_id, "T123");
  assert.equal(message.thread_ts, "1779456000.000100");
  assert.equal(message.source, "message_event");
});

test("normalizes Slack message_replied events by loading the latest human reply", async () => {
  const message = await normalizeSlackTextEvent({
    type: "message",
    subtype: "message_replied",
    bot_id: "BROOT",
    channel: "C123",
    team: "T123",
    message: {
      ts: "1779456000.000100",
      thread_ts: "1779456000.000100",
      latest_reply: "1779457000.000200",
    },
  }, "T123", {
    fetchThreadReply: async () => ({
      channel: "C123",
      team_id: "T123",
      text: "pokaż przykład dla hero",
      thread_ts: "1779456000.000100",
      ts: "1779457000.000200",
      user: "U123",
      source: "thread_reply_lookup",
    }),
  });

  assert.equal(message.text, "pokaż przykład dla hero");
  assert.equal(message.thread_ts, "1779456000.000100");
  assert.equal(message.source, "thread_reply_lookup");
});

test("Slack thread replies are handled before ack while URL audits stay async", () => {
  assert.equal(slackEventShouldRunBeforeAck({
    type: "message",
    channel: "C123",
    user: "U123",
    text: "Okay, to jaki sugerujesz nagłówek na stronie?",
    ts: "1779457000.000200",
    thread_ts: "1779456000.000100",
  }), true);
  assert.equal(slackEventShouldRunBeforeAck({
    type: "message",
    subtype: "message_replied",
    channel: "C123",
    message: { ts: "1779456000.000100", latest_reply: "1779457000.000200" },
  }), true);
  assert.equal(slackEventShouldRunBeforeAck({
    type: "message",
    channel: "C123",
    user: "U123",
    text: "audit https://adlume.co",
    ts: "1779457000.000200",
  }), false);
});

test("parses GTM Slack write and publish commands before generic approvals", () => {
  assert.deepEqual(parseSlackGtmCommand("approve gtm write latest"), {
    scope: "gtm",
    action: "approve_write",
    target: "latest",
    approval_phrase: "TAK_GTM_WRITE",
  });
  assert.deepEqual(parseSlackGtmCommand("approve gtm delete latest"), {
    scope: "gtm",
    action: "approve_delete",
    target: "latest",
    approval_phrase: "TAK_GTM_DELETE",
  });
  assert.deepEqual(parseSlackGtmCommand("approve gtm publish 109"), {
    scope: "gtm",
    action: "approve_publish",
    target: "109",
    approval_phrase: "TAK_GTM_PUBLISH",
  });
  assert.equal(parseSlackGtmCommand("approve gtm publish latest").error, "Publish requires a concrete GTM container version id.");
  assert.equal(parseSlackTaskCommand("approve gtm write latest")?.task_ref, "gtm");
});

test("GTM Slack payload keeps workspace write and live publish as separate approval gates", () => {
  const proposal = buildGtmActionProposal({
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: {
      name: "AdLume Test",
      type: "html",
      paused: true,
    },
  });
  const payload = buildGtmSlackOperatorPayload(proposal);
  const message = gtmSlackApprovalMessage(proposal);

  assert.equal(payload.surface, "marek_slack_only");
  assert.equal(payload.approval_flow.write_allowed, true);
  assert.equal(payload.approval_flow.publish_allowed, true);
  assert.equal(payload.approval_flow.publish_is_separate_gate, true);
  assert.equal(payload.action.command, "approve gtm write latest");
  assert.equal(payload.approval_flow.steps.some((step) => step.confirmation === "TAK_GTM_PUBLISH"), true);
  assert.equal(message.includes("Publish is not bundled"), true);
  assert.equal(message.includes("No GTM change was made by this Slack message."), true);
});

test("GTM Slack publish approval requires a version and never executes from status reply", () => {
  const response = gtmSlackCommandResponse(parseSlackGtmCommand("approve gtm publish 109"));
  assert.equal(response.includes("TAK_GTM_PUBLISH"), true);
  assert.equal(response.includes("No GTM change was made"), true);
  assert.equal(gtmSlackCommandResponse(parseSlackGtmCommand("gtm status")).includes("Publish gate"), true);
});

test("stored GTM write proposal blocks Slack approval when executor bridge is missing", async () => {
  const proposal = buildGtmActionProposal({
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: {
      name: "AdLume Smoke",
      type: "html",
      paused: true,
    },
  });
  const record = buildGtmProposalRecord(proposal, {
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: {
      name: "AdLume Smoke",
      type: "html",
      paused: true,
    },
  });

  const outcome = await executeStoredGtmProposalCommand(record, parseSlackGtmCommand("approve gtm write latest"));

  assert.equal(outcome.ok, false);
  assert.equal(outcome.status, "executor_not_configured");
  assert.equal(outcome.result.executed, false);
  assert.equal(outcome.result.required_executor, "stape_gtm_mcp runtime bridge or local MCP executor");
});

test("stored GTM write proposal executes only through injected guarded executor", async () => {
  const input = {
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: {
      name: "AdLume Smoke",
      type: "html",
      paused: true,
    },
  };
  const record = buildGtmProposalRecord(buildGtmActionProposal(input), input);
  const outcome = await executeStoredGtmProposalCommand(record, parseSlackGtmCommand("approve gtm write latest"), {
    executor: async (toolCall) => ({ ok: true, toolCall }),
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.status, "executed");
  assert.equal(outcome.result.executed, true);
  assert.equal(outcome.result.write_policy, "approved_write_executed_verify_required");
  assert.equal(outcome.result.result.toolCall.tool, "gtm_tag");
  assert.equal(outcome.result.result.toolCall.args.action, "create");
});

test("stored GTM publish approval is blocked unless latest proposal targets the same version", async () => {
  const writeProposal = buildGtmActionProposal({
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: { name: "AdLume Smoke", type: "html", paused: true },
  });
  const writeRecord = buildGtmProposalRecord(writeProposal, writeProposal.request);
  const wrongKind = await executeStoredGtmProposalCommand(writeRecord, parseSlackGtmCommand("approve gtm publish 109"));
  assert.equal(wrongKind.ok, false);
  assert.equal(wrongKind.error, "Latest GTM proposal requires TAK_GTM_WRITE, but command supplied TAK_GTM_PUBLISH.");

  const publishInput = {
    resource: "version",
    operation: "publish",
    accountId: "6214771888",
    containerId: "176152339",
    containerVersionId: "109",
    fingerprint: "abc123",
  };
  const publishRecord = buildGtmProposalRecord(buildGtmActionProposal(publishInput), publishInput);
  const wrongVersion = await executeStoredGtmProposalCommand(publishRecord, parseSlackGtmCommand("approve gtm publish 110"));
  assert.equal(wrongVersion.ok, false);
  assert.equal(wrongVersion.error, "Publish command targets version 110, but latest proposal targets 109.");

  const noExecutor = await executeStoredGtmProposalCommand(publishRecord, parseSlackGtmCommand("approve gtm publish 109"));
  assert.equal(noExecutor.ok, false);
  assert.equal(noExecutor.status, "executor_not_configured");
  assert.equal(noExecutor.result.capability.publish_step, true);
});

test("GTM Slack command handler reads latest proposal and persists command outcome", async () => {
  const input = {
    resource: "tag",
    operation: "create",
    accountId: "6214771888",
    containerId: "176152339",
    workspaceId: "112",
    createOrUpdateConfig: { name: "AdLume Smoke", type: "html", paused: true },
  };
  const record = buildGtmProposalRecord(buildGtmActionProposal(input), input);
  const saved = [];
  const options = {
    loadLatestProposal: async () => record,
    saveProposal: async (nextRecord) => {
      saved.push(nextRecord);
      return nextRecord;
    },
    executor: async (toolCall) => ({ ok: true, toolCall }),
  };

  const prepare = await handleSlackGtmCommand(parseSlackGtmCommand("gtm prepare latest"), options);
  assert.equal(prepare.includes(record.proposal_id), true);
  assert.equal(prepare.includes("approve gtm write latest"), true);

  const approval = await handleSlackGtmCommand(parseSlackGtmCommand("approve gtm write latest"), options);
  assert.equal(approval.includes("executed"), true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, "executed");
  assert.equal(saved[0].last_result.status, "executed");
  assert.equal(saved[0].last_command.approval_phrase, "TAK_GTM_WRITE");
});

test("builds implementation deep link with audit id", () => {
  const previous = process.env.PUBLIC_BASE_URL;
  delete process.env.PUBLIC_BASE_URL;
  try {
    assert.equal(
      implementationUrl("adlume-co-1778583567359", { headers: { host: "demo.example", "x-forwarded-proto": "https" } }),
      "https://demo.example/?audit_id=adlume-co-1778583567359#implementation",
    );
  } finally {
    if (previous !== undefined) process.env.PUBLIC_BASE_URL = previous;
  }
});

test("keeps Slack OAuth return paths local and preserves audit plan target", () => {
  assert.equal(safeLocalReturnPath("/?audit_id=adlume-co-1778583567359&view=plan#result"), "/?audit_id=adlume-co-1778583567359&view=plan#result");
  assert.equal(safeLocalReturnPath("https://evil.example/#result"), "/");
  assert.equal(
    addSlackConnectedSignal("/?audit_id=adlume-co-1778583567359&view=plan#result"),
    "/?audit_id=adlume-co-1778583567359&view=plan&slack=connected#result",
  );
});

test("Pipedream connector success returns to the main screen", () => {
  const previous = process.env.PUBLIC_BASE_URL;
  delete process.env.PUBLIC_BASE_URL;
  const req = { headers: { host: "demo.example", "x-forwarded-proto": "https" } };
  try {
    assert.equal(connectorConnectedReturnUrl(req, "google", "connected"), "https://demo.example/?ads=google_connected");
    assert.equal(connectorConnectedReturnUrl(req, "meta", "connected"), "https://demo.example/?ads=meta_connected");
    assert.equal(connectorConnectedReturnUrl(req, "slack", "connected"), "https://demo.example/?slack=connected");
    assert.equal(connectorConnectedReturnUrl(req, "google", "error"), "https://demo.example/?ads=google_error#connect");
  } finally {
    if (previous !== undefined) process.env.PUBLIC_BASE_URL = previous;
  }
});

test("Slack message target prefers the tester workspace before global fallback", () => {
  assert.equal(slackMessageTarget({
    authed_user: { id: "U12345" },
  }, {}), "U12345");
  assert.equal(slackMessageTarget({
    authed_user: { id: "U12345" },
    default_channel_id: "C12345",
  }, {}), "C12345");
  assert.equal(slackMessageTarget({
    authed_user: { id: "U12345" },
  }, { SLACK_CHANNEL_ID: "C99999" }), "U12345");
  assert.equal(slackMessageTarget({}, { SLACK_CHANNEL_ID: "C99999" }), "C99999");
  assert.equal(slackMessageTarget({}, { SLACK_CHANNEL_ID: "C99999" }, { allowGlobalChannel: false }), "");
});

test("returns empty string when URL is missing", () => {
  assert.equal(extractUrlFromSlackText("audit the current site"), "");
});

test("normalizes full audit selected sources", () => {
  assert.deepEqual(normalizeAuditOptions({
    mode: "full",
    selected_sources: ["GA4", "Slack", "Meta Ads", "Unknown", "GA4", ""],
    provider_account_filters: { "Meta Ads": "Firmowy Rajd Rowerowy", Slack: "ignored" },
  }), {
    mode: "full",
    selected_sources: ["GA4", "Slack", "Meta Ads"],
    marketing_sources: ["GA4", "Meta Ads"],
    provider_account_filters: { "Meta Ads": "Firmowy Rajd Rowerowy" },
    provider_data_status: "requested_not_connected",
  });
});

test("falls back to site audit for invalid mode and sources", () => {
  assert.deepEqual(normalizeAuditOptions({
    mode: "write",
    selected_sources: ["Unknown"],
  }), {
    mode: "site",
    selected_sources: [],
    marketing_sources: [],
    provider_account_filters: {},
    provider_data_status: "not_requested",
  });
});

test("audit prompt carries the v1 output contract", () => {
  const prompt = auditPrompt({
    url: "https://adlume.co/",
    signals: {
      title: "AdLume",
      description: "AI performance audit",
      headings: { h1: ["AdLume"] },
      ctas: ["Get Your Free Audit"],
      forms: 0,
      trackingHints: { gtm: false, ga4: false, metaPixel: false },
      pricingSignals: true,
      conversionSignals: true,
      wordCount: 300,
      links: [],
      textSample: "Connect Google or Meta Ads and get a prioritized task list.",
    },
    screenshot: { status: "captured" },
    auditOptions: { mode: "full", selected_sources: ["Google Ads", "Meta Ads"], provider_data_status: "partial" },
    providerEvidence: {
      status: "partial",
      claims: [{ provider: "Meta Ads", text: "Meta spend exists." }],
      missing_fields: ["Validated conversion mapping"],
    },
  });

  assert.equal(prompt.includes("Audit Contract v1"), true);
  assert.equal(prompt.includes('"source_coverage"'), true);
  assert.equal(prompt.includes('"findings"'), true);
  assert.equal(prompt.includes("backend will build the scorecard"), true);
  assert.equal(prompt.includes("Do not include Slack notification as an audit task"), true);
});

test("normalizes audit output into scorecard-backed repair tasks", () => {
  const output = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Meta conversions need validation.",
    what_works: ["CTA is visible."],
    what_does_not_work: ["No obvious GTM/GA4 script detected in public HTML."],
    recommendations: ["Validate conversion mapping."],
    missing_data: [],
    decision_needed: "Approve repair plan.",
    tasks: [
      { id: "T1", title: "Check tracking", type: "prepare_tracking_checklist", status: "proposed", risk: "low", why: "Tracking proof is missing." },
      { id: "T2", title: "Notify Slack", type: "send_slack_update", status: "proposed", risk: "low", why: "Report status." },
    ],
    confidence: "medium",
    model_used: "test",
  }, {
    auditOptions: { mode: "full", selected_sources: ["Meta Ads", "GTM"], provider_data_status: "partial" },
    screenshot: { status: "captured" },
    signals: {
      trackingHints: { gtm: false, ga4: false, metaPixel: false },
      ctas: ["Get Your Free Audit"],
    },
    providerEvidence: {
      status: "partial",
      items: [{
        provider: "Meta Ads",
        status: "partial",
        data_quality: { efficiency_claims: "blocked_until_mapping_validated" },
      }],
    },
  });

  assert.equal(output.audit_contract_version, "audit_contract_v1");
  assert.equal(output.audit_scorecard.version, "audit_scorecard_v1");
  assert.equal(Number.isInteger(output.audit_scorecard.score), true);
  assert.equal(output.audit_scorecard.sections.length, 4);
  assert.equal(output.audit_scorecard.sections.some((source) => source.label === "Website"), true);
  assert.equal(output.audit_scorecard.sections.some((source) => source.label === "Meta Ads"), true);
  assert.equal(output.source_coverage.some((source) => source.source === "Meta Ads" && source.limitations.some((item) => item.includes("CPA/ROAS"))), true);
  assert.equal(output.findings.some((finding) => finding.area === "conversion_mapping" && finding.confidence === "high"), true);
  assert.equal(output.tasks.length > 0 && output.tasks.length <= 5, true);
  assert.equal(output.tasks.filter((task) => ["tracking", "conversion_mapping"].includes(task.finding_area)).length, 1);
  assert.equal(output.tasks.some((task) => task.title === "Validate conversion chain"), true);
  assert.equal(output.tasks.some((task) => task.type === "send_slack_update"), false);
  assert.equal(output.tasks.every((task) => task.source && task.section && task.check_id), true);
  assert.equal(output.tasks.every((task) => task.outcome && task.done), true);
  assert.equal(output.tasks.some((task) => task.manual_review_required === true), true);
  assert.equal(output.conversion_mapping_status.status, "needs_validation");
  assert.equal(output.conversion_mapping_status.blocked_decisions.includes("CPA/ROAS conclusions"), true);
  const metaSection = output.audit_scorecard.sections.find((source) => source.label === "Meta Ads");
  const metaChecks = metaSection.groups.flatMap((group) => group.checks);
  assert.equal(metaChecks.find((check) => check.id === "meta_ads_event_mapping").manual_review_required, true);
  assert.equal(metaChecks.find((check) => check.id === "meta_ads_spend").manual_review_required, false);
  assert.equal(output.missing_data.length > 0, true);
});

test("conversion mapping status explains candidate event and blocked decisions", () => {
  const status = buildConversionMappingStatus({
    selected_sources: ["Meta Ads", "Google Ads"],
    website: {
      signals: {
        ctas: ["Book a demo"],
        forms: 1,
        trackingHints: { gtm: true, ga4: true, metaPixel: true },
      },
    },
    provider_evidence: {
      items: [{
        provider: "Meta Ads",
        status: "partial",
        data_quality: {
          efficiency_claims: "blocked_until_mapping_validated",
          conversion_breakdown: { leads: 4, purchases: 1 },
        },
      }],
    },
  });

  assert.equal(status.status, "needs_validation");
  assert.equal(status.primary_conversion_intent, "lead");
  assert.equal(status.candidate_event.name, "Lead");
  assert.equal(status.blocked_decisions.includes("scale, pause, or budget moves"), true);
  assert.equal(status.next_checklist.some((item) => item.includes("Map that goal")), true);
});

test("conversion mapping confirmation validates candidate event without provider writes", () => {
  const status = buildConversionMappingStatus({
    audit_id: "adlume-co-1778568424972",
    selected_sources: ["Meta Ads"],
    website: {
      signals: {
        ctas: ["Start free trial"],
        trackingHints: { gtm: true, ga4: true, metaPixel: true },
      },
    },
    provider_evidence: {
      items: [{
        provider: "Meta Ads",
        status: "partial",
        data_quality: {
          efficiency_claims: "blocked_until_mapping_validated",
          conversion_breakdown: { registration: 3 },
        },
      }],
    },
    conversion_mapping_confirmation: {
      audit_id: "adlume-co-1778568424972",
      status: "confirmed",
      event_name: "CompleteRegistration",
      business_goal: "lead",
      source: "slack_thread",
      confirmed_at: "2026-05-22T10:00:00.000Z",
      updated_at: "2026-05-22T10:00:00.000Z",
    },
  });

  assert.equal(status.status, "validated");
  assert.equal(status.candidate_event.name, "CompleteRegistration");
  assert.equal(status.candidate_event.confidence, "confirmed");
  assert.equal(status.blocked_decisions.length, 0);
  assert.equal(status.confirmation.business_goal, "lead");
  assert.equal(status.summary.includes("as lead"), true);
});

test("normalizes and parses human conversion mapping confirmations", () => {
  const normalized = normalizeConversionMappingConfirmation({
    audit_id: " adlume-co-1778568424972 ",
    status: "tak",
    event: " CompleteRegistration ",
    goal: " lead ",
    source: "slack_thread",
  });

  assert.equal(normalized.audit_id, "adlume-co-1778568424972");
  assert.equal(normalized.status, "confirmed");
  assert.equal(normalized.event_name, "CompleteRegistration");
  assert.equal(normalized.business_goal, "lead");
  assert.equal(normalized.error, "");

  assert.deepEqual(parseConversionMappingConfirmation("tak, CompleteRegistration = lead"), {
    status: "confirmed",
    event_name: "CompleteRegistration",
    business_goal: "lead",
    provider: "Meta Ads",
    source: "slack_thread",
  });
});

test("source coverage does not treat campaign inventory as spend or conversion proof", () => {
  const output = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Meta has inventory but no recent performance metrics.",
    decision_needed: "Review missing performance proof.",
    confidence: "medium",
  }, {
    screenshot: { status: "captured" },
    signals: {
      trackingHints: {},
      ctas: ["Book demo"],
      headings: { h1: ["AdLume"], h2: [] },
      links: [],
    },
    providerEvidence: {
      status: "partial",
      items: [{
        provider: "Meta Ads",
        status: "partial",
        metrics: { spend: null, clicks: null, impressions: null, conversions: null },
        top_campaigns: [{ label: "Prospecting" }],
        missing_fields: ["metrics.spend_or_clicks_or_impressions", "metrics.conversions_or_results"],
        data_quality: { efficiency_claims: "blocked_until_mapping_validated", objective_summary: [] },
      }],
    },
  });

  const metaCoverage = output.source_coverage.find((source) => source.source === "Meta Ads");
  assert.deepEqual(metaCoverage.used_for, ["campaign context"]);
  assert.equal(metaCoverage.limitations.includes("metrics.spend_or_clicks_or_impressions"), true);
});

test("audit task catalog imports Adloom task counts and manual-review display rule", async () => {
  const catalog = JSON.parse(await readFile(new URL("../data/audit-task-catalog.json", import.meta.url), "utf8"));
  assert.deepEqual(catalog.summary.counts, {
    google_ads_one_time: 117,
    meta_ads_one_time: 119,
    google_ads_recurring: 92,
    meta_ads_recurring: 58,
    total: 386,
  });
  assert.equal(catalog.summary.display_rule.includes("Needs manual review"), true);
  assert.equal(catalog.summary.display_rule.includes("API-checkable tasks should not show a technical label"), true);
  assert.equal(catalog.tasks.length, 386);
  assert.equal(catalog.tasks.find((task) => task.title === "Auto-Tagging Verification").manual_review_required, false);
  assert.equal(catalog.tasks.find((task) => task.title === "Auto-Apply Settings Audit").manual_review_required, true);
});

test("scorecard expands Google Ads with Adloom one-time and campaign-triggered recurring checks", () => {
  const withoutCampaign = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Google Ads needs account review.",
    findings: [{
      id: "F1",
      area: "paid_performance",
      severity: "medium",
      claim: "Google Ads proof is partial.",
      evidence: [{ source: "Google Ads", status: "observed", detail: "Read-only source exists." }],
      confidence: "medium",
      next: "Review the account.",
    }],
    decision_needed: "Review Google Ads.",
    confidence: "medium",
  }, {
    screenshot: { status: "captured" },
    signals: { trackingHints: {}, ctas: ["Book demo"], headings: { h1: ["AdLume"], h2: [] }, links: [] },
    providerEvidence: {
      status: "partial",
      items: [{
        provider: "Google Ads",
        status: "partial",
        metrics: { spend: 0, clicks: 0, impressions: 0 },
      }],
    },
  });
  const googleWithoutCampaign = withoutCampaign.audit_scorecard.sections.find((section) => section.label === "Google Ads");
  const oneTimeChecks = googleWithoutCampaign.groups.flatMap((group) => group.checks).filter((check) => check.catalog_task_id && check.cadence === "one_time");
  const recurringWithoutCampaign = googleWithoutCampaign.groups.flatMap((group) => group.checks).filter((check) => check.catalog_task_id && check.cadence === "recurring");
  assert.equal(oneTimeChecks.length, 117);
  assert.equal(recurringWithoutCampaign.length, 0);
  assert.equal(oneTimeChecks.some((check) => check.score_weight === 3), true);

  const withCampaign = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Google Ads needs recurring hygiene.",
    findings: [{
      id: "F1",
      area: "paid_performance",
      severity: "medium",
      claim: "Google Ads campaign proof exists.",
      evidence: [{ source: "Google Ads", status: "observed", detail: "Top campaign exists." }],
      confidence: "medium",
      next: "Queue recurring hygiene.",
    }],
    decision_needed: "Review Google Ads.",
    confidence: "medium",
  }, {
    screenshot: { status: "captured" },
    signals: { trackingHints: {}, ctas: ["Book demo"], headings: { h1: ["AdLume"], h2: [] }, links: [] },
    providerEvidence: {
      status: "partial",
      items: [{
        provider: "Google Ads",
        status: "partial",
        metrics: { spend: 10, clicks: 4, impressions: 100 },
        top_campaigns: [{ label: "Brand Search" }],
      }],
    },
  });
  const googleWithCampaign = withCampaign.audit_scorecard.sections.find((section) => section.label === "Google Ads");
  const recurringWithCampaign = googleWithCampaign.groups.flatMap((group) => group.checks).filter((check) => check.catalog_task_id && check.cadence === "recurring");
  assert.equal(recurringWithCampaign.length, 92);
});

test("repair plan groups audit checks by source section instead of single loose checks", () => {
  const output = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Measurement needs grouped repair.",
    findings: [{
      id: "F1",
      area: "conversion_mapping",
      severity: "high",
      claim: "Tracking proof is incomplete.",
      evidence: [{ source: "Website tracking", status: "missing", detail: "No source of truth." }],
      confidence: "high",
      next: "Repair measurement section.",
    }],
    decision_needed: "Review grouped plan.",
    confidence: "medium",
  }, {
    screenshot: { status: "captured" },
    signals: {
      trackingHints: {},
      ctas: ["Book demo"],
      headings: { h1: ["AdLume"], h2: [] },
      links: [],
    },
    providerEvidence: {
      status: "not_requested",
      items: [],
    },
  });

  assert.equal(output.tasks.length <= 5, true);
  assert.equal(output.tasks.some((task) => task.check_count > 1 && task.check_ids.length > 1), true);
  assert.equal(output.tasks.some((task) => task.source === "Website tracking"), true);
  assert.equal(output.tasks.every((task) => !/proof/i.test(task.title)), true);
});

test("repair plan does not turn disconnected ad accounts into proof tasks", () => {
  const output = normalizeAuditOutput({
    executive_summary: "Audit ready.",
    primary_blocker: "Website tracking needs repair before ad account decisions.",
    findings: [{
      id: "F1",
      area: "tracking",
      severity: "high",
      claim: "Tracking is not verified.",
      evidence: [{ source: "Website tracking", status: "missing", detail: "No Meta Pixel." }],
      confidence: "high",
      next: "Repair tracking first.",
    }],
    decision_needed: "Review website repairs.",
    confidence: "medium",
  }, {
    screenshot: { status: "captured" },
    signals: {
      trackingHints: {},
      ctas: ["Book demo"],
      headings: { h1: ["AdLume"], h2: [] },
      links: [],
    },
    providerEvidence: {
      status: "requested_not_connected",
      requested_sources: ["Google Ads", "Meta Ads"],
      items: [
        { provider: "Google Ads", status: "requested_not_connected", metrics: {} },
        { provider: "Meta Ads", status: "requested_not_connected", metrics: {} },
      ],
    },
  });

  assert.equal(output.tasks.length > 0, true);
  assert.equal(output.tasks.some((task) => /Connect .*proof/i.test(task.title)), false);
  assert.equal(output.tasks.some((task) => /conversion proof/i.test(task.title)), false);
  assert.equal(output.tasks.some((task) => ["Google Ads", "Meta Ads"].includes(task.source)), false);
  assert.equal(output.tasks.some((task) => task.source === "Website tracking" || task.source === "Website"), true);
});

test("validates plan approval audit ids before reading state", () => {
  assert.deepEqual(normalizeAuditId(" adlume-co-1778568424972 "), {
    audit_id: "adlume-co-1778568424972",
    error: "",
  });
  assert.equal(normalizeAuditId("").error.includes("audit_id is required"), true);
  assert.equal(normalizeAuditId("../secret").error, "audit_id is invalid.");
});

test("Pipedream Connect creates a replayable Google Ads connect link", async () => {
  const calls = [];
  const env = {
    PIPEDREAM_CLIENT_ID: "client",
    PIPEDREAM_CLIENT_SECRET: "secret",
    PIPEDREAM_PROJECT_ID: "proj_123",
    PIPEDREAM_ENVIRONMENT: "development",
    PIPEDREAM_EXTERNAL_USER_ID: "tester-1",
  };
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/oauth/token")) {
      return new Response(JSON.stringify({ access_token: "access-token" }), { status: 200 });
    }
    if (String(url).includes("/connect/apps")) {
      return new Response(JSON.stringify({ data: [{ name_slug: "google_ads", name: "Google Ads" }] }), { status: 200 });
    }
    return new Response(JSON.stringify({
      token: "ctok_123",
      connect_link_url: "https://pipedream.com/_static/connect.html?connectLink=true",
      expires_at: "2026-05-13T12:00:00Z",
    }), { status: 200 });
  };

  const client = createPipedreamConnectClient(env, fetchImpl);
  const link = await client.createConnectLink("google", {
    successRedirectUri: "https://app.example/success",
  });

  assert.equal(link.app_slug, "google_ads");
  assert.equal(link.authorization_url.includes("token=ctok_123"), true);
  assert.equal(link.authorization_url.includes("app=google_ads"), true);
  assert.equal(JSON.parse(calls[1].options.body).external_user_id, "tester-1");
  const apps = await client.listApps({ q: "google ads" });
  assert.equal(apps.data[0].name_slug, "google_ads");
});

test("Pipedream Connect maps Google, Meta, and Slack to known app slugs", () => {
  assert.equal(pipedreamAppSlugForProvider("google", {}), "google_ads");
  assert.equal(pipedreamAppSlugForProvider("meta", {}), "facebook_graph_api");
  assert.equal(pipedreamAppSlugForProvider("slack", {}), "slack_v2");
  assert.equal(pipedreamConnectStatus({
    PIPEDREAM_CLIENT_ID: "client",
    PIPEDREAM_CLIENT_SECRET: "secret",
    PIPEDREAM_PROJECT_ID: "proj_123",
  }).configured, true);
});

test("managed external connector payload gives the dashboard a real action", () => {
  const payload = managedConnectorActionPayload("google", {
    authProvider: "pipeboard",
    source: "pipeboard_mcp",
    configured: true,
    message: "Google Ads jest ogarniany przez Pipeboard.",
    connectUrl: "https://mcp.pipeboard.co/auth/signin",
    returnPath: "/?ads=google_connected",
  });

  assert.equal(payload.status, "configured_externally");
  assert.equal(payload.external_url, "https://mcp.pipeboard.co/auth/signin");
  assert.equal(payload.return_path, "/?ads=google_connected");
  assert.equal(payload.write_policy, "read_only_mcp_no_external_writes");
});

test("mock ads connector mode keeps Google and Meta in handoff without external redirect", () => {
  assert.equal(adsConnectorMockModeEnabled({ LUMY_ADS_CONNECT_MODE: "mock" }), true);
  assert.equal(adsConnectorMockModeEnabled({ LUMY_ADS_CONNECT_MODE: "handoff" }), true);
  assert.equal(adsConnectorMockModeEnabled({ LUMY_ADS_CONNECT_MODE: "live" }), false);

  const readiness = mockAdsIntegrationReadiness();
  assert.equal(readiness.source, "mock_ads_handoff");
  assert.equal(readiness.full_audit_ready, false);
  assert.equal(readiness.providers.google_ads.auth_provider, "mock");
  assert.equal(readiness.providers.meta_ads.mock_mode, true);
  assert.deepEqual(readiness.active_ads_provider.order, ["mock:google", "mock:meta"]);

  const payload = mockConnectorActionPayload("google");
  assert.equal(payload.status, "mock_pending_implementation");
  assert.equal(payload.auth_provider, "mock");
  assert.equal(Object.hasOwn(payload, "external_url"), false);
  assert.equal(payload.write_policy, "mock_no_external_writes");
});

test("frontend handles managed external connector responses without dead toast", async () => {
  const script = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(script, /payload\.external_url \|\| payload\.management_url \|\| payload\.connect_url/);
  assert.match(script, /payload\.status === "configured_externally"/);
  assert.match(script, /Open Pipeboard/);
  assert.match(script, /payload\.status === "mock_pending_implementation"/);
  assert.match(script, /provider\.mock_mode \|\| provider\.auth_provider === "mock"/);
});

test("Pipedream Connect uses per-tester external users when provided", async () => {
  const calls = [];
  const env = {
    PIPEDREAM_CLIENT_ID: "client",
    PIPEDREAM_CLIENT_SECRET: "secret",
    PIPEDREAM_PROJECT_ID: "proj_123",
    PIPEDREAM_ENVIRONMENT: "development",
    PIPEDREAM_EXTERNAL_USER_ID: "env-fallback",
  };
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/oauth/token")) {
      return new Response(JSON.stringify({ access_token: "access-token" }), { status: 200 });
    }
    return new Response(JSON.stringify({
      token: "ctok_456",
      connect_link_url: "https://pipedream.com/_static/connect.html?connectLink=true",
    }), { status: 200 });
  };

  assert.equal(pipedreamExternalUserId(env, "tester_123"), "tester_123");
  assert.equal(pipedreamExternalUserId(env), "env-fallback");

  const client = createPipedreamConnectClient(env, fetchImpl);
  await client.createConnectLink("slack", { externalUserId: "tester_123" });
  assert.equal(JSON.parse(calls[1].options.body).external_user_id, "tester_123");
});

test("tester cookie parser only accepts scoped tester ids", () => {
  assert.equal(testerIdFromCookieHeader("lumy_tester_id=tester_123456789012; other=x"), "tester_123456789012");
  assert.equal(testerIdFromCookieHeader("lumy_tester_id=../bad"), "");
});

test("Pipedream proxy request scopes Slack calls to the tester account", async () => {
  const calls = [];
  const env = {
    PIPEDREAM_CLIENT_ID: "client",
    PIPEDREAM_CLIENT_SECRET: "secret",
    PIPEDREAM_PROJECT_ID: "proj_123",
  };
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/oauth/token")) {
      return new Response(JSON.stringify({ access_token: "access-token" }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, channel: "U123" }), { status: 200 });
  };

  const client = createPipedreamConnectClient(env, fetchImpl);
  await client.proxyRequest({
    externalUserId: "tester_123",
    accountId: "apn_123",
    url: "https://slack.com/api/chat.postMessage",
    method: "POST",
    body: { channel: "U123", text: "hello" },
  });

  const proxyUrl = new URL(calls[1].url);
  assert.equal(proxyUrl.pathname.startsWith("/v1/connect/proj_123/proxy/"), true);
  assert.equal(proxyUrl.searchParams.get("external_user_id"), "tester_123");
  assert.equal(proxyUrl.searchParams.get("account_id"), "apn_123");
  assert.deepEqual(JSON.parse(calls[1].options.body), { channel: "U123", text: "hello" });
});

test("Pipedream Slack targets try configured channel, account id, then auth user", () => {
  assert.deepEqual(pipedreamSlackTargetCandidates({
    env: { LUMY_PIPEDREAM_SLACK_CHANNEL_ID: "C123" },
    status: { external_id: "U456" },
    auth: { user_id: "U789" },
  }), [
    { channel: "C123", source: "configured_channel" },
    { channel: "U456", source: "pipedream_external_id" },
    { channel: "U789", source: "auth_user_id" },
  ]);

  assert.deepEqual(pipedreamSlackTargetCandidates({
    env: {},
    status: { external_id: "U456" },
    auth: { user_id: "U456" },
  }), [
    { channel: "U456", source: "pipedream_external_id" },
  ]);
});

test("normalizes editable context payloads safely", () => {
  assert.deepEqual(normalizeContextPayload({
    audit_id: " adlume-co-1778568424972 ",
    answers: { offer: "Ad audits", ignored: "nope" },
    user_notes: "  Primary event = Lead Submit\r\nOwner = Marek  ",
  }), {
    audit_id: "adlume-co-1778568424972",
    answers: { offer: "Ad audits" },
    user_notes: "Primary event = Lead Submit\nOwner = Marek",
    error: "",
  });
  assert.equal(normalizeContextPayload({ audit_id: "../secret", user_notes: "x" }).error, "audit_id is invalid.");
  assert.equal(normalizeContextPayload({ audit_id: "ok", user_notes: "x".repeat(4001) }).error.includes("too long"), true);
  assert.equal(normalizeContextPayload({ audit_id: "ok", answers: { offer: "x".repeat(1201) } }).error.includes("too long"), true);
});

test("builds editable decision context from audit evidence", () => {
  const context = buildDecisionContext({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    selected_sources: ["Google Ads", "Meta Ads"],
    website: {
      signals: {
        title: "AdLume",
        trackingHints: { gtm: false, ga4: false, metaPixel: false },
      },
    },
    provider_evidence: {
      status: "partial",
      available_sources: ["Meta Ads"],
      missing_fields: ["Google Ads account proof"],
      items: [{
        provider: "Meta Ads",
        status: "partial",
        metrics: { spend: 400, clicks: 300, impressions: 18000, conversions: 10, currency: "PLN" },
        data_quality: { efficiency_claims: "blocked_until_mapping_validated" },
      }],
    },
    audit: {
      missing_data: ["Primary conversion event mapping"],
    },
  }, {
    user_notes: "Use Purchase only after GTM proof.",
  });

  assert.equal(context.audit_id, "adlume-co-1778568424972");
  assert.equal(context.source_summary.some((source) => source.label === "Website" && source.detail.includes("AdLume")), true);
  assert.equal(context.source_summary.some((source) => source.label === "Meta Ads" && source.detail.includes("400 PLN")), true);
  assert.equal(context.assumptions.some((item) => item.includes("Meta conversion numbers")), true);
  assert.equal(context.anomaly_flags.some((flag) => flag.title.includes("unvalidated conversions")), true);
  assert.equal(context.anomaly_flags.some((flag) => flag.title.includes("Tracking is not visible")), true);
  assert.equal(context.company_context.questions.some((question) => question.id === "offer"), true);
  assert.equal(context.company_context.questions.some((question) => question.id === "budget" && question.answer.includes("400 PLN")), true);
  assert.equal(context.missing_proof.some((item) => item.includes("Primary conversion event")), true);
  assert.equal(context.blocked_actions.some((item) => item.includes("No Google Ads or Meta Ads writes")), true);
  assert.equal(context.user_notes, "Use Purchase only after GTM proof.");
});

test("infers likely ad-platform conversion event before asking the user", () => {
  const context = buildDecisionContext({
    audit_id: "adlume-co-1778568424973",
    url: "https://shop.example/",
    website: {
      signals: {
        title: "Shop",
        ctas: ["Buy now", "Checkout"],
        forms: false,
        trackingHints: { gtm: true, ga4: true, metaPixel: true },
      },
    },
    provider_evidence: {
      status: "partial",
      available_sources: ["Meta Ads"],
      items: [{
        provider: "Meta Ads",
        status: "partial",
        metrics: { spend: 400, clicks: 300, impressions: 18000, conversions: 10, currency: "PLN" },
        data_quality: {
          efficiency_claims: "blocked_until_mapping_validated",
          conversion_breakdown: { purchases: 8, leads: 1, initiate_checkout: 4 },
        },
      }],
    },
    audit: { missing_data: ["Validated Meta Ads conversion event mapping."] },
  });

  const mapping = context.company_context.questions.find((question) => question.id === "meta_event_mapping");
  assert.equal(mapping.status, "inferred");
  assert.equal(mapping.answer.includes("Likely primary event: Purchase"), true);
  assert.equal(mapping.answer.includes("Confidence: high"), true);
  assert.equal(mapping.evidence.some((item) => item.source === "Lumy inference"), true);
});

test("company context keeps client-confirmed answers separate from inferred facts", () => {
  const context = buildDecisionContext({
    audit_id: "adlume-co-1778568424972",
    url: "https://example.com/",
    selected_sources: [],
    website: {
      signals: {
        title: "Example Co",
        ctas: ["Book a demo"],
        trackingHints: { gtm: true, ga4: false, metaPixel: false },
      },
    },
    provider_evidence: { available_sources: [], items: [] },
    audit: { missing_data: [] },
  }, {
    answers: {
      persona: "B2B SaaS founders with active paid acquisition.",
      market: "US and UK.",
    },
  });

  const persona = context.company_context.questions.find((question) => question.id === "persona");
  const market = context.company_context.questions.find((question) => question.id === "market");
  const offer = context.company_context.questions.find((question) => question.id === "offer");
  assert.equal(persona.status, "confirmed");
  assert.equal(persona.answer, "B2B SaaS founders with active paid acquisition.");
  assert.equal(market.status, "confirmed");
  assert.equal(offer.status, "inferred");
  assert.equal(context.company_context.completion.confirmed, 2);
});

test("company context avoids raw rendered source artifacts", () => {
  const context = buildDecisionContext({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    selected_sources: [],
    website: {
      signals: {
        title: "Adlume",
        ctas: [
          "Connect Google",
          "Get Your Free Audit",
          "Your first audit takes 15 seconds",
          "Connect Google or Meta Ads and get a prioritized task list before your coffee gets cold",
        ],
        textSample: "Try for free : true, : false, src: , weight: , children: No credit card required 30-day money-back guarantee",
        trackingHints: { gtm: false, ga4: false, metaPixel: false },
        pricingSignals: true,
      },
    },
    provider_evidence: { available_sources: [], items: [] },
    audit: { missing_data: [] },
  });

  const offer = context.company_context.questions.find((question) => question.id === "offer");
  const conversion = context.company_context.questions.find((question) => question.id === "primary_conversion");
  const pricing = context.company_context.questions.find((question) => question.id === "pricing_model");
  assert.equal(offer.answer, "Connect Google or Meta Ads and get a prioritized task list before your coffee gets cold");
  assert.equal(conversion.answer, "Get Your Free Audit");
  assert.equal(pricing.answer.includes(": true"), false);
  assert.equal(pricing.answer.includes("children:"), false);
});

test("detects local anomaly flags from provider and tracking evidence", () => {
  const flags = detectAuditAnomalies({
    selected_sources: ["Meta Ads", "GTM"],
    website: {
      signals: {
        ctas: ["Get Your Free Audit"],
        forms: 0,
        trackingHints: { gtm: false, ga4: false, metaPixel: false },
      },
    },
    provider_evidence: {
      items: [
        {
          provider: "Meta Ads",
          status: "partial",
          metrics: { spend: 1000, conversions: 0, currency: "PLN" },
          data_quality: { efficiency_claims: "blocked_until_mapping_validated" },
          top_campaigns: [{ label: "Prospecting", spend: 700 }],
        },
        {
          provider: "GTM",
          status: "requested_not_connected",
          missing_fields: ["GTM read adapter is not implemented yet"],
        },
      ],
    },
  });

  assert.equal(flags.some((flag) => flag.severity === "high" && flag.title.includes("zero reported conversions")), true);
  assert.equal(flags.some((flag) => flag.title.includes("spend is concentrated")), true);
  assert.equal(flags.some((flag) => flag.title.includes("GTM proof is missing")), true);
  assert.equal(flags.some((flag) => flag.title.includes("CTA exists")), true);
});

test("bottleneck selector chooses wasted spend over a lower-priority first task", () => {
  const audit = {
    audit_id: "demo-audit",
    url: "https://example.com",
    audit: {
      findings: [{
        id: "F_SPEND",
        area: "paid_performance",
        severity: "high",
        confidence: "high",
        claim: "Irrelevant search terms are wasting budget.",
        next: "Exclude the obvious irrelevant search terms.",
        evidence: [{ source: "Google Ads", status: "observed", detail: "Search term report contains irrelevant queries." }],
      }],
      tasks: [{
        id: "T_TRACKING",
        title: "Validate conversion mapping",
        type: "prepare_tracking_checklist",
        risk: "low",
        actions: ["Confirm the primary conversion event."],
      }],
    },
  };

  const bottleneck = selectPrimaryBottleneck(audit);
  assert.equal(bottleneck.family, "wasted_spend");
  assert.equal(bottleneck.issue, "Irrelevant search terms are wasting budget.");
  assert.equal(bottleneck.priority, "high");

  const payload = buildBottleneckSlackPayload(audit);
  assert.equal(payload.client_message.includes("Irrelevant search terms are wasting budget."), true);
  assert.equal(payload.client_message.includes("Napisz `approve latest`"), false);
  assert.equal(payload.operator_payload.trigger_type, "wasted_spend");
  assert.equal(payload.operator_payload.approval_required, true);
});

test("bottleneck selector returns stable account when no candidate exists", () => {
  const bottleneck = selectPrimaryBottleneck({
    audit_id: "stable-audit",
    url: "https://example.com",
    audit: { findings: [], tasks: [] },
  });

  assert.equal(bottleneck.family, "stable_account");
  assert.equal(bottleneck.approval_required, false);
  assert.equal(watchSlackMessage({ checks: [] }).includes("Nie widzę teraz pożaru."), true);
});

test("operator plan-ready Slack message uses selected bottleneck, not first task order", () => {
  const message = operatorSlackMessage("plan_ready", {
    audit: {
      audit_id: "demo-audit",
      url: "https://example.com",
      audit: {
        findings: [{
          id: "F_SPEND",
          area: "paid_performance",
          severity: "high",
          confidence: "high",
          claim: "Irrelevant search terms are wasting budget.",
          next: "Exclude the obvious irrelevant search terms.",
          evidence: [{ source: "Google Ads", status: "observed", detail: "Search terms are available." }],
        }],
        tasks: [{
          id: "T_TRACKING",
          title: "Validate conversion mapping",
          type: "prepare_tracking_checklist",
          risk: "low",
        }],
      },
    },
    req: { headers: { host: "demo.example", "x-forwarded-proto": "https" } },
  });

  assert.equal(message.includes("Mam kilka wniosków odnośnie kampanii."), true);
  assert.equal(message.includes("Validate conversion mapping"), false);
  assert.equal(message.includes("Napisz `approve latest`"), false);
  assert.equal(message.includes("Mam też rekomendacje i plan naprawczy ;)"), true);
  assert.equal(message.includes("No changes were made"), false);
});

test("generic Slack why message explains evidence, missing proof, and safety", () => {
  const message = whySlackMessage({
    audit_id: "demo-audit",
    url: "https://example.com",
    provider_evidence: {
      missing_fields: ["Validated Meta Ads conversion event mapping."],
    },
    audit: {
      missing_data: ["Primary conversion still needs confirmation."],
      findings: [{
        id: "F_SPEND",
        area: "paid_performance",
        severity: "high",
        confidence: "high",
        claim: "Irrelevant search terms are wasting budget.",
        next: "Exclude the obvious irrelevant search terms.",
        evidence: [{ source: "Google Ads", status: "observed", detail: "Search terms are available." }],
      }],
      tasks: [{ id: "T_TRACKING", title: "Validate conversion mapping", type: "prepare_tracking_checklist" }],
    },
  });

  assert.equal(message.includes("Jasne, pokazuję, dlaczego wybrałem właśnie ten temat."), true);
  assert.equal(message.includes("Dlaczego ten temat pierwszy: Irrelevant search terms are wasting budget."), true);
  assert.equal(message.includes("Na czym to opieram:"), true);
  assert.equal(message.includes("- Google Ads: Mam dostęp do zapytań w Google Ads"), true);
  assert.equal(message.includes("Czego jeszcze nie wiem na pewno:"), true);
  assert.equal(message.includes("Trzeba jeszcze potwierdzić, która konwersja jest faktycznie leadem albo sprzedażą."), true);
  assert.equal(message.includes("Brakuje potwierdzonego mapowania eventu konwersji w Meta Ads."), true);
  assert.equal(message.includes("Najbezpieczniejszy następny krok: wykluczyć oczywiście nietrafione zapytania"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
  assert.equal(message.includes("bebeszki"), false);
  assert.equal(message.includes("efficiency_claims"), false);
  assert.equal(message.includes("No changes were made"), false);
});

test("approval Slack report stays short and business-first", () => {
  const message = approvalSlackMessage({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    website: {
      signals: {
        ctas: ["Get Your Free Audit"],
        forms: 0,
        trackingHints: { gtm: false, ga4: false, metaPixel: false },
      },
    },
    provider_evidence: {
      available_sources: ["Meta Ads"],
      items: [{
        provider: "Meta Ads",
        status: "partial",
        metrics: { spend: 400, conversions: 10, currency: "PLN" },
        data_quality: { efficiency_claims: "blocked_until_mapping_validated" },
      }],
    },
    audit: {
      primary_blocker: "Conversion mapping needs proof.",
      missing_data: ["Validated Meta Ads conversion event mapping."],
      tasks: [
        { title: "Validate Meta Ads conversion event mapping" },
        { title: "Write budget go/no-go note" },
      ],
    },
  }, { headers: { host: "demo.example", "x-forwarded-proto": "https" } }, [
    {
      title: "Validate Meta Ads conversion event mapping",
      actions: ["Confirm the primary conversion event."],
      type: "prepare_tracking_checklist",
    },
  ]);

  assert.equal(message.includes("Git, biorę pierwszy krok."), true);
  assert.equal(message.includes("Na tapecie: Nie ufam jeszcze decyzjom na bazie konwersji."), true);
  assert.equal(message.includes("Dlaczego to ważne: Nie widzimy jeszcze pewnie"), true);
  assert.equal(message.includes("Dalej: Najpierw przygotuję naprawę pomiaru"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
  assert.equal(message.includes("Evidence:"), false);
  assert.equal(message.includes("Queued:"), false);
  assert.equal(message.includes("Pełny zapis w panelu: https://demo.example/?audit_id=adlume-co-1778568424972#implementation"), true);
});

test("operator Slack messages cover connected, ready, approved, and needs-action states", () => {
  const connected = operatorSlackMessage("slack_connected");
  assert.equal(connected.includes("Cześć, jestem Lumy, Twój wirtualny performance manager."), true);
  assert.equal(connected.includes("Przejmuję temat reklam"), true);
  assert.equal(connected.includes("Będę pisać krótko"), true);
  assert.equal(connected.includes("śmiało dawaj znać"), true);
  assert.equal(connected.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);

  const planReady = operatorSlackMessage("plan_ready", {
    audit: {
      audit_id: "adlume-co-1778568424972",
      url: "https://adlume.co/",
      audit: {
        primary_blocker: "Conversion mapping needs proof.",
        tasks: [{ title: "Validate conversion mapping" }],
      },
    },
    req: { headers: { host: "demo.example", "x-forwarded-proto": "https" } },
  });
  assert.equal(planReady.includes("Sprawdziłem https://adlume.co/."), true);
  assert.equal(planReady.includes("Mam kilka wniosków odnośnie trackingu."), true);
  assert.equal(planReady.includes("Mam też rekomendacje i plan naprawczy ;)"), true);
  assert.equal(planReady.includes("Szczegóły każdego punktu wrzuciłem w wątku"), true);
  assert.equal(planReady.includes("Mogę rozwinąć każdy pomysł tutaj"), false);
  assert.equal(planReady.includes("Napisz `approve latest`"), false);
  assert.equal(planReady.includes("co masz w kolejce?"), false);
  assert.equal(planReady.includes("No changes were made"), false);
  assert.equal(planReady.includes("Details:"), false);

  const needsAction = operatorSlackMessage("needs_action", {
    report: {
      audit_id: "adlume-co-1778568424972",
      status: "needs_attention",
      summary: { checks: 2 },
      checks: [{ title: "Task queue needs a decision", next: "Approve, block, or mark the next task done." }],
    },
  });
  assert.equal(needsAction.includes("Mam jedną rzecz, którą warto teraz ogarnąć: Task queue needs a decision"), true);
  assert.equal(needsAction.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
  assert.equal(needsAction.includes("No changes were made"), false);
});

test("task queue Slack message gives a compact status", () => {
  const message = taskQueueSlackMessage({
    audit_id: "adlume-co-1778568424972",
    tasks: [
      { id: "T1", title: "Confirm tracking", operator_status: "pending_approval" },
      { id: "T2", title: "Send Slack update", operator_status: "done" },
    ],
  });
  assert.equal(message.includes("Jasne, pokazuję, co mam w kolejce."), true);
  assert.equal(message.includes("Układam to w kilka grup"), true);
  assert.equal(message.includes("kubełki"), false);
  assert.equal(message.includes("Na tapecie: 01 Confirm tracking"), true);
  assert.equal(message.includes("Czeka na Twoje zielone światło: 1"), true);
  assert.equal(message.includes("Zrobione: 1"), true);
  assert.equal(message.includes("Najbliższe punkty:"), true);
  assert.equal(message.includes("napisz po prostu który"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
});

test("current work Slack message answers tapecie questions before plan approval", () => {
  const message = currentWorkSlackMessage({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    audit: {
      primary_blocker: "Conversion mapping needs proof.",
      tasks: [
        { title: "Validate conversion mapping", type: "prepare_tracking_checklist" },
        { title: "Write budget go/no-go note", type: "requires_manual_action" },
      ],
    },
  });

  assert.equal(message.includes("Na tapecie mam teraz: Nie ufam jeszcze decyzjom na bazie konwersji."), true);
  assert.equal(message.includes("Najbezpieczniejszy następny krok:"), true);
  assert.equal(message.includes("W tle mam 2 większe punkty z audytu"), true);
  assert.equal(message.includes("szczegóły"), true);
  assert.equal(message.includes("bebeszki"), false);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
  assert.equal(message.includes("Task action failed"), false);
});

test("Slack audit thread question fallback gives a concrete Polish artifact", () => {
  const message = fallbackSlackAuditQuestionReply({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    audit: {
      primary_blocker: "Communication and proof are too generic.",
      tasks: [{ title: "Rewrite hero message", type: "requires_manual_action" }],
    },
  }, "rozwiń komunikację i pokaż przykład");

  assert.equal(message.includes("W komunikacji zacząłbym od pierwszego ekranu"), true);
  assert.equal(message.includes("Wybrałbym taki nagłówek:"), true);
  assert.equal(message.includes("Lumy pilnuje Twoich reklam"), true);
  assert.equal(message.includes("kolejnym dashboardem"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), false);
  assert.equal(message.includes("approve latest"), false);
  assert.equal(message.includes("Podeślij adres strony"), false);
});

test("Slack audit headline question gets a direct headline suggestion", () => {
  const message = fallbackSlackAuditQuestionReply({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    audit: {
      primary_blocker: "Website message is not concrete enough.",
      tasks: [{ title: "Rewrite hero message", type: "requires_manual_action" }],
    },
  }, "Okay, to jaki sugerujesz nagłówek na stronie?");

  assert.equal(message.includes("Wybrałbym taki nagłówek:"), true);
  assert.equal(message.includes("Lumy pilnuje Twoich reklam i mówi Ci w Slacku"), true);
  assert.equal(message.includes("Dlaczego tak:"), true);
  assert.equal(message.includes("kolejny panel"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), false);
});

test("Slack audit tracking question keeps safety boundary", () => {
  const message = fallbackSlackAuditQuestionReply({
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    provider_evidence: {
      items: [{
        provider: "Meta Ads",
        status: "partial",
        data_quality: {
          efficiency_claims: "blocked_until_mapping_validated",
          conversion_breakdown: { registration: 4 },
        },
      }],
    },
    website: { signals: { ctas: ["Start trial"], trackingHints: { gtm: true } } },
    audit: {
      primary_blocker: "Tracking needs proof.",
      conversion_mapping_status: buildConversionMappingStatus({
        selected_sources: ["Meta Ads"],
        website: { signals: { ctas: ["Start trial"], trackingHints: { gtm: true } } },
        provider_evidence: {
          items: [{
            provider: "Meta Ads",
            status: "partial",
            data_quality: {
              efficiency_claims: "blocked_until_mapping_validated",
              conversion_breakdown: { registration: 4 },
            },
          }],
        },
      }),
      tasks: [{ title: "Validate conversion mapping", type: "prepare_tracking_checklist" }],
    },
  }, "co z trackingiem i GTM?");

  assert.equal(message.includes("Tracking traktuję teraz jako temat kontrolny"), true);
  assert.equal(message.includes("CompleteRegistration = lead"), true);
  assert.equal(message.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
});

test("operator thread details keep Slack main light and put audit detail into thread replies", () => {
  const audit = {
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    provider_evidence: {
      missing_fields: [
        "Validated Meta Ads conversion event mapping.",
        "Meta Ads: meta_ads.account_scope_validation",
      ],
      items: [{
        provider: "Meta Ads",
        status: "partial",
        data_quality: {
          efficiency_claims: "blocked_until_mapping_validated",
          conversion_breakdown: { leads: 4, purchases: 1 },
        },
      }],
    },
    audit: {
      missing_data: ["Primary conversion still needs confirmation."],
      primary_blocker: "Conversion mapping needs proof.",
      conversion_mapping_status: {
        status: "needs_validation",
        candidate_event: { provider: "Meta Ads", name: "Lead", confidence: "medium", reasons: ["website CTA/form suggests lead capture"] },
        missing_proof: ["Confirmed mapping between provider event and real lead or sale."],
        blocked_decisions: ["CPA/ROAS conclusions", "scale, pause, or budget moves"],
      },
      tasks: [{ title: "Validate conversion mapping", type: "prepare_tracking_checklist" }],
      findings: [{
        id: "F_TRACKING",
        area: "conversion_mapping",
        severity: "high",
        confidence: "medium",
        claim: "Conversion mapping needs proof.",
        next: "Confirm which event is the real lead or sale before making budget calls.",
        evidence: [{ source: "Meta Ads", status: "partial", detail: "Purchase events are visible, but business meaning is not confirmed." }],
      }],
      audit_scorecard: {
        sections: [
          {
            id: "website",
            label: "Website",
            groups: [
              {
                id: "proof",
                title: "Social proof",
                checks: [{ id: "website_social_proof", status: "review", area: "proof", title: "Customer proof is too generic near the main CTA.", next: "Add concrete outcomes or logos near the decision point." }],
              },
              {
                id: "conversion_path",
                title: "Conversion path",
                checks: [{ id: "website_cta_path", status: "review", area: "conversion", title: "The CTA path needs a clearer next step.", next: "Make the primary action and expected outcome explicit." }],
              },
            ],
          },
          {
            id: "meta_ads",
            label: "Meta Ads",
            groups: [
              {
                id: "conversion_mapping",
                title: "Conversion mapping",
                checks: [{ id: "meta_conversion_mapping", status: "fail", area: "conversion_mapping", title: "Meta conversions are not validated as business outcomes.", next: "Confirm the primary event before CPA or ROAS decisions." }],
              },
            ],
          },
          {
            id: "google_ads",
            label: "Google Ads",
            groups: [
              {
                id: "paid_performance",
                title: "Campaign evidence",
                checks: [{ id: "google_ads_search_terms", status: "review", area: "paid_performance", title: "Search terms need review before budget movement.", next: "Review waste and intent before changing bids or budgets." }],
              },
            ],
          },
        ],
      },
    },
  };

  const main = operatorSlackMessage("plan_ready", { audit });
  const thread = operatorThreadDetails(audit);
  const combinedThread = thread.join("\n\n");

  assert.equal(main.includes("Komunikacja / social proof"), false);
  assert.equal(thread.length, 6);
  assert.equal(combinedThread.includes("*Komunikacja i dowód zaufania*"), true);
  assert.equal(combinedThread.includes("dowód zaufania przy decyzji jest za mało konkretny"), true);
  assert.equal(combinedThread.includes("*Ścieżka konwersji*"), true);
  assert.equal(combinedThread.includes("*Tracking*"), true);
  assert.equal(combinedThread.includes("*Google Ads*"), true);
  assert.equal(combinedThread.includes("*Meta Ads*"), true);
  assert.equal(combinedThread.includes("*Co zrobiłbym najpierw*"), true);
  assert.equal(combinedThread.includes("Status pomiaru: główny event to Lead"), true);
  assert.equal(combinedThread.includes("Do potwierdzenia: potwierdzić, że event z platformy oznacza realny lead albo sprzedaż."), true);
  assert.equal(combinedThread.includes("Trzeba jeszcze potwierdzić, która konwersja jest faktycznie leadem albo sprzedażą."), true);
  assert.equal(combinedThread.includes("W Meta Ads trzeba jeszcze potwierdzić, czy patrzę na właściwe konto i zakres danych."), true);
  assert.equal(combinedThread.includes("Nie oceniam jeszcze CPA/ROAS ani skalowania"), true);
  assert.equal(combinedThread.includes("Customer proof is too generic"), false);
  assert.equal(combinedThread.includes("efficiency_claims"), false);
  assert.equal(combinedThread.includes("meta_ads.account_scope_validation"), false);
  assert.equal(combinedThread.includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), false);
  assert.equal(combinedThread.includes("approve latest"), false);
  assert.equal(combinedThread.includes("No changes were made"), false);
});

test("operator thread details do not pretend mock Google and Meta connectors are real evidence", () => {
  const audit = {
    audit_id: "adlume-co-1779541031026",
    url: "https://adlume.co/",
    provider_evidence: {
      status: "requested_not_connected",
      missing_fields: [
        "Google Ads performance data is not connected yet.",
        "Meta Ads performance data is not connected yet.",
        "Real connector implementation is pending; Lumy is running the communication-first MVP on demo context.",
      ],
      items: [
        {
          provider: "Google Ads",
          status: "requested_not_connected",
          adapter: "mock_ads_handoff",
          source_type: "mock_handoff",
          missing_fields: ["Real connector implementation is pending; Lumy is running the communication-first MVP on demo context."],
        },
        {
          provider: "Meta Ads",
          status: "requested_not_connected",
          adapter: "mock_ads_handoff",
          source_type: "mock_handoff",
          missing_fields: ["Real connector implementation is pending; Lumy is running the communication-first MVP on demo context."],
        },
      ],
    },
    audit: {
      missing_data: ["Strona conversion tracking proof is not verified yet."],
      primary_blocker: "No obvious website conversion tracking script detected in public HTML.",
      conversion_mapping_status: {
        status: "needs_validation",
        candidate_event: null,
        missing_proof: ["Confirmed mapping between provider event and real lead or sale."],
        blocked_decisions: ["CPA/ROAS conclusions"],
      },
      tasks: [{ title: "Validate conversion chain", type: "prepare_tracking_checklist" }],
      audit_scorecard: {
        sections: [
          {
            id: "website",
            label: "Website",
            groups: [{
              id: "conversion_path",
              title: "Conversion path",
              checks: [{ id: "website_tracking_hint", status: "fail", area: "tracking", title: "No website tracking hint.", next: "Verify the real event." }],
            }],
          },
          {
            id: "google_ads",
            label: "Google Ads",
            groups: [{
              id: "google_ads_account_proof",
              title: "Account data",
              checks: [{ id: "google_ads_readable", status: "fail", area: "data_quality", title: "Read-only account", detail: "No readable account.", next: "Open connector." }],
            }],
          },
          {
            id: "meta_ads",
            label: "Meta Ads",
            groups: [{
              id: "meta_ads_account_proof",
              title: "Account data",
              checks: [{ id: "meta_ads_readable", status: "fail", area: "data_quality", title: "Read-only account", detail: "No readable account.", next: "Open connector." }],
            }],
          },
        ],
      },
    },
  };

  const thread = operatorThreadDetails(audit);
  const combinedThread = thread.join("\n\n");

  assert.equal(thread.length, 5);
  assert.equal(combinedThread.includes("*Google Ads / Meta Ads*"), true);
  assert.equal(combinedThread.includes("nie udaję wniosków z kont reklamowych"), true);
  assert.equal(combinedThread.includes("działa teraz jako mock/handoff"), true);
  assert.equal(combinedThread.includes("Open connector"), false);
  assert.equal(combinedThread.includes("performance data is not connected yet"), false);
  assert.equal(combinedThread.includes("Real connector implementation"), false);
  assert.equal(combinedThread.includes("No readable account"), false);
  assert.equal(combinedThread.includes("Connect account"), false);
  assert.equal(combinedThread.includes("widać dane reklamowe"), false);
  assert.equal(combinedThread.includes("Pipeboard"), false);
  assert.equal(combinedThread.includes("Google/Meta: connector jest zamockowany"), true);
  assert.equal(combinedThread.includes("Strona: nie mam jeszcze potwierdzenia"), true);
});

test("safe task execution payload exposes a reviewable artifact without external writes", () => {
  const payload = taskExecutionPayload({
    id: "T1",
    type: "prepare_tracking_checklist",
    title: "Verify conversion tracking",
    outcome: "Primary conversion event and CTA mapping are confirmed.",
    source: "Website",
    section: "Tracking",
    check_id: "website_tracking_hint",
  }, {
    url: "https://adlume.co/",
  }, "Artifact written: demo/state/tasks/audit-T1.md", "# Tracking checklist\n\n- Confirm GTM\n- Confirm GA4");

  assert.equal(payload.status, "done");
  assert.equal(payload.result.includes("No external account writes"), true);
  assert.equal(payload.artifact.kind, "tracking_checklist");
  assert.equal(payload.artifact.write_policy, "draft_only_no_external_write");
  assert.equal(payload.artifact.preview.includes("Confirm GTM"), true);
});

test("execution adapter separates draft, connector, and external-write task boundaries", () => {
  assert.deepEqual(taskExecutionAdapter({
    type: "prepare_tracking_checklist",
    source: "Website",
  }), {
    kind: "draft_only",
    mode: "local_artifact",
    can_auto_prepare: true,
    external_writes: false,
    required_connector: "",
    write_policy: "draft_only_no_external_write",
    approval_gate: "task_review",
    status_on_approval: "done",
  });

  const connector = taskExecutionAdapter({
    type: "connector_required",
    source: "Google Ads",
    check_id: "google_ads_readable",
    title: "Connect Google Ads",
  });
  assert.equal(connector.kind, "connector_required");
  assert.equal(connector.required_connector, "google_ads");
  assert.equal(connector.write_policy, "connector_required_no_external_write");
  assert.equal(connector.status_on_approval, "blocked");

  const write = taskExecutionAdapter({
    type: "external_write_required",
    source: "Meta Ads",
    title: "Pause losing campaign",
  });
  assert.equal(write.kind, "external_write_required");
  assert.equal(write.external_writes, true);
  assert.equal(write.write_policy, "external_write_requires_separate_approval");

  const recurring = taskExecutionAdapter({
    type: "recurring_watch",
    source: "Lumy",
    title: "Weekly check by Lumy",
  });
  assert.equal(recurring.kind, "recurring_watch");
  assert.equal(recurring.status_on_approval, "approved");
  assert.equal(recurring.write_policy, "recurring_watch_no_external_write");
});

test("recurring watch task registers without external writes", () => {
  const payload = taskExecutionPayload({
    id: "AUTO_RECURRING_WATCH",
    type: "recurring_watch",
    title: "Weekly check by Lumy",
    cadence: "recurring",
    schedule: "weekly",
    outcome: "A weekly check is ready.",
  }, {
    url: "https://adlume.co/",
  }, "Artifact written: demo/state/tasks/audit-check.md", "# Weekly Lumy check\n\n- Check weekly");

  assert.equal(payload.status, "approved");
  assert.equal(payload.adapter.kind, "recurring_watch");
  assert.equal(payload.artifact.kind, "recurring_watch");
  assert.equal(payload.artifact.write_policy, "recurring_watch_no_external_write");
  assert.equal(payload.artifact.schedule, "weekly");
});

test("connector-required task stays blocked and does not pretend work was done", () => {
  const payload = taskExecutionPayload({
    id: "T1",
    type: "connector_required",
    title: "Connect Google Ads",
    outcome: "Google Ads data is readable.",
    source: "Google Ads",
    section: "Account proof",
    check_id: "google_ads_readable",
  }, {
    url: "https://adlume.co/",
  }, "Artifact written: demo/state/tasks/audit-T1.md", "# Connector brief\n\nConnect read-only Google Ads");

  assert.equal(payload.status, "needs_attention");
  assert.equal(payload.adapter.kind, "connector_required");
  assert.equal(payload.artifact.write_policy, "connector_required_no_external_write");
  assert.equal(payload.result.includes("No external account writes"), true);
});

test("approving a draft-only prepared task closes it in one click", () => {
  assert.equal(taskStatusAfterAction({ type: "prepare_tracking_checklist", execution: { status: "done" } }, "approve"), "done");
  assert.equal(taskStatusAfterAction({ type: "connector_required", execution: { status: "needs_attention", adapter: { kind: "connector_required", status_on_approval: "blocked" } } }, "approve"), "blocked");
  assert.equal(taskStatusAfterAction({ type: "requires_manual_action", execution: { status: "done" } }, "approve"), "approved");
  assert.equal(taskStatusAfterAction({ execution: { status: "pending" } }, "approve"), "approved");
  assert.equal(taskStatusAfterAction({ execution: { status: "done" } }, "block"), "blocked");
});

test("task board lifecycle separates Lumy work from legacy operator status", () => {
  const draftTask = {
    type: "prepare_tracking_checklist",
    operator_status: "done",
    execution: {
      status: "done",
      adapter: { kind: "draft_only", can_auto_prepare: true, status_on_approval: "done" },
    },
  };
  const reviewTask = {
    type: "prepare_tracking_checklist",
    operator_status: "needs_review",
    manual_review_required: true,
    execution: {
      status: "done",
      adapter: { kind: "draft_only", can_auto_prepare: true, status_on_approval: "done" },
    },
  };
  const connectorTask = {
    type: "connector_required",
    operator_status: "blocked",
    execution: {
      status: "needs_attention",
      adapter: { kind: "connector_required", can_auto_prepare: false, status_on_approval: "blocked" },
    },
  };
  const recurringTask = {
    type: "recurring_watch",
    operator_status: "approved",
    execution: {
      status: "approved",
      adapter: { kind: "recurring_watch", can_auto_prepare: true, status_on_approval: "approved" },
    },
  };

  assert.equal(initialTaskBoardStatus(draftTask), "to_do");
  assert.equal(taskBoardStatus({ ...draftTask, board_status: "in_progress" }), "in_progress");
  assert.equal(taskBoardStatusAfterRun(draftTask, "start"), "in_progress");
  assert.equal(taskBoardStatusAfterRun(draftTask, "finish"), "done");
  assert.equal(initialTaskBoardStatus(reviewTask), "to_do");
  assert.equal(taskBoardStatusAfterRun(reviewTask, "finish"), "needs_action");
  assert.equal(initialTaskBoardStatus(connectorTask), "needs_action");
  assert.equal(initialTaskBoardStatus(recurringTask), "in_progress");
  assert.equal(taskBoardStatusAfterRun(recurringTask, "finish"), "in_progress");
});

test("watch report combines anomalies, context gaps, and task state", () => {
  const audit = {
    audit_id: "adlume-co-1778568424972",
    url: "https://adlume.co/",
    selected_sources: [],
    website: {
      signals: {
        ctas: ["Get Your Free Audit"],
        forms: 0,
        trackingHints: { gtm: false, ga4: false, metaPixel: false },
      },
    },
    provider_evidence: { available_sources: [], items: [] },
    audit: { missing_data: [] },
  };
  const context = buildDecisionContext(audit);
  const report = buildWatchReport(audit, context, {
    tasks: [{ id: "T1", title: "Confirm tracking", operator_status: "pending_approval" }],
  }, { connected: false });

  assert.equal(report.status, "review");
  assert.equal(report.checks.some((check) => check.source === "tasks"), true);
  assert.equal(report.checks.some((check) => check.source === "context"), true);
  assert.equal(watchSlackMessage(report).includes("Budżetu, kampanii ani trackingu nie ruszam bez Twojego zielonego światła."), true);
  assert.equal(watchSlackMessage(report).includes("No changes were made"), false);
});

test("summarizes a GA4 manual snapshot into read-only claims", () => {
  const evidence = summarizeGa4Snapshot({
    property_id: "properties/123",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { active_users: 120, sessions: 180, key_events: 12 },
    top_channels: [{ channel: "Organic Search", sessions: 80, key_events: 6 }],
    top_pages: [{ path: "/", views: 140 }],
  });

  assert.equal(evidence.status, "available");
  assert.equal(evidence.read_only, true);
  assert.equal(evidence.metrics.key_events, 12);
  assert.equal(evidence.missing_fields.length, 0);
  assert.equal(evidence.claims.length >= 2, true);
});

test("summarizes Google Ads and Meta Ads snapshots into read-only claims", () => {
  const googleAds = summarizePaidAdsSnapshot("Google Ads", {
    customer_id: "123-456-7890",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 500, clicks: 220, impressions: 12000, conversions: 14, cpa: 35.71 },
    top_campaigns: [{ campaign: "Search Brand", spend: 220, conversions: 8 }],
  });
  const metaAds = summarizePaidAdsSnapshot("Meta Ads", {
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, results: 10, cost_per_result: 40 },
    campaigns: [{ name: "Prospecting", spend: 250, results: 7 }],
  });

  assert.equal(googleAds.status, "available");
  assert.equal(metaAds.status, "available");
  assert.equal(googleAds.read_only, true);
  assert.equal(metaAds.read_only, true);
  assert.equal(googleAds.claims.some((claim) => claim.text.includes("500 PLN spend")), true);
  assert.equal(metaAds.claims.some((claim) => claim.text.includes("10 conversions/results")), true);
});

test("marks unvalidated Meta Flyweel conversion efficiency as low-confidence", () => {
  const metaAds = summarizePaidAdsSnapshot("Meta Ads", {
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, conversions: 10, purchases: 8, cpa: 40, roas: 2 },
    objective_summary: [{ objective: "OUTCOME_SALES", campaign_count: 1 }],
    conversion_breakdown: { conversions: 10, purchases: 8, initiate_checkout: 4 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, conversions: 7 }],
  }, {
    sourceLabel: "Meta Ads via Flyweel MCP",
    conversionNeedsValidation: true,
  });

  const conversionClaim = metaAds.claims.find((claim) => claim.text.includes("conversions/results"));
  assert.equal(metaAds.status, "partial");
  assert.equal(metaAds.data_quality.efficiency_claims, "blocked_until_mapping_validated");
  assert.equal(metaAds.missing_fields.includes("meta_ads.conversion_mapping_validation"), true);
  assert.equal(metaAds.data_quality.objective_summary[0].objective, "OUTCOME_SALES");
  assert.equal(metaAds.data_quality.conversion_breakdown.purchases, 8);
  assert.equal(conversionClaim.confidence, "low");
  assert.equal(conversionClaim.text.includes("CPA 40"), false);
  assert.equal(conversionClaim.text.includes("ROAS 2"), false);
  assert.equal(conversionClaim.text.includes("Provider event breakdown is present"), true);
});

test("allows Meta Flyweel CPA/ROAS claim after explicit validation flag", () => {
  const metaAds = summarizePaidAdsSnapshot("Meta Ads", {
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, conversions: 10, cpa: 40, roas: 2 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, conversions: 7 }],
  }, {
    sourceLabel: "Meta Ads via Flyweel MCP",
    conversionNeedsValidation: false,
  });

  const conversionClaim = metaAds.claims.find((claim) => claim.text.includes("conversions/results"));
  assert.equal(metaAds.status, "available");
  assert.equal(metaAds.data_quality.efficiency_claims, "allowed");
  assert.equal(conversionClaim.text.includes("CPA 40 PLN"), true);
  assert.equal(conversionClaim.text.includes("ROAS 2"), true);
});

test("collects GA4 evidence from a configured manual snapshot path", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "adlume-ga4-"));
  const snapshotPath = path.join(dir, "snapshot.json");
  await writeFile(snapshotPath, JSON.stringify({
    property_id: "properties/456",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { active_users: 42, sessions: 55, key_events: 5 },
    top_channels: [{ channel: "Paid Search", sessions: 22 }],
    top_pages: [{ path: "/pricing", views: 30 }],
  }));

  const result = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["GA4"],
  }, {
    LUMY_GA4_SNAPSHOT_PATH: snapshotPath,
  });

  assert.equal(result.status, "available");
  assert.deepEqual(result.available_sources, ["GA4"]);
  assert.equal(result.claims.some((claim) => claim.text.includes("42 active users")), true);

  const mixedResult = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["GA4", "Meta Ads"],
  }, {
    LUMY_GA4_SNAPSHOT_PATH: snapshotPath,
  });
  assert.equal(mixedResult.status, "partial");
  assert.deepEqual(mixedResult.available_sources, ["GA4"]);
  assert.equal(mixedResult.missing_fields.some((field) => field.includes("LUMY_META_ADS_SNAPSHOT_PATH")), true);
});

test("collects Google Ads and Meta Ads evidence before GA4", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "adlume-ads-"));
  const googlePath = path.join(dir, "google.json");
  const metaPath = path.join(dir, "meta.json");
  await writeFile(googlePath, JSON.stringify({
    customer_id: "123-456-7890",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 500, clicks: 220, impressions: 12000, conversions: 14 },
    top_campaigns: [{ campaign: "Search Brand", spend: 220, conversions: 8 }],
  }));
  await writeFile(metaPath, JSON.stringify({
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, results: 10 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, results: 7 }],
  }));

  const result = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads", "Meta Ads"],
  }, {
    LUMY_GOOGLE_ADS_SNAPSHOT_PATH: googlePath,
    LUMY_META_ADS_SNAPSHOT_PATH: metaPath,
  });

  assert.equal(result.status, "available");
  assert.deepEqual(result.available_sources, ["Google Ads", "Meta Ads"]);
  assert.equal(result.claims.some((claim) => claim.source.includes("Google Ads")), true);
  assert.equal(result.claims.some((claim) => claim.source.includes("Meta Ads")), true);
});

test("marks selected providers as requested but not connected when snapshot paths are missing", async () => {
  const result = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["GA4", "Meta Ads"],
  }, {});

  assert.equal(result.status, "requested_not_connected");
  assert.deepEqual(result.available_sources, []);
  assert.equal(result.missing_fields.some((field) => field.includes("LUMY_GA4_SNAPSHOT_PATH")), true);
  assert.equal(result.missing_fields.some((field) => field.includes("LUMY_META_ADS_SNAPSHOT_PATH")), true);
});

test("selects provider strategy without coupling audit code to one vendor", () => {
  assert.equal(requestedAdsProvider({ LUMY_ADS_PROVIDER: "flyweel" }), "flyweel");
  assert.equal(requestedAdsProvider({ LUMY_ADS_PROVIDER: "pipedream" }), "pipedream");
  assert.equal(requestedAdsProvider({ LUMY_ADS_PROVIDER: "pipeboard" }), "pipeboard");
  assert.equal(requestedAdsProvider({ LUMY_ADS_PROVIDER: "adweave" }), "adweave");
  assert.equal(requestedAdsProvider({ LUMY_ADS_PROVIDER: "mock" }), "mock");
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "mock" }), ["mock"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "pipedream" }), ["pipedream"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "pipeboard" }), ["pipeboard"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "adweave" }), ["adweave"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "flyweel" }), ["flyweel"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "direct" }), ["direct"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "snapshot" }), ["snapshot"]);
  assert.deepEqual(adsProviderOrder({ LUMY_ADS_PROVIDER: "unknown" }), ["pipeboard", "pipedream", "adweave", "flyweel", "direct", "snapshot"]);
});

test("deploy script defaults ads connectors to mock handoff unless overridden", async () => {
  const script = await readFile(new URL("../scripts/deploy_cloud_run_with_slack.sh", import.meta.url), "utf8");
  assert.match(script, /ads_provider="\$\{LUMY_ADS_PROVIDER:-auto\}"/);
  assert.match(script, /ads_provider="\$\{LUMY_ADS_PROVIDER:-pipeboard\}"/);
  assert.match(script, /ads_connect_mode="\$\{LUMY_ADS_CONNECT_MODE:-mock\}"/);
  assert.match(script, /ads_provider="\$\{LUMY_ADS_PROVIDER:-mock\}"/);
  assert.match(script, /LUMY_ADS_PROVIDER=\$ads_provider/);
  assert.match(script, /LUMY_ADS_CONNECT_MODE=\$ads_connect_mode/);
  assert.equal(script.includes("LUMY_ADS_PROVIDER=auto,LUMY_CONNECT_AUTH_PROVIDER"), false);
});

test("mock ads provider evidence does not call external ad providers", async () => {
  const result = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads", "Meta Ads"],
  }, { LUMY_ADS_PROVIDER: "mock" });

  assert.equal(result.status, "requested_not_connected");
  assert.equal(result.provider_strategy.requested, "mock");
  assert.deepEqual(result.items.map((item) => item.adapter), ["mock_ads_handoff", "mock_ads_handoff"]);
  assert.deepEqual(result.items.map((item) => item.source_type), ["mock_handoff", "mock_handoff"]);
  assert.equal(result.missing_fields.every((field) => field.includes("implementation is pending")), true);
});

test("Pipedream Google Ads proxy evidence is scoped to the current tester", async () => {
  const calls = [];
  const pipedream = {
    listAccounts: async (payload) => {
      calls.push({ fn: "listAccounts", payload });
      return { data: [{ id: "apn_google", name: "Tester Google Ads" }] };
    },
    proxyRequest: async (payload) => {
      calls.push({ fn: "proxyRequest", payload });
      if (payload.body.url.endsWith("customers:listAccessibleCustomers")) {
        return { resourceNames: ["customers/1234567890"] };
      }
      return {
        results: [{
          campaign: { id: "1", name: "Search Brand" },
          metrics: { costMicros: "250000000", clicks: "100", impressions: "5000", conversions: 5 },
        }],
      };
    },
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads"],
    provider_clients: {
      pipedream,
      pipedream_external_user_id: "tester_123",
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_GOOGLE_APP_SLUG: "google_ads",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Google Ads"]);
  assert.equal(evidence.items[0].adapter, "pipedream_connect_proxy_readonly");
  assert.equal(evidence.items[0].source_type, "managed_oauth_proxy");
  assert.equal(evidence.items[0].metrics.spend, 250);
  assert.equal(calls[0].payload.externalUserId, "tester_123");
  assert.equal(calls[1].payload.accountId, "apn_google");
  assert.equal(calls[2].payload.body.url, "/v22/customers/1234567890/googleAds:search");
});

test("self-service Pipedream mode does not fall back to Flyweel when tester has no account", async () => {
  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => ({ data: [] }),
        proxyRequest: async () => { throw new Error("should not call proxy without account"); },
      },
      pipedream_external_user_id: "tester_empty",
      flyweel: {
        queryMetrics: async () => {
          throw new Error("should not fall back to Flyweel in self-service mode");
        },
      },
    },
    self_service_connect: true,
  }, {
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_ADS_PROVIDER: "auto",
    LUMY_PIPEDREAM_GOOGLE_APP_SLUG: "google_ads",
  });

  assert.equal(evidence.status, "requested_not_connected");
  assert.equal(evidence.items[0].provider, "Google Ads");
  assert.equal(evidence.items[0].adapter, "pipedream_connect_proxy_readonly");
});

test("Pipedream Meta Ads proxy evidence stays disabled until read scope is validated", async () => {
  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => ({ data: [{ id: "apn_meta", name: "Tester Meta" }] }),
        proxyRequest: async () => {
          throw new Error("should not proxy Meta when reads are disabled");
        },
      },
      pipedream_external_user_id: "tester_meta",
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "false",
  });

  assert.equal(evidence.status, "requested_not_connected");
  assert.equal(evidence.items[0].provider, "Meta Ads");
  assert.equal(evidence.items[0].adapter, "pipedream_connect_proxy_readonly");
  assert.match(evidence.items[0].missing_fields[0], /ads_read scope/);
});

test("Pipeboard MCP client initializes, calls only Meta read tools, and blocks mutating tools", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const body = JSON.parse(options.body);
    calls.push({ url: String(url), options, body });
    assert.equal(options.headers.authorization, "Bearer pipeboard-secret");
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: { get: (key) => key === "mcp-session-id" ? "session_pipeboard" : null },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-06-18" } }),
      };
    }
    if (body.method === "tools/list") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { tools: [{ name: "get_ad_accounts" }, { name: "create_campaign" }] } }),
      };
    }
    assert.equal(body.method, "tools/call");
    assert.equal(body.params.name, "get_ad_accounts");
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({
        jsonrpc: "2.0",
        id: body.id,
        result: {
          structuredContent: {
            result: JSON.stringify({ data: [{ id: "act_370635011704123", name: "Firmowy Rajd Rowerowy" }] }),
          },
        },
      }),
    };
  };

  const env = {
    LUMY_PIPEBOARD_META_MCP_URL: "https://meta-ads.mcp.pipeboard.example/",
    LUMY_PIPEBOARD_MCP_API_TOKEN: "pipeboard-secret",
  };
  assert.deepEqual(pipeboardMetaStatus(env), {
    configured: true,
    mode: "remote_mcp_http",
    endpoint: "https://meta-ads.mcp.pipeboard.example/",
    host: "meta-ads.mcp.pipeboard.example",
    auth_configured: true,
    account_id_configured: false,
    read_tools: [
      "bulk_get_insights",
      "get_account_info",
      "get_ad_accounts",
      "get_ads",
      "get_adsets",
      "get_campaigns",
      "get_insights",
    ],
  });

  const client = createPipeboardAdsMcpClient(env, fakeFetch, "meta");
  const tools = await client.listTools();
  const accounts = await client.getAdAccounts({ limit: 10 });
  assert.equal(tools.tools.length, 2);
  assert.equal(accounts.data[0].id, "act_370635011704123");
  assert.equal(calls[2].options.headers["mcp-session-id"], "session_pipeboard");
  await assert.rejects(() => client.callTool("create_campaign", {}), /not allowlisted/);
  assert.equal(calls.length, 3);
});

test("Pipeboard Google client initializes, calls only Google read tools, and blocks mutating tools", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const body = JSON.parse(options.body);
    calls.push({ url: String(url), options, body });
    assert.equal(options.headers.authorization, "Bearer pipeboard-secret");
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: { get: (key) => key === "mcp-session-id" ? "session_google_pipeboard" : null },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-06-18" } }),
      };
    }
    if (body.method === "tools/list") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => JSON.stringify({
          jsonrpc: "2.0",
          id: body.id,
          result: { tools: [{ name: "list_google_ads_customers" }, { name: "execute_google_ads_gaql_query" }, { name: "create_google_ads_campaign" }] },
        }),
      };
    }
    assert.equal(body.method, "tools/call");
    if (body.params.name === "list_google_ads_customers") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => JSON.stringify({
          jsonrpc: "2.0",
          id: body.id,
          result: { structuredContent: { result: JSON.stringify({ resourceNames: ["customers/1234567890"] }) } },
        }),
      };
    }
    assert.equal(body.params.name, "execute_google_ads_gaql_query");
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({
        jsonrpc: "2.0",
        id: body.id,
        result: {
          structuredContent: {
            result: JSON.stringify({
              results: [{
                campaign: { id: "1", name: "Search Brand" },
                metrics: { costMicros: "250000000", clicks: "100", impressions: "5000", conversions: 5 },
              }],
            }),
          },
        },
      }),
    };
  };

  const env = {
    LUMY_PIPEBOARD_GOOGLE_MCP_URL: "https://google-ads.mcp.pipeboard.example/",
    LUMY_PIPEBOARD_MCP_API_TOKEN: "pipeboard-secret",
  };
  assert.equal(pipeboardGoogleStatus(env).configured, true);
  assert.equal(pipeboardGoogleStatus(env).read_tools.includes("execute_google_ads_gaql_query"), true);

  const client = createPipeboardAdsMcpClient(env, fakeFetch, "google");
  const tools = await client.listTools();
  const customers = await client.listGoogleCustomers({ limit: 10 });
  const rows = await client.executeGoogleAdsGaqlQuery({ customer_id: "1234567890", query: "SELECT campaign.id FROM campaign" });
  assert.equal(tools.tools.length, 3);
  assert.equal(customers.resourceNames[0], "customers/1234567890");
  assert.equal(rows.results[0].campaign.name, "Search Brand");
  assert.equal(calls[2].options.headers["mcp-session-id"], "session_google_pipeboard");
  await assert.rejects(() => client.callTool("create_google_ads_campaign", {}), /not allowlisted/);
  assert.equal(calls.length, 4);
});

test("maps Pipeboard Meta MCP evidence into provider evidence with conversion guard", async () => {
  const calls = [];
  const pipeboard = {
    getAdAccounts: async () => ({ data: [{ id: "act_370635011704123", name: "Firmowy Rajd Rowerowy", currency: "PLN" }] }),
    getBulkInsights: async (payload) => {
      calls.push(payload);
      assert.deepEqual(payload.account_ids, ["act_370635011704123"]);
      if (payload.level === "account") {
        return {
          summary: { successful: 1 },
          results: [{
            account_id: "act_370635011704123",
            account_name: "Firmowy Rajd Rowerowy",
            insights: {
              date_start: "2026-05-15",
              date_stop: "2026-05-21",
              spend: "1140.84",
              impressions: "91880",
              clicks: "1388",
              purchase_conversions: "5",
              purchase_conversion_value: "4576.59",
              actions: [
                { action_type: "purchase", value: "5" },
                { action_type: "add_to_cart", value: "21" },
                { action_type: "initiate_checkout", value: "13" },
              ],
              action_values: [{ action_type: "purchase", value: "4576.59" }],
            },
          }],
        };
      }
      return {
        summary: { total_campaigns: 2 },
        results: [{
          account_id: "act_370635011704123",
          insights: [{
            campaign_id: "120241325980510344",
            campaign_name: "NBF Sales - Consolidated",
            spend: "844.31",
            impressions: "69294",
            clicks: "1177",
          }, {
            campaign_id: "120242067416870344",
            campaign_name: "MD / PUR / FRRuuu",
            spend: "296.53",
            impressions: "22586",
            clicks: "211",
          }],
        }],
      };
    },
    getCampaigns: async () => ({
      data: [
        { id: "120242067416870344", name: "MD / PUR / FRRuuu", objective: "OUTCOME_SALES", status: "ACTIVE" },
        { id: "120241325980510344", name: "NBF Sales - Consolidated", objective: "OUTCOME_SALES", status: "ACTIVE" },
      ],
    }),
  };

  const snapshot = await fetchPipeboardMetaAdsSnapshot({
    LUMY_PIPEBOARD_META_TIME_RANGE: "last_7d",
  }, { pipeboard });
  assert.equal(snapshot.metrics.spend, 1140.84);
  assert.equal(snapshot.metrics.results, 5);
  assert.equal(snapshot.metrics.purchases, 5);
  assert.equal(snapshot.metrics.add_to_cart, 21);
  assert.equal(snapshot.date_range.start_date, "2026-05-15");
  assert.equal(snapshot.top_campaigns[0].campaign, "NBF Sales - Consolidated");
  assert.equal(calls.length, 2);

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: { pipeboard },
  }, {
    LUMY_ADS_PROVIDER: "pipeboard",
    LUMY_PIPEBOARD_META_TIME_RANGE: "last_7d",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(evidence.items[0].source_type, "managed_mcp");
  assert.equal(evidence.items[0].metrics.spend, 1140.84);
  assert.equal(evidence.items[0].metrics.purchases, 5);
  assert.equal(evidence.items[0].data_quality.efficiency_claims, "blocked_until_mapping_validated");
});

test("maps Pipeboard Google MCP evidence into provider evidence before Pipedream fallback", async () => {
  const calls = [];
  const pipeboardGoogle = {
    listGoogleCustomers: async () => ({ resourceNames: ["customers/1234567890"] }),
    executeGoogleAdsGaqlQuery: async (payload) => {
      calls.push(payload);
      assert.equal(payload.customer_id, "1234567890");
      assert.match(payload.query, /FROM campaign/);
      return {
        results: [{
          campaign: { id: "1", name: "Search Brand" },
          metrics: {
            costMicros: "250000000",
            clicks: "100",
            impressions: "5000",
            conversions: 5,
          },
        }],
      };
    },
  };

  const snapshot = await fetchPipeboardGoogleAdsSnapshot({}, { pipeboard_google: pipeboardGoogle });
  assert.equal(snapshot.customer_id, "1234567890");
  assert.equal(snapshot.metrics.spend, 250);
  assert.equal(snapshot.metrics.conversions, 5);
  assert.equal(snapshot.top_campaigns[0].campaign, "Search Brand");

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads"],
    provider_clients: {
      pipeboard_google: pipeboardGoogle,
      pipedream: {
        listAccounts: async () => {
          throw new Error("Pipedream Google should not run when Pipeboard Google is ready");
        },
        proxyRequest: async () => {
          throw new Error("Pipedream Google proxy should not run when Pipeboard Google is ready");
        },
      },
      pipedream_external_user_id: "tester_google",
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_GOOGLE_APP_SLUG: "google_ads",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Google Ads"]);
  assert.equal(evidence.items[0].adapter, "pipeboard_mcp_google_ads_readonly");
  assert.equal(evidence.items[0].source_type, "managed_mcp");
  assert.equal(evidence.items[0].metrics.spend, 250);
  assert.equal(evidence.items[0].data_quality.efficiency_claims, "allowed");
  assert.equal(calls.length, 2);
});

test("auto mode lets Pipeboard handle Meta before AdWeave or Flyweel when Pipedream Meta reads are disabled", async () => {
  const pipeboard = {
    getAdAccounts: async () => ({ data: [{ id: "act_123", name: "Pipeboard Meta", currency: "PLN" }] }),
    getBulkInsights: async (payload) => {
      if (payload.level === "account") {
        return {
          results: [{
            account_id: "act_123",
            insights: {
              date_start: "2026-05-15",
              date_stop: "2026-05-21",
              spend: "222",
              clicks: "44",
              impressions: "2200",
              actions: [{ action_type: "purchase", value: "2" }],
            },
          }],
        };
      }
      return { results: [{ insights: [{ campaign_name: "Pipeboard Test", spend: "222", clicks: "44", impressions: "2200" }] }] };
    },
    getCampaigns: async () => ({ data: [] }),
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => {
          throw new Error("Pipedream Meta should not be listed when reads are disabled and Pipeboard is ready");
        },
        proxyRequest: async () => {
          throw new Error("Pipedream Meta proxy should not be called when Pipeboard is ready");
        },
      },
      pipedream_external_user_id: "tester_meta",
      pipeboard,
      adweave: {
        getAdAccounts: async () => {
          throw new Error("AdWeave should not run after Pipeboard returned Meta evidence");
        },
      },
      flyweel: {
        queryMetrics: async () => {
          throw new Error("Flyweel should not run after Pipeboard returned Meta evidence");
        },
      },
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "false",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(evidence.items[0].metrics.spend, 222);
});

test("Pipedream Google failure does not mark Meta missing when Pipeboard is ready", async () => {
  const pipeboard = {
    getAdAccounts: async () => ({ data: [{ id: "act_123", name: "Pipeboard Meta", currency: "PLN" }] }),
    getBulkInsights: async (payload) => {
      if (payload.level === "account") {
        return {
          results: [{
            account_id: "act_123",
            insights: {
              date_start: "2026-05-15",
              date_stop: "2026-05-21",
              spend: "100",
              clicks: "10",
              impressions: "1000",
              purchase_conversions: "1",
            },
          }],
        };
      }
      return { results: [{ insights: [{ campaign_name: "Pipeboard Test", spend: "100", clicks: "10", impressions: "1000" }] }] };
    },
    getCampaigns: async () => ({ data: [] }),
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads", "Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => {
          throw new Error("google Pipedream account is not connected for this tester");
        },
        proxyRequest: async () => {
          throw new Error("should not proxy without account");
        },
      },
      pipedream_external_user_id: "tester_meta",
      pipeboard,
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_GOOGLE_APP_SLUG: "google_ads",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "false",
  });

  const metaItems = evidence.items.filter((item) => item.provider === "Meta Ads");
  assert.equal(metaItems.length, 1);
  assert.equal(metaItems[0].adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(metaItems[0].metrics.spend, 100);
  assert.equal(evidence.items.some((item) => item.provider === "Google Ads" && item.status === "requested_not_connected"), true);
});

test("strict Pipeboard isolates provider errors and ignores empty account rows", async () => {
  const pipeboard = {
    getAdAccounts: async () => ({ data: [null, { id: "act_123", name: "Pipeboard Meta", currency: "PLN" }] }),
    getBulkInsights: async (payload) => {
      if (payload.level === "account") {
        return {
          results: [{
            account_id: "act_123",
            insights: {
              date_start: "2026-05-15",
              date_stop: "2026-05-21",
              spend: "321",
              clicks: "32",
              impressions: "3200",
              actions: [{ action_type: "complete_registration", value: "4" }],
            },
          }],
        };
      }
      return { results: [{ insights: [{ campaign_name: "Pipeboard Test", spend: "321", clicks: "32", impressions: "3200" }] }] };
    },
    getCampaigns: async () => ({ data: [] }),
  };
  const pipeboardGoogle = {
    listGoogleCustomers: async () => ({ resourceNames: [null] }),
    executeGoogleAdsGaqlQuery: async () => {
      throw new Error("Google should not query without a selected customer");
    },
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads", "Meta Ads"],
    provider_clients: {
      pipeboard,
      pipeboard_google: pipeboardGoogle,
    },
  }, {
    LUMY_ADS_PROVIDER: "pipeboard",
  });

  const google = evidence.items.find((item) => item.provider === "Google Ads");
  const meta = evidence.items.find((item) => item.provider === "Meta Ads");
  assert.equal(google.status, "invalid");
  assert.match(google.missing_fields[0], /no readable Google Ads customers/i);
  assert.equal(meta.status, "partial");
  assert.equal(meta.adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(meta.metrics.registration, 4);
});

test("forced Pipeboard does not silently fall back to another provider", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "adlume-forced-pipeboard-"));
  const metaPath = path.join(dir, "meta.json");
  await writeFile(metaPath, JSON.stringify({
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, results: 10 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, results: 7 }],
  }));

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
  }, {
    LUMY_ADS_PROVIDER: "pipeboard",
    LUMY_META_ADS_SNAPSHOT_PATH: metaPath,
  });

  assert.equal(evidence.status, "requested_not_connected");
  assert.deepEqual(evidence.available_sources, []);
  assert.equal(evidence.items[0].adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(evidence.missing_fields.some((field) => field.includes("Pipeboard MCP client is not available")), true);
});

test("AdWeave MCP client initializes, calls only read tools, and blocks mutating tools", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const body = JSON.parse(options.body);
    calls.push({ url: String(url), options, body });
    assert.equal(options.headers.authorization, "Bearer adweave-secret");
    if (body.method === "initialize") {
      return {
        ok: true,
        status: 200,
        headers: { get: (key) => key === "mcp-session-id" ? "session_123" : null },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { protocolVersion: "2025-06-18" } }),
      };
    }
    if (body.method === "tools/list") {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { tools: [{ name: "tool_get_ad_accounts" }, { name: "tool_create_campaign" }] } }),
      };
    }
    assert.equal(body.method, "tools/call");
    assert.equal(body.params.name, "tool_get_ad_accounts");
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({
        jsonrpc: "2.0",
        id: body.id,
        result: {
          structuredContent: {
            result: JSON.stringify({ data: [{ id: "act_123", name: "AdLume" }] }),
          },
        },
      }),
    };
  };

  const env = {
    LUMY_ADWEAVE_MCP_URL: "https://mcp.adweave.example/meta-ads-mcp",
    LUMY_ADWEAVE_MCP_API_TOKEN: "adweave-secret",
  };
  assert.deepEqual(adweaveMetaStatus(env), {
    configured: true,
    mode: "remote_mcp_http",
    endpoint: "https://mcp.adweave.example/meta-ads-mcp",
    host: "mcp.adweave.example",
    auth_configured: true,
    account_id_configured: false,
    read_tools: [
      "tool_get_account_info",
      "tool_get_ad_accounts",
      "tool_get_ads",
      "tool_get_adsets",
      "tool_get_campaigns",
      "tool_get_insights",
    ],
  });

  const client = createAdweaveMcpClient(env, fakeFetch);
  const tools = await client.listTools();
  const accounts = await client.getAdAccounts({ limit: 10 });
  assert.equal(tools.tools.length, 2);
  assert.equal(accounts.data[0].id, "act_123");
  assert.equal(calls[2].options.headers["mcp-session-id"], "session_123");
  await assert.rejects(() => client.callTool("tool_create_campaign", {}), /not allowlisted/);
  assert.equal(calls.length, 3);
});

test("maps AdWeave Meta MCP evidence into provider evidence with conversion guard", async () => {
  const adweave = {
    getAdAccounts: async () => ({ data: [{ id: "act_123", name: "AdLume Meta", currency: "PLN" }] }),
    getInsights: async (payload) => {
      assert.equal(payload.object_id, "act_123");
      return {
        data: [{
          campaign_id: "cmp_1",
          campaign_name: "Prospecting",
          spend: "320",
          clicks: "160",
          impressions: "12000",
          actions: [{ action_type: "lead", value: "8" }],
        }],
      };
    },
    getCampaigns: async () => ({ data: [{ id: "cmp_1", name: "Prospecting", objective: "OUTCOME_LEADS" }] }),
  };

  const snapshot = await fetchAdweaveMetaAdsSnapshot({
    LUMY_ADWEAVE_META_TIME_RANGE: "last_14d",
  }, { adweave });
  assert.equal(snapshot.metrics.spend, 320);
  assert.equal(snapshot.metrics.results, 8);
  assert.equal(snapshot.top_campaigns[0].campaign, "Prospecting");

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: { adweave },
  }, {
    LUMY_ADS_PROVIDER: "adweave",
    LUMY_ADWEAVE_META_TIME_RANGE: "last_14d",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "adweave_mcp_meta_ads_readonly");
  assert.equal(evidence.items[0].source_type, "managed_mcp");
  assert.equal(evidence.items[0].metrics.spend, 320);
  assert.equal(evidence.items[0].data_quality.efficiency_claims, "blocked_until_mapping_validated");
});

test("AdWeave Meta snapshot falls back to historical insights when recent range is empty", async () => {
  const requestedRanges = [];
  const adweave = {
    getAdAccounts: async () => ({ data: [{ id: "act_123", name: "AdLume Meta", currency: "PLN" }] }),
    getInsights: async (payload) => {
      requestedRanges.push(payload.time_range);
      if (payload.time_range === "last_14d") return { data: [] };
      return {
        data: [{
          campaign_name: "Historical Prospecting",
          spend: "120",
          clicks: "60",
          impressions: "6000",
          actions: [{ action_type: "lead", value: "4" }],
        }],
      };
    },
    getCampaigns: async () => ({ data: [{ id: "cmp_1", name: "Historical Prospecting", objective: "OUTCOME_LEADS" }] }),
  };

  const snapshot = await fetchAdweaveMetaAdsSnapshot({
    LUMY_ADWEAVE_META_TIME_RANGE: "last_14d",
    LUMY_ADWEAVE_META_FALLBACK_TIME_RANGES: "last_month",
  }, { adweave });
  assert.deepEqual(requestedRanges, ["last_14d", "last_month"]);
  assert.equal(snapshot.date_range.preset, "last_month");
  assert.equal(snapshot.insights.fallback_used, true);
  assert.equal(snapshot.metrics.spend, 120);

  const evidence = summarizePaidAdsSnapshot("Meta Ads", snapshot, {
    sourceLabel: "Meta Ads via AdWeave MCP",
    conversionNeedsValidation: true,
  });
  assert.equal(evidence.status, "partial");
  assert.equal(evidence.missing_fields.includes("meta_ads.recent_insights_empty_used_fallback_time_range"), true);
  assert.equal(evidence.data_quality.notes.some((note) => note.includes("last_14d") && note.includes("last_month")), true);
});

test("auto mode lets AdWeave handle Meta when Pipedream Meta reads are disabled", async () => {
  const adweave = {
    getAdAccounts: async () => ({ data: [{ id: "act_123", name: "AdLume Meta", currency: "PLN" }] }),
    getInsights: async () => ({
      data: [{
        campaign_name: "AdWeave Test",
        spend: "99",
        clicks: "30",
        impressions: "1500",
        actions: [{ action_type: "lead", value: "3" }],
      }],
    }),
    getCampaigns: async () => ({ data: [] }),
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => {
          throw new Error("Pipedream Meta should not be listed when reads are disabled and AdWeave is ready");
        },
        proxyRequest: async () => {
          throw new Error("Pipedream Meta proxy should not be called when AdWeave is ready");
        },
      },
      pipedream_external_user_id: "tester_meta",
      adweave,
      flyweel: {
        queryMetrics: async () => {
          throw new Error("Flyweel should not run after AdWeave returned Meta evidence");
        },
      },
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "false",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "adweave_mcp_meta_ads_readonly");
  assert.equal(evidence.items[0].metrics.spend, 99);
});

test("forced AdWeave does not silently fall back to another provider", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "adlume-forced-adweave-"));
  const metaPath = path.join(dir, "meta.json");
  await writeFile(metaPath, JSON.stringify({
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, results: 10 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, results: 7 }],
  }));

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
  }, {
    LUMY_ADS_PROVIDER: "adweave",
    LUMY_META_ADS_SNAPSHOT_PATH: metaPath,
  });

  assert.equal(evidence.status, "requested_not_connected");
  assert.deepEqual(evidence.available_sources, []);
  assert.equal(evidence.items[0].adapter, "adweave_mcp_meta_ads_readonly");
  assert.equal(evidence.missing_fields.some((field) => field.includes("AdWeave MCP client is not available")), true);
});

test("auto mode lets Flyweel handle Meta when Pipedream Meta reads are disabled", async () => {
  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => {
          throw new Error("Pipedream Meta should not be listed when reads are disabled and Flyweel is ready");
        },
        proxyRequest: async () => {
          throw new Error("Pipedream Meta proxy should not be called when Flyweel is ready");
        },
      },
      pipedream_external_user_id: "tester_meta",
      flyweel: {
        queryMetrics: async () => ({
          results: [{
            success: true,
            data: {
              data: [{
                channel: "Meta",
                campaign: "Advantage+ Test",
                objective: "OUTCOME_LEADS",
                currency: "PLN",
                spend: 210,
                clicks: 42,
                impressions: 3200,
                conversions: 6,
              }],
            },
          }],
        }),
      },
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "false",
    LUMY_FLYWEEL_DATE_PRESET: "last_14_days",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "flyweel_mcp_ads_readonly");
  assert.equal(evidence.items[0].source_type, "managed_mcp");
  assert.equal(evidence.items[0].metrics.spend, 210);
});

test("Pipedream Meta Ads proxy evidence can read insights when explicitly enabled", async () => {
  const calls = [];
  const pipedream = {
    listAccounts: async (payload) => {
      calls.push({ fn: "listAccounts", payload });
      return { data: [{ id: "apn_meta", name: "Tester Meta" }] };
    },
    proxyRequest: async (payload) => {
      calls.push({ fn: "proxyRequest", payload });
      if (payload.url.includes("/me/adaccounts")) {
        return { data: [{ id: "act_123", name: "Meta Account", currency: "PLN" }] };
      }
      return {
        data: [{
          campaign_id: "1",
          campaign_name: "Lead Gen",
          spend: "120.50",
          clicks: "80",
          impressions: "4000",
          actions: [{ action_type: "lead", value: "4" }],
        }],
      };
    },
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream,
      pipedream_external_user_id: "tester_meta",
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "pipedream",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_PIPEDREAM_META_ADS_READS_ENABLED: "true",
  });

  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "pipedream_connect_proxy_readonly");
  assert.equal(evidence.items[0].metrics.spend, 120.5);
  assert.equal(calls[0].payload.externalUserId, "tester_meta");
  assert.equal(calls[1].payload.accountId, "apn_meta");
  assert.equal(new URL(calls[1].payload.url).pathname, "/v25.0/me/adaccounts");
  assert.equal(new URL(calls[2].payload.url).pathname, "/v25.0/act_123/insights");
});

test("Meta OAuth builds login URL and reads available ad accounts without tester-entered tokens", async () => {
  const env = {
    LUMY_META_APP_ID: "app_123",
    LUMY_META_APP_SECRET: "secret_123",
    LUMY_META_GRAPH_VERSION: "v24.0",
    LUMY_META_OAUTH_SCOPES: "ads_read",
  };
  const redirectUri = "https://demo.example/api/meta/callback";
  const authUrl = new URL(buildMetaOAuthUrl({ state: "state_123", redirectUri, env }));

  assert.equal(hasMetaOAuthConfig(env), true);
  assert.deepEqual(metaOAuthStatus(env).scopes, ["ads_read"]);
  assert.equal(authUrl.origin, "https://www.facebook.com");
  assert.equal(authUrl.pathname, "/v24.0/dialog/oauth");
  assert.equal(authUrl.searchParams.get("client_id"), "app_123");
  assert.equal(authUrl.searchParams.get("redirect_uri"), redirectUri);
  assert.equal(authUrl.searchParams.get("state"), "state_123");
  assert.equal(authUrl.searchParams.get("scope"), "ads_read");

  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const target = new URL(String(url));
    calls.push(target);
    if (target.pathname === "/v24.0/oauth/access_token") {
      if (target.searchParams.get("grant_type") === "fb_exchange_token") {
        assert.equal(target.searchParams.get("fb_exchange_token"), "short_token");
        return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: "long_token", token_type: "bearer", expires_in: 5184000 }) };
      }
      assert.equal(target.searchParams.get("code"), "code_123");
      assert.equal(target.searchParams.get("redirect_uri"), redirectUri);
      return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: "short_token", token_type: "bearer", expires_in: 3600 }) };
    }
    if (target.pathname === "/v24.0/me/adaccounts") {
      assert.equal(target.searchParams.get("access_token"), null);
      assert.equal(options.headers.authorization, "Bearer long_token");
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          data: [
            { id: "act_222", account_id: "222", name: "Paused Meta", account_status: 2 },
            { id: "act_123", account_id: "123", name: "Active Meta", currency: "PLN", account_status: 1, business: { name: "AdLume" } },
          ],
        }),
      };
    }
    throw new Error(`unexpected fetch ${target.href}`);
  };

  const token = await exchangeMetaCode({ code: "code_123", redirectUri, env, fetchImpl: fakeFetch });
  const accounts = await fetchMetaAdAccounts(token.access_token, env, fakeFetch);
  const selected = chooseMetaAdAccount(accounts);

  assert.equal(token.access_token, "long_token");
  assert.equal(token.source, "long_lived_exchange");
  assert.equal(accounts.length, 2);
  assert.equal(selected.id, "act_123");
  assert.equal(calls.length, 3);
});

test("direct Meta OAuth evidence takes precedence over managed adapters in auto mode", async () => {
  const fetchCalls = [];
  const fakeFetch = async (url, options = {}) => {
    const target = String(url);
    fetchCalls.push(target);
    if (target.includes("/act_123?")) {
      assert.equal(options.headers.authorization, "Bearer meta-token");
      assert.equal(new URL(target).searchParams.get("access_token"), null);
      return { ok: true, status: 200, text: async () => JSON.stringify({ currency: "PLN" }) };
    }
    assert.equal(target.includes("/act_123/insights"), true);
    assert.equal(options.headers.authorization, "Bearer meta-token");
    assert.equal(new URL(target).searchParams.get("access_token"), null);
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        data: [{
          campaign_id: "1",
          campaign_name: "Prospecting",
          spend: "125",
          clicks: "50",
          impressions: "2000",
          actions: [{ action_type: "lead", value: "3" }],
        }],
      }),
    };
  };

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: {
      pipedream: {
        listAccounts: async () => {
          throw new Error("Pipedream should not be used when direct Meta OAuth is ready");
        },
        proxyRequest: async () => {
          throw new Error("Pipedream proxy should not be used when direct Meta OAuth is ready");
        },
      },
      pipedream_external_user_id: "tester_meta",
      flyweel: {
        queryMetrics: async () => {
          throw new Error("Flyweel should not be used when direct Meta OAuth is ready");
        },
      },
    },
    self_service_connect: true,
  }, {
    LUMY_ADS_PROVIDER: "auto",
    LUMY_CONNECT_AUTH_PROVIDER: "pipedream",
    LUMY_META_ADS_ACCOUNT_ID: "act_123",
    LUMY_META_ADS_ACCESS_TOKEN: "meta-token",
    LUMY_PROVIDER_START_DATE: "2026-05-01",
    LUMY_PROVIDER_END_DATE: "2026-05-10",
    LUMY_PIPEDREAM_META_APP_SLUG: "facebook_graph_api",
    LUMY_FLYWEEL_MCP_URL: "https://api.flyweel.example/mcp",
  }, fakeFetch);

  assert.equal(evidence.status, "available");
  assert.equal(evidence.items[0].provider, "Meta Ads");
  assert.equal(evidence.items[0].adapter, "meta_marketing_api_readonly");
  assert.equal(evidence.items[0].source_type, "live_api");
  assert.equal(fetchCalls.length, 2);
});

test("maps Flyweel MCP metrics into provider evidence", async () => {
  const client = {
    flyweel: {
      queryMetrics: async (payload) => {
        assert.equal(payload.queries[0].dataSource, "ads");
        assert.equal(payload.queries[0].dimensions.includes("account"), true);
        assert.equal(payload.queries[0].dimensions.includes("campaign"), true);
        return {
          results: [{
            success: true,
            data: {
              data: [
                {
                  channel: "Meta",
                  account: "AdLume",
                  campaign: "Prospecting",
                  campaign_id: "cmp_1",
                  currency: "PLN",
                  spend: 400,
                  clicks: 300,
                  impressions: 18000,
                  conversions: 10,
                  purchases: 8,
                  initiate_checkout: 2,
                  objective: "OUTCOME_SALES",
                  cost_per_conversion: 40,
                },
                {
                  channel: "Google",
                  account: "AdLume",
                  campaign: "Search Brand",
                  campaign_id: "cmp_2",
                  currency: "PLN",
                  spend: 120,
                  clicks: 80,
                  impressions: 4000,
                  conversions: 4,
                  cost_per_conversion: 30,
                },
              ],
            },
          }],
        };
      },
    },
  };

  const snapshots = await fetchFlyweelPaidAdsSnapshots(["Google Ads", "Meta Ads"], {
    LUMY_FLYWEEL_DATE_PRESET: "last_14_days",
  }, client);
  assert.equal(snapshots["Meta Ads"].metrics.spend, 400);
  assert.equal(snapshots["Meta Ads"].metrics.purchases, 8);
  assert.equal(snapshots["Meta Ads"].account_scope.status, "single_account");
  assert.equal(snapshots["Meta Ads"].account_name, "AdLume");
  assert.equal(snapshots["Meta Ads"].objective_summary[0].objective, "OUTCOME_SALES");
  assert.equal(snapshots["Google Ads"].top_campaigns[0].campaign, "Search Brand");

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads", "Meta Ads"],
    provider_clients: client,
  }, {
    LUMY_ADS_PROVIDER: "flyweel",
    LUMY_FLYWEEL_DATE_PRESET: "last_14_days",
  });
  assert.equal(evidence.status, "partial");
  assert.equal(evidence.provider_strategy.requested, "flyweel");
  assert.deepEqual(evidence.available_sources, ["Google Ads", "Meta Ads"]);
  assert.equal(evidence.items.every((item) => item.adapter === "flyweel_mcp_ads_readonly"), true);
  assert.equal(evidence.items.every((item) => item.source_type === "managed_mcp"), true);
  const metaItem = evidence.items.find((item) => item.provider === "Meta Ads");
  assert.equal(metaItem.status, "partial");
  assert.equal(metaItem.data_quality.efficiency_claims, "blocked_until_mapping_validated");
  assert.equal(metaItem.data_quality.conversion_breakdown.purchases, 8);
  assert.equal(evidence.missing_fields.some((field) => field.includes("meta_ads.conversion_mapping_validation")), true);
});

test("Flyweel Meta evidence flags mixed accounts and can filter by account", async () => {
  const client = {
    flyweel: {
      queryMetrics: async () => ({
        results: [{
          success: true,
          data: {
            data: [
              {
                channel: "Meta",
                account: "Firmowy Rajd Rowerowy",
                campaign: "NBF Sales",
                currency: "PLN",
                spend: 200,
                clicks: 100,
                impressions: 1000,
                conversions: 2,
                purchases: 2,
              },
              {
                channel: "Meta",
                account: "AdLume",
                campaign: "Signup",
                currency: "PLN",
                spend: 50,
                clicks: 20,
                impressions: 500,
                conversions: 1,
                registration: 1,
              },
            ],
          },
        }],
      }),
    },
  };

  const mixedEvidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: client,
  }, {
    LUMY_ADS_PROVIDER: "flyweel",
    LUMY_FLYWEEL_DATE_PRESET: "last_14_days",
  });
  const mixedMeta = mixedEvidence.items.find((item) => item.provider === "Meta Ads");
  assert.equal(mixedMeta.data_quality.account_scope.status, "mixed_accounts");
  assert.equal(mixedMeta.data_quality.account_scope.account_count, 2);
  assert.equal(mixedEvidence.missing_fields.some((field) => field.includes("meta_ads.account_scope_validation")), true);

  const filteredSnapshots = await fetchFlyweelPaidAdsSnapshots(["Meta Ads"], {
    LUMY_META_FLYWEEL_ACCOUNT_FILTER: "Firmowy Rajd Rowerowy",
  }, client);
  assert.equal(filteredSnapshots["Meta Ads"].metrics.spend, 200);
  assert.equal(filteredSnapshots["Meta Ads"].account_scope.status, "filtered");
  assert.equal(filteredSnapshots["Meta Ads"].account_scope.account_count, 1);
});

test("forced Flyweel does not silently fall back to another provider", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "adlume-forced-flyweel-"));
  const metaPath = path.join(dir, "meta.json");
  await writeFile(metaPath, JSON.stringify({
    ad_account_id: "act_123",
    currency: "PLN",
    date_range: { start_date: "2026-05-01", end_date: "2026-05-10" },
    metrics: { spend: 400, clicks: 300, impressions: 18000, results: 10 },
    top_campaigns: [{ campaign: "Prospecting", spend: 250, results: 7 }],
  }));

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
  }, {
    LUMY_ADS_PROVIDER: "flyweel",
    LUMY_META_ADS_SNAPSHOT_PATH: metaPath,
  });

  assert.equal(evidence.status, "requested_not_connected");
  assert.deepEqual(evidence.available_sources, []);
  assert.equal(evidence.missing_fields.some((field) => field.includes("Flyweel MCP client is not available")), true);
});

test("builds Flyweel query with campaign-level dimensions", () => {
  const query = buildFlyweelAdsQuery({ LUMY_FLYWEEL_DATE_PRESET: "last_30_days" });
  assert.equal(query.dateRange.preset, "last_30_days");
  assert.equal(query.metrics.includes("spend"), true);
  assert.equal(query.metrics.includes("purchases"), true);
  assert.equal(query.dimensions.length <= 5, true);
  assert.equal(query.dimensions.includes("account"), true);
  assert.equal(query.dimensions.includes("campaign"), true);
  assert.equal(query.dimensions.includes("channel"), true);
  assert.equal(query.dimensions.includes("objective"), true);
});

test("Flyweel bridge client posts query_metrics payload without leaking auth", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    assert.equal(options.headers.authorization, "Bearer bridge-secret");
    assert.equal(JSON.parse(options.body).queries[0].dataSource, "ads");
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        results: [{
          success: true,
          data: { data: [] },
        }],
      }),
    };
  };

  const env = {
    LUMY_FLYWEEL_BRIDGE_URL: "https://bridge.example.test/query_metrics",
    LUMY_FLYWEEL_BRIDGE_TOKEN: "bridge-secret",
  };
  assert.equal(hasFlyweelBridgeConfig(env), true);
  assert.deepEqual(flyweelBridgeStatus(env), {
    configured: true,
    mode: "bridge_http",
    host: "bridge.example.test",
    auth_configured: true,
  });

  const client = createFlyweelBridgeClient(env, fakeFetch);
  const result = await client.queryMetrics({ queries: [{ dataSource: "ads", metrics: ["spend"], dateRange: { preset: "last_14_days" } }] });
  assert.equal(result.results[0].success, true);
  assert.equal(calls.length, 1);
});

test("runtime Flyweel bridge can feed provider evidence", async () => {
  const fakeFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({
      results: [{
        success: true,
        data: {
          data: [{
            channel: "Meta",
            account: "AdLume",
            campaign: "Prospecting",
            campaign_id: "cmp_1",
            currency: "PLN",
            spend: 400,
            clicks: 300,
            impressions: 18000,
            conversions: 10,
          }],
        },
      }],
    }),
  });

  const env = {
    LUMY_ADS_PROVIDER: "flyweel",
    LUMY_FLYWEEL_BRIDGE_URL: "https://bridge.example.test/query_metrics",
    LUMY_FLYWEEL_DATE_PRESET: "last_14_days",
  };
  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
    provider_clients: buildAdsProviderClients(env, fakeFetch),
  }, env);
  assert.equal(evidence.status, "partial");
  assert.deepEqual(evidence.available_sources, ["Meta Ads"]);
  assert.equal(evidence.items[0].adapter, "flyweel_mcp_ads_readonly");
  assert.equal(evidence.items[0].data_quality.efficiency_claims, "blocked_until_mapping_validated");
});

test("remote Flyweel MCP HTTP client posts JSON-RPC tool call", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const body = JSON.parse(options.body);
    assert.equal(options.headers["X-API-Key"], "flyweel-secret");
    assert.equal(body.method, "tools/call");
    assert.equal(body.params.name, "query_metrics");
    assert.equal(body.params.arguments.queries[0].dataSource, "ads");
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        jsonrpc: "2.0",
        id: body.id,
        result: {
          content: [{
            type: "text",
            text: `${JSON.stringify({
              results: [{
                success: true,
                data: { data: [{ channel: "Meta", campaign: "Prospecting", spend: 100 }] },
              }],
            })}\n\nFor deeper metrics and insights visit flyweel.co`,
          }],
        },
      }),
    };
  };

  const env = {
    LUMY_FLYWEEL_MCP_URL: "https://api.flyweel.example/mcp",
    LUMY_FLYWEEL_API_KEY: "flyweel-secret",
  };
  assert.equal(hasFlyweelBridgeConfig(env), true);
  assert.deepEqual(flyweelBridgeStatus(env), {
    configured: true,
    mode: "remote_mcp_http",
    host: "api.flyweel.example",
    auth_configured: true,
  });

  const client = createFlyweelMcpHttpClient(env, fakeFetch);
  const result = await client.queryMetrics({ queries: [{ dataSource: "ads" }] });
  assert.equal(calls.length, 1);
  assert.equal(result.results[0].success, true);
  assert.equal(result.results[0].data.data[0].channel, "Meta");
});

test("remote Flyweel MCP HTTP client can call read-only setup status tools", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    const body = JSON.parse(options.body);
    calls.push({ url: String(url), body });
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        jsonrpc: "2.0",
        id: body.id,
        result: {
          structuredContent: {
            providers: {
              meta: { connected: true, totalAccounts: 8, selectedAccounts: 4, syncStatus: "completed" },
            },
          },
        },
      }),
    };
  };

  const client = createFlyweelMcpHttpClient({
    LUMY_FLYWEEL_MCP_URL: "https://api.flyweel.example/mcp",
    LUMY_FLYWEEL_API_KEY: "flyweel-secret",
  }, fakeFetch);
  const result = await client.getSetupStatus();
  assert.equal(calls[0].body.method, "tools/call");
  assert.equal(calls[0].body.params.name, "get_setup_status");
  assert.deepEqual(calls[0].body.params.arguments, {});
  assert.equal(result.providers.meta.selectedAccounts, 4);
});

test("normalizes Flyweel readiness into full audit source status", () => {
  const readiness = normalizeAdsIntegrationReadiness({
    bridgeStatus: { configured: true, mode: "remote_mcp_http" },
    setupStatus: {
      providers: {
        google: { connected: false, totalAccounts: 0, selectedAccounts: 0 },
        meta: { connected: true, totalAccounts: 8, selectedAccounts: 4, syncStatus: "completed", lastSync: "2026-05-12T05:31:05.073Z" },
      },
    },
    accountStatus: {
      providers: {
        meta: {
          accounts: [
            { id: "1", name: "AdLume", isSelected: true },
            { id: "2", name: "Sandbox", isSelected: false },
          ],
        },
      },
    },
    providerStatus: { requested: "auto" },
  });

  assert.equal(readiness.full_audit_ready, true);
  assert.equal(readiness.providers.google_ads.connected, false);
  assert.equal(readiness.providers.google_ads.readable, false);
  assert.equal(readiness.providers.meta_ads.connected, true);
  assert.equal(readiness.providers.meta_ads.readable, true);
  assert.equal(readiness.providers.meta_ads.selected_account_count, 4);
  assert.deepEqual(readiness.readable_sources, ["Meta Ads"]);
  assert.equal(readiness.write_policy, "read_only");
});

test("uses latest Pipeboard runtime evidence to resolve ads readiness mismatch", () => {
  const audit = {
    audit_id: "adlume-co-1778568424972",
    provider_evidence: {
      items: [
        {
          provider: "Google Ads",
          status: "available",
          adapter: "pipeboard_mcp_google_ads_readonly",
          account_id: "1234567890",
          account_name: "AdLume Google",
        },
        {
          provider: "Meta Ads",
          status: "partial",
          adapter: "pipeboard_mcp_meta_ads_readonly",
          account_id: "act_123",
          account_name: "AdLume Meta",
        },
      ],
    },
  };
  const sources = runtimeAdsEvidenceSourcesFromAudit(audit);
  const readiness = mergeAdsRuntimeEvidenceIntoReadiness({
    kind: "ads_readiness",
    full_audit_ready: false,
    auth_connected_sources: [],
    readable_sources: [],
    providers: {
      google_ads: {
        key: "google_ads",
        provider: "google",
        label: "Google Ads",
        connected: false,
        readable: false,
        missing: ["pipeboard_google_customer"],
        source: "pipeboard_mcp",
        auth_provider: "pipeboard",
        write_policy: "read_only_mcp_no_external_writes",
      },
      meta_ads: {
        key: "meta_ads",
        provider: "meta",
        label: "Meta Ads",
        connected: false,
        readable: false,
        missing: ["pipeboard_meta_account"],
        source: "pipeboard_mcp",
        auth_provider: "pipeboard",
        write_policy: "read_only_mcp_no_external_writes",
      },
    },
    write_policy: "user_authorized_oauth_only",
  }, audit);

  assert.equal(sources.length, 2);
  assert.equal(readiness.full_audit_ready, true);
  assert.deepEqual(readiness.readable_sources, ["Google Ads", "Meta Ads"]);
  assert.equal(readiness.providers.google_ads.readable, true);
  assert.equal(readiness.providers.meta_ads.readable, true);
  assert.deepEqual(readiness.providers.google_ads.missing, []);
  assert.equal(readiness.providers.meta_ads.runtime_evidence.adapter, "pipeboard_mcp_meta_ads_readonly");
  assert.equal(readiness.providers.meta_ads.write_policy, "read_only_mcp_no_external_writes");
});

test("uses latest managed runtime evidence even when the live fallback adapter produced the audit", () => {
  const readiness = mergeAdsRuntimeEvidenceIntoReadiness({
    full_audit_ready: false,
    auth_connected_sources: [],
    readable_sources: [],
    providers: {
      google_ads: {
        key: "google_ads",
        provider: "google",
        label: "Google Ads",
        connected: false,
        readable: false,
        missing: ["pipeboard_google_customer"],
        source: "pipeboard_mcp",
        auth_provider: "pipeboard",
        write_policy: "read_only_mcp_no_external_writes",
      },
      meta_ads: {
        key: "meta_ads",
        provider: "meta",
        label: "Meta Ads",
        connected: false,
        readable: false,
        missing: ["pipeboard_meta_account"],
        source: "pipeboard_mcp",
        auth_provider: "pipeboard",
        write_policy: "read_only_mcp_no_external_writes",
      },
    },
  }, {
    audit_id: "adlume-co-1779469039669",
    provider_evidence: {
      items: [
        { provider: "Google Ads", status: "available", adapter: "flyweel_mcp_ads_readonly", account_id: "QUACK MEDIA" },
        { provider: "Meta Ads", status: "partial", adapter: "flyweel_mcp_ads_readonly", account_id: "Firmowy Rajd Rowerowy" },
      ],
    },
  });

  assert.equal(readiness.full_audit_ready, true);
  assert.deepEqual(readiness.readable_sources, ["Google Ads", "Meta Ads"]);
  assert.equal(readiness.providers.google_ads.source, "flyweel_mcp");
  assert.equal(readiness.providers.meta_ads.auth_provider, "flyweel");
  assert.deepEqual(readiness.providers.meta_ads.missing, []);
});

test("reads Google Ads live API rows into the same evidence shape", async () => {
  const calls = [];
  const fakeFetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    assert.equal(String(url).includes("googleads.googleapis.com/v22/customers/1234567890/googleAds:search"), true);
    assert.equal(options.headers["developer-token"], "dev-token");
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        results: [
          {
            campaign: { id: "1", name: "Search Brand" },
            metrics: { costMicros: "500000000", clicks: "220", impressions: "12000", conversions: 14 },
          },
        ],
      }),
    };
  };

  const env = {
    LUMY_GOOGLE_ADS_CUSTOMER_ID: "123-456-7890",
    LUMY_GOOGLE_ADS_DEVELOPER_TOKEN: "dev-token",
    LUMY_GOOGLE_ADS_ACCESS_TOKEN: "access-token",
    LUMY_GOOGLE_ADS_CURRENCY: "PLN",
    LUMY_PROVIDER_START_DATE: "2026-05-01",
    LUMY_PROVIDER_END_DATE: "2026-05-10",
  };

  assert.equal(hasGoogleAdsLiveConfig(env), true);
  const snapshot = await fetchGoogleAdsSnapshot(env, fakeFetch);
  assert.equal(calls.length, 1);
  assert.equal(snapshot.metrics.spend, 500);
  assert.equal(snapshot.metrics.clicks, 220);
  assert.equal(snapshot.top_campaigns[0].campaign, "Search Brand");

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Google Ads"],
  }, env, fakeFetch);
  assert.equal(evidence.status, "available");
  assert.equal(evidence.items[0].adapter, "google_ads_api_readonly");
  assert.equal(evidence.items[0].source_type, "live_api");
});

test("reads Meta Ads live insights into the same evidence shape", async () => {
  const fakeFetch = async (url, options = {}) => {
    const target = String(url);
    if (target.includes("/act_123?")) {
      assert.equal(options.headers.authorization, "Bearer meta-token");
      assert.equal(new URL(target).searchParams.get("access_token"), null);
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ currency: "PLN" }),
      };
    }
    assert.equal(target.includes("/act_123/insights"), true);
    assert.equal(options.headers.authorization, "Bearer meta-token");
    assert.equal(new URL(target).searchParams.get("access_token"), null);
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        data: [
          {
            campaign_id: "1",
            campaign_name: "Prospecting",
            spend: "400",
            clicks: "300",
            impressions: "18000",
            actions: [{ action_type: "lead", value: "10" }],
          },
        ],
      }),
    };
  };

  const env = {
    LUMY_META_ADS_ACCOUNT_ID: "act_123",
    LUMY_META_ADS_ACCESS_TOKEN: "meta-token",
    LUMY_PROVIDER_START_DATE: "2026-05-01",
    LUMY_PROVIDER_END_DATE: "2026-05-10",
  };

  assert.equal(hasMetaAdsLiveConfig(env), true);
  const snapshot = await fetchMetaAdsSnapshot(env, fakeFetch);
  assert.equal(snapshot.metrics.spend, 400);
  assert.equal(snapshot.metrics.results, 10);
  assert.equal(snapshot.top_campaigns[0].campaign, "Prospecting");

  const evidence = await collectProviderEvidence({
    mode: "full",
    marketing_sources: ["Meta Ads"],
  }, env, fakeFetch);
  assert.equal(evidence.status, "available");
  assert.equal(evidence.items[0].adapter, "meta_marketing_api_readonly");
  assert.equal(evidence.items[0].source_type, "live_api");
});
