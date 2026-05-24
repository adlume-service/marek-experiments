export type Severity = "critical" | "high" | "medium" | "low";
export type BoardStatus = "to_do" | "in_progress" | "needs_action" | "done";
export type ConnectionStatus = "readable" | "not_connected" | "error";
export type ScoreBand = "strong" | "good" | "partial" | "weak" | "critical" | "waiting";
export type ResultView = "audit" | "plan" | "integrations" | "context" | "board" | "watch";

export interface AuditCheck {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
  severity: Severity;
}

export interface Evidence {
  source: string;
  status: string;
  detail: string;
}

export interface AuditFinding {
  area: string;
  severity: Severity;
  title: string;
  detail: string;
  evidence: Evidence[];
  missing_proof: string | null;
}

export interface AuditTask {
  id: string;
  title: string;
  why: string;
  outcome: string;
  effort: string;
  type: string;
  board_status: BoardStatus;
}

export interface SourceAudit {
  score: number | null;
  label: string;
  checks: AuditCheck[];
  findings: AuditFinding[];
  summary: string;
}

export interface SourceCoverage {
  source: string;
  status: ConnectionStatus;
  score: number | null;
}

export interface AuditResult {
  audit_id: string;
  url: string;
  domain: string;
  created_at: string;
  overall_score: number;
  source_coverage: SourceCoverage[];
  website: SourceAudit;
  google_ads: SourceAudit | null;
  meta_ads: SourceAudit | null;
  analytics: SourceAudit | null;
  findings: AuditFinding[];
  tasks: AuditTask[];
  fetch_error: string | null;
}

export interface IntegrationStatus {
  website: { readable: boolean };
  google_ads: { connected: boolean; readable: boolean };
  meta_ads: { connected: boolean; readable: boolean };
  slack: { connected: boolean };
  full_audit_ready: boolean;
}

export interface ChatMessage {
  role: "user" | "lumy";
  content: string;
  timestamp: string;
}

/* ─── Watch / Monitor types ──────────────────────────────────────────────── */
export interface WatchAnomaly {
  id: string;
  title: string;
  severity: Severity;
  detail: string;
}

export interface WatchReport {
  generated_at: string;
  anomalies: WatchAnomaly[];
  context_gaps: string[];
}

/* ─── Provider / Execution registry types ────────────────────────────────── */
export interface ProviderAdapter {
  provider: string;
  label: string;
  status: string;
  cost: string;
  role: string;
  verification_needed?: string;
}

export interface ProviderAction {
  action_id: string;
  platform: string;
  adapter: string;
  execution_mode: string;
  risk_tier: string;
  read: boolean;
  propose: boolean;
  dry_run: boolean;
  execute: boolean;
  verify: boolean;
  approval_required: boolean;
  approval_copy: string;
  manual_fallback: string;
  verification_method: string;
}

export interface ExecutionRegistryStatus {
  version: string;
  cost_policy: string;
  write_policy: string;
  approval_gate: string;
  adapters: Record<string, ProviderAdapter>;
  action_count: number;
  actions_by_mode: Record<string, number>;
  actions_by_platform: Record<string, number>;
  external_write_actions: string[];
  blocked_until_verified: string[];
}

/* ─── Company context ────────────────────────────────────────────────────── */
export interface CompanyContext {
  domain: string;
  primary_offer: string;
  target_persona: string;
  primary_conversion: string;
  campaign_budget: string;
  tracking_stack: string;
  [key: string]: string;
}
