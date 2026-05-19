export type Severity = "critical" | "high" | "medium" | "low";
export type BoardStatus = "to_do" | "in_progress" | "needs_action" | "done";
export type ConnectionStatus = "readable" | "not_connected" | "error";
export type ScoreBand = "strong" | "good" | "partial" | "weak" | "critical" | "waiting";
export type ResultView = "audit" | "plan" | "integrations" | "context";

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
