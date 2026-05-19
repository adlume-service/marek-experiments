"use client";

import { useState } from "react";
import type { AuditResult, ResultView } from "@/lib/types";
import ScoreGauge from "./ScoreGauge";
import SectionGrid from "./SectionGrid";
import SourceTabs from "./SourceTabs";
import PlanView from "./PlanView";
import FloatingChat from "@/components/chat/FloatingChat";

const NAV: { key: ResultView; label: string; sub: string }[] = [
  { key: "audit", label: "Audit", sub: "Current state" },
  { key: "plan", label: "Fixes", sub: "Safe queue" },
  { key: "integrations", label: "Integrations", sub: "Sources" },
  { key: "context", label: "Context", sub: "Company facts" },
];

interface Props {
  audit: AuditResult;
}

export default function AuditWorkbench({ audit }: Props) {
  const [view, setView] = useState<ResultView>("audit");

  return (
    <div className="audit-workbench-layout with-sidebar">
      <aside className="result-sidebar" aria-label="Audit workspace navigation">
        {NAV.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`result-nav-item${view === item.key ? " active" : ""}`}
            aria-current={view === item.key ? "page" : undefined}
            onClick={() => setView(item.key)}
          >
            <span>{item.label}</span>
            <em>{item.sub}</em>
          </button>
        ))}
      </aside>

      <section className="audit-workbench-shell">
        {view === "audit" && <AuditView audit={audit} onGoToPlan={() => setView("plan")} />}
        {view === "plan" && <PlanView tasks={audit.tasks} auditId={audit.audit_id} />}
        {view === "integrations" && <IntegrationsView />}
        {view === "context" && <ContextView domain={audit.domain} />}
      </section>

      <FloatingChat />
    </div>
  );
}

function AuditView({ audit, onGoToPlan }: { audit: AuditResult; onGoToPlan: () => void }) {
  return (
    <div className="result-view" data-result-panel="audit">
      <section className="audit-score-card" aria-label="Audit scorecard">
        <div className="audit-score-hero">
          <div className="audit-score-title-block">
            <span>Results for</span>
            <h3>{audit.domain}</h3>
            <p>{audit.website.summary}</p>
          </div>
          <ScoreGauge score={audit.overall_score} />
        </div>
        <div className="audit-section-grid">
          <SectionGrid sources={audit.source_coverage} />
        </div>
      </section>

      <section className="audit-next-action-card" aria-label="Next audit action">
        <div>
          <span>Next</span>
          <h3>Choose what Lumy should fix</h3>
          <p>Turn failed checks into a short, approval-gated task queue.</p>
        </div>
        <div className="audit-next-actions">
          <button className="secondary-action compact" type="button">Download PDF</button>
          <button className="primary-action compact" type="button" onClick={onGoToPlan}>Fix issues</button>
        </div>
      </section>

      <section className="audit-tabs-card" aria-label="Audit source tabs">
        <div className="workbench-section-head">
          <div>
            <span>Source drill-down</span>
            <h3>
              {audit.website.findings.length > 0
                ? `${audit.website.findings.length} issue${audit.website.findings.length === 1 ? "" : "s"} to resolve`
                : "All checks passed"}
            </h3>
          </div>
        </div>
        <SourceTabs audit={audit} />
      </section>
    </div>
  );
}

function IntegrationsView() {
  const items = [
    { name: "Website", status: "readable", detail: "Public page data and screenshot ready." },
    { name: "Google Ads", status: "not_connected", detail: "Connect to unlock spend, campaign health, and keyword data." },
    { name: "Meta Ads", status: "not_connected", detail: "Connect to unlock ad performance and audience insights." },
    { name: "Slack", status: "not_connected", detail: "Connect for automated plan updates and task commands." },
  ];

  return (
    <div className="result-view result-integrations-card" data-result-panel="integrations">
      <div className="workbench-section-head">
        <div>
          <span>Integrations</span>
          <h3>Sources Lumy can use</h3>
          <p>Read-only evidence sources. Account writes stay approval-gated.</p>
        </div>
      </div>
      <div className="result-integration-grid" id="result-integrations-panel">
        {items.map((i) => (
          <div key={i.name} className="integration-status-row">
            <div>
              <strong>{i.name}</strong>
              <p>{i.detail}</p>
            </div>
            <span className={`source-status-badge ${i.status}`}>
              {i.status === "readable" ? "Connected" : "Not connected"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContextView({ domain }: { domain: string }) {
  const fields = [
    { label: "Website", defaultValue: domain },
    { label: "Primary offer", defaultValue: "" },
    { label: "Target persona", defaultValue: "" },
    { label: "Primary conversion", defaultValue: "" },
    { label: "Campaign budget", defaultValue: "" },
    { label: "Tracking stack", defaultValue: "" },
  ];

  return (
    <div className="result-view company-context-card" data-result-panel="context">
      <div className="workbench-section-head">
        <div>
          <span>Company context</span>
          <h3>What Lumy knows about this company</h3>
          <p>Confirm or fill gaps before deeper automation.</p>
        </div>
      </div>
      <div className="company-context-panel">
        {fields.map((f) => (
          <label key={f.label} className="context-field">
            <span>{f.label}</span>
            <input type="text" defaultValue={f.defaultValue} placeholder="—" />
          </label>
        ))}
        <button className="primary-action" type="button" style={{ marginTop: 12, alignSelf: "flex-start" }}>
          Save context
        </button>
      </div>
    </div>
  );
}
