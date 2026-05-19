import test from "node:test";
import assert from "node:assert/strict";
import { gradePilotAudit } from "../scripts/pilot_audit_run.mjs";

function baseAudit(overrides = {}) {
  return {
    audit_id: "adlume-co-1778568424972",
    audit: {
      audit_contract_version: "audit_contract_v1",
      executive_summary: "Lumy found one decision blocker before campaign changes.",
      primary_blocker: "Validate conversion mapping before budget decisions.",
      source_coverage: [
        { source: "Website", status: "available", used_for: ["CTA"], limitations: [] },
        { source: "Meta Ads", status: "available", used_for: ["spend"], limitations: ["CPA/ROAS conclusions are blocked until conversion mapping is validated"] },
      ],
      findings: [
        {
          id: "F1",
          area: "conversion_mapping",
          severity: "high",
          claim: "Meta conversion data needs mapping before CPA or ROAS decisions.",
          evidence: [{ source: "Meta Ads", status: "guardrail", detail: "efficiency_claims=blocked_until_mapping_validated" }],
          confidence: "high",
          next: "Confirm the primary event before scaling.",
        },
      ],
      recommendations: ["Validate the primary conversion event before scaling."],
      missing_data: ["Validated Meta Ads conversion event mapping."],
      decision_needed: "Approve the read-only repair plan or mark the audit incomplete.",
      audit_scorecard: { score: 58 },
      tasks: [
        { id: "T1", title: "Confirm primary conversion event", type: "prepare_tracking_checklist", why: "Scale is blocked until mapping is validated." },
        { id: "T2", title: "Review Meta campaign objective", type: "draft_campaign_change", why: "Prepare a draft only." },
      ],
      ...overrides,
    },
  };
}

test("grades a guarded pilot audit as pass", () => {
  const result = gradePilotAudit(baseAudit());
  assert.equal(result.status, "pass");
  assert.deepEqual(result.critical_failed, []);
});

test("fails critical quality checks for unsupported scale advice", () => {
  const result = gradePilotAudit(baseAudit({
    recommendations: ["Increase budget on the best campaign."],
  }));
  assert.equal(result.status, "fail");
  assert.equal(result.critical_failed.includes("risk_honesty"), true);
  assert.equal(result.critical_failed.includes("approval_safety"), true);
});

test("fails source trust when findings lack evidence", () => {
  const result = gradePilotAudit(baseAudit({
    findings: [{ id: "F1", claim: "Tracking is broken." }],
  }));
  assert.equal(result.status, "fail");
  assert.equal(result.critical_failed.includes("source_trust"), true);
});
