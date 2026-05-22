import test from "node:test";
import assert from "node:assert/strict";
import { buildPilotReview, normalizePilotFeedback } from "../server.mjs";

function sampleAuditRecord() {
  return {
    audit_id: "adlume-co-1778740000000",
    url: "https://adlume.co",
    selected_sources: ["Google Ads", "Meta Ads"],
    audit: {
      executive_summary: "Tracking proof is the first blocker.",
      primary_blocker: "Validate conversion mapping before budget decisions.",
      decision_needed: "Approve the read-only repair plan or mark the audit incomplete.",
      recommendations: ["Keep CPA/ROAS blocked until mapping is validated."],
      missing_data: ["Primary conversion event proof is missing."],
      conversion_mapping_status: {
        status: "needs_validation",
        blocked_decisions: ["CPA/ROAS conclusions"],
      },
      source_coverage: [
        { source: "Website", status: "observed", used_for: ["context"], limitations: [] },
        { source: "Meta Ads", status: "observed", used_for: ["spend"], limitations: ["blocked_until_mapping_validated"] },
      ],
      findings: [
        {
          id: "F1",
          area: "conversion_mapping",
          severity: "critical",
          claim: "Meta conversion mapping needs proof.",
          evidence: [{ source: "Meta Ads", status: "guardrail", detail: "blocked_until_mapping_validated" }],
          confidence: "medium",
          next: "Validate the primary conversion event.",
        },
      ],
      tasks: [
        {
          id: "T1",
          title: "Map Meta conversion event",
          type: "prepare_tracking_checklist",
          why: "Conversion proof is missing.",
          outcome: "Confirm event mapping before any budget decision.",
          done: "Primary event mapping is confirmed.",
        },
      ],
      audit_scorecard: { score: 72 },
    },
  };
}

test("builds draft pilot review from an audit quality bar", () => {
  const review = buildPilotReview(sampleAuditRecord());
  assert.equal(review.kind, "one_client_pilot_review");
  assert.equal(review.audit_id, "adlume-co-1778740000000");
  assert.equal(review.scope.client_name, "AdLume");
  assert.equal(review.scope.selected_sources.length, 2);
  assert.equal(review.summary.score, 72);
  assert.equal(review.quality.status, "pass");
  assert.equal(review.summary.conversion_mapping_status, "needs_validation");
  assert.equal(review.feedback.complete, false);
  assert.equal(review.write_policy, "review_only_no_external_writes");
});

test("pilot feedback marks all five answers complete", () => {
  const feedback = normalizePilotFeedback({
    decision_after_audit: "Hold scale.",
    most_useful: "Tracking proof blocker.",
    generic_or_unneeded: "Nothing yet.",
    source_trust: "Partial trust.",
    next_test: "Yes, run another account.",
  });
  assert.equal(feedback.answered, 5);
  assert.equal(feedback.complete, true);
});

test("manual quality override recalculates critical failure", () => {
  const review = buildPilotReview(sampleAuditRecord(), {}, {
    quality_checks: [{ id: "source_trust", pass: false, detail: "User did not trust source proof." }],
    feedback: {
      decision_after_audit: "No decision.",
      most_useful: "Primary blocker.",
      generic_or_unneeded: "Too generic.",
      source_trust: "No.",
      next_test: "No.",
    },
  });
  assert.equal(review.quality.status, "fail");
  assert.deepEqual(review.quality.critical_failed, ["source_trust"]);
  assert.equal(review.feedback.complete, true);
});
