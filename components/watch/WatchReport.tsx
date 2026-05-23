"use client";

import { useEffect, useState } from "react";
import type { WatchReport as WatchReportData, WatchAnomaly } from "@/lib/types";

interface Props {
  auditId: string;
}

export default function WatchReport({ auditId }: Props) {
  const [report, setReport] = useState<WatchReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchReport() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audit_id: auditId }),
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data = (await res.json()) as WatchReportData;
      setReport(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchReport(); }, [auditId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="watch-report">
        <p style={{ color: "var(--muted)", fontSize: "14px" }}>Running health checks…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="watch-report">
        <p style={{ color: "var(--danger)", fontSize: "14px" }}>Error: {error}</p>
      </div>
    );
  }

  const anomalies = report?.anomalies ?? [];
  const gaps = report?.context_gaps ?? [];

  return (
    <div className="watch-report">
      <div className="watch-report-head">
        <h3>Health check</h3>
        <button type="button" className="watch-refresh-btn" onClick={fetchReport}>
          Refresh
        </button>
      </div>

      {anomalies.length === 0 ? (
        <div className="watch-empty">
          <strong>All clear</strong>
          <span>No anomalies detected.</span>
        </div>
      ) : (
        <div className="watch-anomaly-list">
          {anomalies.map((a: WatchAnomaly) => (
            <div key={a.id} className="watch-anomaly" data-severity={a.severity}>
              <span className="watch-severity-dot" data-severity={a.severity} />
              <div>
                <strong>{a.title}</strong>
                <p>{a.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {gaps.length > 0 && (
        <div className="watch-context-gaps">
          <span>Context gaps</span>
          <ul>
            {gaps.map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
