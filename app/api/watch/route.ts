import { NextRequest, NextResponse } from "next/server";
import { loadAudit } from "@/lib/storage";
import type { WatchReport, WatchAnomaly, Severity } from "@/lib/types";

function scoreToSeverity(score: number | null): Severity {
  if (score === null) return "medium";
  if (score < 30) return "critical";
  if (score < 50) return "high";
  if (score < 70) return "medium";
  return "low";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { audit_id?: string };
    const auditId = body.audit_id;
    if (!auditId) return NextResponse.json({ error: "audit_id required" }, { status: 400 });

    const audit = await loadAudit(auditId);
    if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

    const anomalies: WatchAnomaly[] = [];
    const contextGaps: string[] = [];

    for (const finding of audit.findings) {
      anomalies.push({
        id: `finding-${anomalies.length}`,
        title: finding.title,
        severity: finding.severity,
        detail: finding.detail,
      });
    }

    if (audit.google_ads) {
      const s = scoreToSeverity(audit.google_ads.score);
      if (audit.google_ads.score !== null && audit.google_ads.score < 70) {
        anomalies.push({
          id: "google-ads-score",
          title: `Google Ads score below threshold (${audit.google_ads.score})`,
          severity: s,
          detail: audit.google_ads.summary,
        });
      }
      for (const f of audit.google_ads.findings) {
        anomalies.push({ id: `ga-${anomalies.length}`, title: f.title, severity: f.severity, detail: f.detail });
      }
    }

    if (audit.meta_ads) {
      const s = scoreToSeverity(audit.meta_ads.score);
      if (audit.meta_ads.score !== null && audit.meta_ads.score < 70) {
        anomalies.push({
          id: "meta-ads-score",
          title: `Meta Ads score below threshold (${audit.meta_ads.score})`,
          severity: s,
          detail: audit.meta_ads.summary,
        });
      }
    }

    const sourceCoverage = audit.source_coverage ?? [];
    for (const src of sourceCoverage) {
      if (src.status === "not_connected") {
        contextGaps.push(`${src.source} is not connected — evidence is incomplete.`);
      }
    }

    if (!audit.google_ads) contextGaps.push("Google Ads not audited.");
    if (!audit.meta_ads) contextGaps.push("Meta Ads not audited.");
    if (!audit.analytics) contextGaps.push("Analytics not audited.");

    const report: WatchReport = {
      generated_at: new Date().toISOString(),
      anomalies: anomalies.sort((a, b) => {
        const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
        return (order[a.severity] ?? 4) - (order[b.severity] ?? 4);
      }),
      context_gaps: contextGaps,
    };

    return NextResponse.json(report);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
