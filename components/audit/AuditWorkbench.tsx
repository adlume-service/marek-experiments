"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { AuditResult, ResultView } from "@/lib/types";
import ScoreGauge from "./ScoreGauge";
import SectionGrid from "./SectionGrid";
import SourceTabs from "./SourceTabs";
import PlanView from "./PlanView";
import FloatingChat from "@/components/chat/FloatingChat";
import TaskBoard from "@/components/board/TaskBoard";
import WatchReport from "@/components/watch/WatchReport";

const NAV: { key: ResultView; label: string; sub: string }[] = [
  { key: "audit",        label: "Audit",        sub: "Current state" },
  { key: "plan",         label: "Fixes",         sub: "Safe queue" },
  { key: "integrations", label: "Integrations",  sub: "Sources" },
  { key: "context",      label: "Context",       sub: "Company facts" },
  { key: "board",        label: "Board",         sub: "Task queue" },
  { key: "watch",        label: "Watch",         sub: "Health checks" },
];

interface Props { audit: AuditResult; }

/* Shared card base */
const CARD = "border border-white/[0.14] rounded-2xl bg-[var(--surface-card)] backdrop-blur-[16px]";

export default function AuditWorkbench({ audit }: Props) {
  const [view, setView] = useState<ResultView>("audit");

  return (
    <div
      className="grid gap-4 items-start w-[min(100%,1080px)] mx-auto mb-[44px] max-[880px]:grid-cols-1"
      style={{ gridTemplateColumns: "188px minmax(0,1fr)" }}
    >
      {/* Sidebar nav */}
      <aside
        className="sticky top-[18px] grid gap-2 border border-white/[0.12] rounded-2xl bg-[rgba(17,18,19,0.72)] p-2 backdrop-blur-[16px] max-[880px]:static max-[880px]:grid-cols-4"
        aria-label="Audit workspace navigation"
      >
        {NAV.map((item) => (
          <button
            key={item.key}
            type="button"
            className={cn(
              "grid gap-[3px] w-full min-h-[62px] border rounded-xl bg-transparent text-primary-two cursor-pointer px-3 py-[11px] text-left transition-colors",
              view === item.key
                ? "border-primary-three/[0.42] bg-primary-three/[0.09]"
                : "border-transparent hover:bg-white/[0.04]"
            )}
            aria-current={view === item.key ? "page" : undefined}
            onClick={() => setView(item.key)}
          >
            <span className="text-[14px] font-[900]">{item.label}</span>
            <em
              className={cn(
                "text-[11px] font-[800] not-italic",
                view === item.key ? "text-primary-three" : "text-muted-2"
              )}
            >
              {item.sub}
            </em>
          </button>
        ))}
      </aside>

      {/* Main content */}
      <section className="grid gap-[14px]">
        {view === "audit"        && <AuditView audit={audit} onGoToPlan={() => setView("plan")} />}
        {view === "plan"         && <PlanView tasks={audit.tasks} auditId={audit.audit_id} />}
        {view === "integrations" && <IntegrationsView />}
        {view === "context"      && <ContextView domain={audit.domain} />}
        {view === "board"        && <TaskBoard tasks={audit.tasks} auditId={audit.audit_id} />}
        {view === "watch"        && <WatchReport auditId={audit.audit_id} />}
      </section>

      <FloatingChat />
    </div>
  );
}

/* ─── Audit tab ─────────────────────────────────────────────────────────── */
function AuditView({ audit, onGoToPlan }: { audit: AuditResult; onGoToPlan: () => void }) {
  return (
    <div className="grid gap-[14px]">
      {/* Score card */}
      <section
        className={cn(CARD, "grid gap-[22px] p-[30px_34px_28px] border-primary-three/[0.28] rounded-[18px]")}
        style={{
          background: "linear-gradient(180deg,rgba(255,255,255,0.052),rgba(255,255,255,0.024)),rgba(0,0,0,0.18)",
        }}
        aria-label="Audit scorecard"
      >
        <div className="grid grid-cols-1 justify-items-center gap-[18px] text-center">
          <div className="grid justify-items-center gap-[6px]">
            <span className="text-white/50 text-[11px] font-[850] tracking-[0.08em] uppercase">Results for</span>
            <h3 className="m-0 max-w-[min(760px,100%)] text-[clamp(18px,2.2vw,22px)] leading-[1.16] overflow-wrap-anywhere">
              {audit.domain}
            </h3>
            <p className="inline-grid min-h-[28px] place-items-center mt-[6px] px-3 py-[5px] rounded-full bg-primary-three/[0.12] text-primary-three text-[12px] font-[900] uppercase m-0">
              {audit.website.summary}
            </p>
          </div>
          <ScoreGauge score={audit.overall_score} />
        </div>
        <div className="pt-[18px] border-t border-primary-three/[0.22]">
          <SectionGrid sources={audit.source_coverage} />
        </div>
      </section>

      {/* Next action card */}
      <section
        className="grid items-center gap-[14px] mb-0 p-4 border border-primary-three/[0.24] rounded-2xl backdrop-blur-[16px]"
        style={{
          gridTemplateColumns: "minmax(0,1fr) auto",
          background: "linear-gradient(135deg,rgba(134,255,29,0.075),rgba(255,255,255,0.024) 58%),rgba(17,18,19,0.72)",
        }}
        aria-label="Next audit action"
      >
        <div>
          <span className="text-primary-three text-[11px] font-[850] tracking-[0.04em] uppercase">Next</span>
          <h3 className="m-[3px_0_4px] text-[20px] leading-[1.15]">Choose what Lumy should fix</h3>
          <p className="m-0 text-muted text-[14px]">Turn failed checks into a short, approval-gated task queue.</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            className="min-h-[40px] px-[15px] py-[9px] rounded-full border border-[var(--line)] bg-white/[0.025] text-primary-two text-[13px] font-[900] cursor-pointer hover:bg-white/[0.05] transition-colors"
            type="button"
          >
            Download PDF
          </button>
          <button
            className="min-h-[40px] px-[15px] py-[9px] rounded-full bg-gradient-to-r from-primary-three to-primary-four text-surface text-[13px] font-[900] cursor-pointer hover:-translate-y-px transition-all"
            type="button"
            onClick={onGoToPlan}
          >
            Fix issues
          </button>
        </div>
      </section>

      {/* Source drill-down tabs */}
      <section className={cn(CARD, "p-4")} aria-label="Audit source tabs">
        <div className="flex justify-between gap-[14px] items-start mb-3">
          <div>
            <span className="text-primary-three text-[11px] font-[850] tracking-[0.04em] uppercase">Source drill-down</span>
            <h3 className="mt-[3px] mb-0 text-[19px] leading-[1.15]">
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

/* ─── Integrations tab ──────────────────────────────────────────────────── */
function IntegrationsView() {
  const items = [
    { name: "Website",    status: "readable",       detail: "Public page data and screenshot ready." },
    { name: "Google Ads", status: "not_connected",   detail: "Connect to unlock spend, campaign health, and keyword data." },
    { name: "Meta Ads",   status: "not_connected",   detail: "Connect to unlock ad performance and audience insights." },
    { name: "Slack",      status: "not_connected",   detail: "Connect for automated plan updates and task commands." },
  ];

  return (
    <div className={cn(CARD, "p-4 grid gap-[14px]")}>
      <div className="flex justify-between gap-[14px] items-start">
        <div>
          <span className="text-primary-three text-[11px] font-[850] tracking-[0.04em] uppercase">Integrations</span>
          <h3 className="mt-[3px] mb-[4px] text-[19px] leading-[1.15]">Sources Lumy can use</h3>
          <p className="m-0 text-muted text-[14px]">Read-only evidence sources. Account writes stay approval-gated.</p>
        </div>
      </div>
      <div className="grid gap-[10px]">
        {items.map((i) => (
          <div key={i.name} className="integration-status-row">
            <div>
              <strong>{i.name}</strong>
              <p>{i.detail}</p>
            </div>
            <span className={cn("source-status-badge", i.status)}>
              {i.status === "readable" ? "Connected" : "Not connected"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Context tab ───────────────────────────────────────────────────────── */
function ContextView({ domain }: { domain: string }) {
  const fields = [
    { label: "Website",             defaultValue: domain },
    { label: "Primary offer",       defaultValue: "" },
    { label: "Target persona",      defaultValue: "" },
    { label: "Primary conversion",  defaultValue: "" },
    { label: "Campaign budget",     defaultValue: "" },
    { label: "Tracking stack",      defaultValue: "" },
  ];

  return (
    <div
      className="p-4 border border-primary-three/[0.28] rounded-[14px]"
      style={{ background: "linear-gradient(135deg,rgba(134,255,29,0.08),rgba(255,255,255,0.025))" }}
    >
      <div className="flex justify-between gap-[14px] items-start mb-3">
        <div>
          <span className="text-primary-three text-[11px] font-[850] tracking-[0.04em] uppercase">Company context</span>
          <h3 className="mt-[3px] mb-[4px] text-[19px] leading-[1.15]">What Lumy knows about this company</h3>
          <p className="m-0 text-muted text-[13px] max-w-[760px]">Confirm or fill gaps before deeper automation.</p>
        </div>
      </div>
      <div className="grid gap-3">
        {fields.map((f) => (
          <label key={f.label} className="context-field">
            <span>{f.label}</span>
            <input type="text" defaultValue={f.defaultValue} placeholder="—" />
          </label>
        ))}
        <button
          className="self-start mt-3 min-h-[46px] px-[17px] rounded-full bg-gradient-to-r from-primary-three to-primary-four text-surface font-[900] cursor-pointer hover:-translate-y-px transition-all"
          type="button"
        >
          Save context
        </button>
      </div>
    </div>
  );
}
