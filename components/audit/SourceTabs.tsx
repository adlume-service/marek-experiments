"use client";

import { useState } from "react";
import type { AuditResult } from "@/lib/types";

interface Props {
  audit: AuditResult;
}

const TABS = [
  { key: "website", label: "Website" },
  { key: "meta", label: "Meta Ads" },
  { key: "google", label: "Google Ads" },
  { key: "analytics", label: "Analytics" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function SourceTabs({ audit }: Props) {
  const [active, setActive] = useState<TabKey>("website");

  const sourceMap = {
    website: audit.website,
    meta: audit.meta_ads,
    google: audit.google_ads,
    analytics: audit.analytics,
  };

  const current = sourceMap[active];

  return (
    <div>
      <div role="tablist" aria-label="Audit sources" style={{ display: "flex", gap: 4, marginBottom: 16 }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={active === tab.key}
            onClick={() => setActive(tab.key)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              fontSize: "0.8125rem",
              fontWeight: 500,
              border: "1px solid",
              borderColor: active === tab.key ? "rgba(134,255,29,0.4)" : "var(--soft-line)",
              background: active === tab.key ? "var(--green-glass)" : "var(--glass)",
              color: active === tab.key ? "var(--chartreuse)" : "var(--muted)",
              transition: "all 0.15s",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {current ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {current.checks.map((c) => (
              <div key={c.id} className="check-row">
                <span
                  className={`check-dot ${c.pass ? "pass" : `fail ${c.severity}`}`}
                  aria-hidden="true"
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>{c.label}</span>
                    {!c.pass && (
                      <span
                        style={{
                          fontSize: "0.6875rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          padding: "2px 7px",
                          borderRadius: 4,
                          background:
                            c.severity === "critical"
                              ? "rgba(255,107,95,0.1)"
                              : c.severity === "high"
                                ? "rgba(251,146,60,0.1)"
                                : "rgba(232,255,13,0.08)",
                          color:
                            c.severity === "critical"
                              ? "var(--danger)"
                              : c.severity === "high"
                                ? "#fb923c"
                                : "var(--muted)",
                          flexShrink: 0,
                        }}
                      >
                        {c.severity}
                      </span>
                    )}
                  </div>
                  <p style={{ margin: "2px 0 0", fontSize: "0.8125rem", color: "var(--muted)" }}>{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: "32px 0",
              textAlign: "center",
              color: "var(--muted-2)",
              fontSize: "0.875rem",
            }}
          >
            <p style={{ margin: 0 }}>Not connected — run a full audit to see {active.replace("google", "Google Ads").replace("meta", "Meta Ads").replace("analytics", "Analytics")} data.</p>
          </div>
        )}
      </div>
    </div>
  );
}
