import test from "node:test";
import assert from "node:assert/strict";
import { auditPdfFileName, buildAuditPdfHtml } from "../server.mjs";

function sampleAudit() {
  return {
    audit_id: "adlume-co-1778740000000",
    url: "https://adlume.co",
    audit: {
      audit_scorecard: {
        score: 58,
        sections: [
          {
            key: "website",
            label: "Website",
            score: 72,
            passed: 2,
            total: 3,
            groups: [
              {
                title: "Conversion path",
                checks: [
                  { status: "pass", title: "Primary CTA", detail: "CTA visible." },
                  { status: "review", title: "Lead capture", detail: "Needs confirmation.", manual_review_required: true },
                  { status: "fail", title: "Tracking hint", detail: "No event proof." },
                ],
              },
            ],
          },
        ],
      },
      primary_blocker: "Validate conversion mapping before budget decisions.",
      decision_needed: "Approve selected fixes or mark missing data.",
      confidence: "medium",
      what_works: ["Website has a clear CTA."],
      what_does_not_work: ["Conversion tracking needs proof."],
      missing_data: ["Primary conversion event mapping."],
      source_coverage: [
        { source: "Website", status: "available", limitations: [] },
        { source: "Meta Ads", status: "guarded", limitations: ["CPA/ROAS blocked until mapping is valid."] },
      ],
      tasks: [
        {
          title: "Validate conversion mapping",
          outcome: "Confirm the business event before any scale decision.",
          actions: ["Open Meta Events Manager.", "Compare the event with the primary website conversion."],
        },
      ],
    },
  };
}

test("builds client-facing audit PDF HTML from scorecard output", () => {
  const html = buildAuditPdfHtml(sampleAudit());
  assert.match(html, /AdLume \/ Lumy audit/);
  assert.match(html, /58/);
  assert.match(html, /Validate conversion mapping before budget decisions/);
  assert.match(html, /Needs manual review/);
  assert.match(html, /No Google Ads, Meta Ads, GTM, Slack, or email write action is triggered/);
});

test("escapes audit text in PDF HTML", () => {
  const audit = sampleAudit();
  audit.audit.primary_blocker = "<script>alert('x')</script>";
  const html = buildAuditPdfHtml(audit);
  assert.equal(html.includes("<script>alert"), false);
  assert.match(html, /&lt;script&gt;alert\('x'\)&lt;\/script&gt;/);
});

test("uses audit URL for stable PDF filename", () => {
  assert.equal(auditPdfFileName(sampleAudit()), "lumy-audit-adlume-co.pdf");
});
