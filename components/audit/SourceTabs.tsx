"use client";

import { useState } from "react";
import type { AuditResult } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  audit: AuditResult;
}

const TABS = [
  { key: "website", label: "Website" },
  { key: "meta",    label: "Meta Ads" },
  { key: "google",  label: "Google Ads" },
  { key: "analytics", label: "Analytics" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function SourceTabs({ audit }: Props) {
  const [active, setActive] = useState<TabKey>("website");

  const sourceMap = {
    website:   audit.website,
    meta:      audit.meta_ads,
    google:    audit.google_ads,
    analytics: audit.analytics,
  };

  const current = sourceMap[active];

  return (
    <div>
      <div role="tablist" aria-label="Audit sources" className="flex gap-1 mb-4">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={active === tab.key}
            onClick={() => setActive(tab.key)}
            className={cn(
              "px-[14px] py-2 rounded-lg text-[0.8125rem] font-[500] border transition-all",
              active === tab.key
                ? "border-primary-three/40 bg-[var(--green-glass)] text-primary-three"
                : "border-[var(--soft-line)] bg-[var(--glass)] text-muted"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {current ? (
          <div className="flex flex-col">
            {current.checks.map((c) => (
              <div key={c.id} className="check-row">
                <span
                  className={cn("check-dot", c.pass ? "pass" : `fail ${c.severity}`)}
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[0.875rem] font-[500]">{c.label}</span>
                    {!c.pass && (
                      <span
                        className={cn(
                          "text-[0.6875rem] uppercase tracking-[0.05em] px-[7px] py-[2px] rounded flex-shrink-0",
                          c.severity === "critical" && "bg-danger/10 text-danger",
                          c.severity === "high"     && "bg-[rgba(251,146,60,0.1)] text-[#fb923c]",
                          c.severity !== "critical" && c.severity !== "high" && "bg-primary-four/[0.08] text-muted"
                        )}
                      >
                        {c.severity}
                      </span>
                    )}
                  </div>
                  <p className="m-0 mt-[2px] text-[0.8125rem] text-muted">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-muted-2 text-[0.875rem]">
            <p className="m-0">
              Not connected — run a full audit to see{" "}
              {active.replace("google", "Google Ads").replace("meta", "Meta Ads").replace("analytics", "Analytics")} data.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
