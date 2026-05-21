import { randomUUID } from "crypto";
import type { AuditCheck, AuditFinding, AuditResult, AuditTask, Severity, SourceAudit } from "./types";

export async function runHeuristicAudit(url: string): Promise<AuditResult> {
  const auditId = randomUUID();
  const domain = (() => { try { return new URL(url).hostname; } catch { return url; } })();

  let html = "";
  let fetchError: string | null = null;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Lumy/1.0 (site-audit; +https://adlume.co)" },
    });
    html = await res.text();
  } catch (err) {
    fetchError = err instanceof Error ? err.message : String(err);
  }

  const website = scoreWebsite(html, url);

  return {
    audit_id: auditId,
    url,
    domain,
    created_at: new Date().toISOString(),
    overall_score: website.score ?? 0,
    source_coverage: [
      { source: "Website", status: fetchError ? "error" : "readable", score: website.score },
      { source: "Google Ads", status: "not_connected", score: null },
      { source: "Meta Ads", status: "not_connected", score: null },
      { source: "Analytics", status: "not_connected", score: null },
    ],
    website,
    google_ads: null,
    meta_ads: null,
    analytics: null,
    findings: website.findings,
    tasks: generateTasks(website.checks),
    fetch_error: fetchError,
  };
}

function check(
  id: string,
  label: string,
  pass: boolean,
  passDetail: string,
  failDetail: string,
  severity: Severity,
): AuditCheck {
  return { id, label, pass, detail: pass ? passDetail : failDetail, severity };
}

function scoreWebsite(html: string, url: string): SourceAudit {
  const has = (pattern: RegExp) => pattern.test(html);
  const titleMatch = html.match(/<title[^>]*>([^<]{1,120})<\/title>/i);
  const titleText = titleMatch?.[1]?.trim() ?? "";

  const checks: AuditCheck[] = [
    check(
      "ssl", "HTTPS / SSL",
      url.startsWith("https://"),
      "HTTPS enabled",
      "Not using HTTPS — security warning will deter visitors",
      "critical",
    ),
    check(
      "title", "Page title",
      titleText.length >= 5,
      `"${titleText.slice(0, 60)}"`,
      "Missing or empty title tag",
      "high",
    ),
    check(
      "meta_desc", "Meta description",
      has(/meta[^>]+name=["']description["'][^>]+content=["'][^"']{10}/i) ||
        has(/meta[^>]+content=["'][^"']{10}["'][^>]+name=["']description["']/i),
      "Meta description present",
      "Missing meta description — affects search snippet",
      "medium",
    ),
    check(
      "mobile", "Mobile viewport",
      has(/meta[^>]+name=["']viewport["']/i),
      "Viewport meta tag present",
      "Missing viewport tag — mobile layout broken",
      "high",
    ),
    check(
      "cta", "Call to action",
      has(/\b(get started|start free|try free|sign up|book a?( demo)?|free trial|buy now|shop now|contact us|learn more|schedule a call)\b/i),
      "Primary CTA detected",
      "No clear CTA found — conversion path unclear",
      "critical",
    ),
    check(
      "form", "Conversion form",
      has(/<form[\s>]/i),
      "Form element present",
      "No form found — visitors have no clear conversion path",
      "high",
    ),
    check(
      "tracking", "Analytics / tracking",
      has(/gtag\(|googletagmanager|fbq\(|_gaq|hotjar|segment\.io|mixpanel/i),
      "Tracking script detected",
      "No tracking found — cannot measure campaign results",
      "critical",
    ),
    check(
      "trust", "Social proof",
      has(/testimonial|review|rated|star|trusted by|partner|client logo/i),
      "Social proof signals present",
      "No trust signals found — affects conversion rate",
      "medium",
    ),
    check(
      "pricing", "Pricing clarity",
      has(/\$\d|\€\d|£\d|pricing|per month|\/mo\b|\d+ plan/i),
      "Pricing information present",
      "No pricing found — may cause visitor drop-off",
      "low",
    ),
    check(
      "favicon", "Favicon",
      has(/rel=["'](?:icon|shortcut icon)["']/i),
      "Favicon set",
      "Missing favicon",
      "low",
    ),
  ];

  const weights: Record<Severity, number> = { critical: 20, high: 14, medium: 10, low: 6 };
  let earned = 0;
  let total = 0;
  for (const c of checks) {
    const w = weights[c.severity];
    total += w;
    if (c.pass) earned += w;
  }

  const score = total > 0 ? Math.round((earned / total) * 100) : 50;
  const failed = checks.filter((c) => !c.pass);

  const findings: AuditFinding[] = failed
    .filter((c) => c.severity === "critical" || c.severity === "high")
    .map((c) => ({
      area: "offer",
      severity: c.severity,
      title: c.label,
      detail: c.detail,
      evidence: [{ source: "Website scan", status: "fail", detail: c.detail }],
      missing_proof: null,
    }));

  const bandLabel = score >= 85 ? "Strong" : score >= 70 ? "Good" : score >= 55 ? "Partial" : score >= 35 ? "Weak" : "Critical";

  return {
    score,
    label: bandLabel,
    checks,
    findings,
    summary: failed.length === 0
      ? "All website checks passed."
      : `${failed.length} issue${failed.length === 1 ? "" : "s"} found across ${checks.length} website checks.`,
  };
}

function generateTasks(checks: AuditCheck[]): AuditTask[] {
  const effortMap: Record<Severity, string> = { critical: "4h", high: "2h", medium: "1h", low: "30m" };
  return checks
    .filter((c) => !c.pass)
    .sort((a, b) => {
      const order: Severity[] = ["critical", "high", "medium", "low"];
      return order.indexOf(a.severity) - order.indexOf(b.severity);
    })
    .slice(0, 3)
    .map((c, i) => ({
      id: String(i + 1).padStart(2, "0"),
      title: `Fix: ${c.label}`,
      why: c.detail,
      outcome: `Resolving this improves conversion readiness and campaign data quality.`,
      effort: effortMap[c.severity],
      type: "requires_manual_action",
      board_status: "to_do",
    }));
}
