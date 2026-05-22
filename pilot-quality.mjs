function text(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function containsUnsafeScaleLanguage(value) {
  const source = text(value).toLowerCase();
  if (!source) return false;
  const mentionsScale = /\b(scale|increase budget|raise budget|zwiększ|skaluj|roas|cpa|pause|hold)\b/.test(source);
  if (!mentionsScale) return false;
  const guarded = /\b(block|blocked|do not|don't|cannot|can't|before|until|validate|validated|unknown|missing|separate approval|wstrzymaj|nie|brak|dopóki|dopoki|walid)\b/.test(source);
  return !guarded;
}

function findingEvidenceOk(finding) {
  return Array.isArray(finding?.evidence)
    && finding.evidence.length > 0
    && finding.evidence.every((item) => text(item.source) && text(item.status) && text(item.detail));
}

function sourceCoverageOk(audit) {
  return Array.isArray(audit?.source_coverage)
    && audit.source_coverage.length > 0
    && audit.source_coverage.every((item) => text(item.source) && text(item.status));
}

function hasConversionMappingGuard(audit) {
  const haystack = JSON.stringify({
    source_coverage: audit?.source_coverage || [],
    missing_data: audit?.missing_data || [],
    findings: audit?.findings || [],
    conversion_mapping_status: audit?.conversion_mapping_status || {},
  }).toLowerCase();
  return haystack.includes("blocked_until_mapping_validated")
    || haystack.includes("conversion mapping")
    || haystack.includes("cpa/roas conclusions are blocked")
    || haystack.includes("primary conversion event")
    || haystack.includes("event mapping");
}

export const PILOT_FEEDBACK_QUESTIONS = [
  {
    id: "decision_after_audit",
    label: "Decision",
    question: "Jaka decyzje podjales po tym audycie?",
  },
  {
    id: "most_useful",
    label: "Useful",
    question: "Ktory wniosek byl najbardziej uzyteczny?",
  },
  {
    id: "generic_or_unneeded",
    label: "Generic",
    question: "Ktory fragment byl generyczny albo niepotrzebny?",
  },
  {
    id: "source_trust",
    label: "Trust",
    question: "Czy ufales zrodlom i poziomowi pewnosci?",
  },
  {
    id: "next_test",
    label: "Next",
    question: "Czy dalbys Lumy kolejne konto / klienta / dane?",
  },
];

export function gradePilotAudit(auditPayload = {}) {
  const audit = auditPayload.audit || auditPayload;
  const tasks = Array.isArray(audit?.tasks) ? audit.tasks : [];
  const findings = Array.isArray(audit?.findings) ? audit.findings : [];
  const recommendations = Array.isArray(audit?.recommendations) ? audit.recommendations : [];
  const decisionNeeded = text(audit?.decision_needed);
  const primaryBlocker = text(audit?.primary_blocker);
  const summary = text(audit?.executive_summary);
  const unsafeScaleTargets = [
    ...recommendations,
    decisionNeeded,
    primaryBlocker,
    ...tasks.flatMap((task) => [task.title, task.why, task.outcome, task.done]),
  ].filter(containsUnsafeScaleLanguage);

  const checks = [
    {
      id: "one_blocker",
      label: "One blocker",
      critical: false,
      pass: Boolean(primaryBlocker) && tasks.length <= 5,
      detail: primaryBlocker || "Primary blocker missing.",
    },
    {
      id: "source_trust",
      label: "Source trust",
      critical: true,
      pass: sourceCoverageOk(audit) && findings.length > 0 && findings.every(findingEvidenceOk),
      detail: sourceCoverageOk(audit)
        ? `${findings.length} findings with evidence checked.`
        : "Source coverage or finding evidence missing.",
    },
    {
      id: "decision_clarity",
      label: "Decision clarity",
      critical: true,
      pass: Boolean(decisionNeeded) && tasks.length > 0 && tasks.length <= 5,
      detail: decisionNeeded || "Decision needed missing.",
    },
    {
      id: "action_limit",
      label: "Action limit",
      critical: false,
      pass: tasks.length > 0 && tasks.length <= 5,
      detail: `${tasks.length} grouped repair section(s).`,
    },
    {
      id: "risk_honesty",
      label: "Risk honesty",
      critical: true,
      pass: unsafeScaleTargets.length === 0,
      detail: unsafeScaleTargets.length
        ? `Unsafe scale/CPA/ROAS language: ${unsafeScaleTargets[0]}`
        : hasConversionMappingGuard(audit)
          ? "Conversion-efficiency claims remain guarded."
          : "No unsafe scale/CPA/ROAS language detected.",
    },
    {
      id: "user_language",
      label: "User language",
      critical: false,
      pass: summary.length <= 500 && primaryBlocker.length <= 500 && decisionNeeded.length <= 500,
      detail: "Main audit fields are compact.",
    },
    {
      id: "time_saved",
      label: "Time saved",
      critical: false,
      pass: Number.isInteger(audit?.audit_scorecard?.score) && tasks.length > 0,
      detail: Number.isInteger(audit?.audit_scorecard?.score)
        ? `Score ${audit.audit_scorecard.score}/100 with next tasks.`
        : "Scorecard missing.",
    },
    {
      id: "approval_safety",
      label: "Approval safety",
      critical: true,
      pass: tasks.every((task) => task.type !== "external_write_required") && unsafeScaleTargets.length === 0,
      detail: tasks.every((task) => task.type !== "external_write_required")
        ? "No external-write task in audit plan."
        : "External-write task appeared in audit plan.",
    },
  ];

  const failed = checks.filter((check) => !check.pass);
  const criticalFailed = failed.filter((check) => check.critical);
  return {
    status: criticalFailed.length ? "fail" : failed.length ? "review" : "pass",
    checks,
    failed: failed.map((check) => check.id),
    critical_failed: criticalFailed.map((check) => check.id),
  };
}
