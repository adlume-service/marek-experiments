"use client";

import { useState } from "react";

const FIELDS = [
  { key: "primary_offer",      label: "Primary offer",      placeholder: "e.g. Performance marketing services" },
  { key: "target_persona",     label: "Target persona",     placeholder: "e.g. E-commerce founders, €1M+ revenue" },
  { key: "primary_conversion", label: "Primary conversion", placeholder: "e.g. Discovery call booked" },
  { key: "campaign_budget",    label: "Campaign budget",    placeholder: "e.g. €3,000/mo across Meta + Google" },
  { key: "tracking_stack",     label: "Tracking stack",     placeholder: "e.g. GA4 + GTM + Meta Pixel + CAPI" },
  { key: "rules",              label: "Operator rules",     placeholder: "e.g. Never pause campaigns without approval" },
];

export default function ContextDocument() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  function handleChange(key: string, value: string) {
    setSaved(false);
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    try {
      await fetch("/api/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      setSaved(true);
    } catch {
      // silent — user can retry
    }
  }

  return (
    <>
      <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, marginBottom: 16 }}>
        <div>
          <span style={{ color: "var(--chartreuse)", fontSize: 11, fontWeight: 900, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            Company context
          </span>
          <strong style={{ display: "block", color: "var(--white)", fontSize: 22, marginTop: 4 }}>
            What Lumy knows
          </strong>
        </div>
        <button
          type="button"
          onClick={handleSave}
          style={{
            minHeight: 40,
            padding: "0 16px",
            border: "1px solid rgba(134,255,29,0.3)",
            borderRadius: 999,
            background: "rgba(134,255,29,0.08)",
            color: saved ? "var(--chartreuse)" : "var(--white)",
            fontSize: 13,
            fontWeight: 900,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {saved ? "Saved ✓" : "Save context"}
        </button>
      </header>

      <dl>
        {FIELDS.map((f) => (
          <div key={f.key}>
            <dt>{f.label}</dt>
            <dd>
              <input
                className="context-field"
                type="text"
                placeholder={f.placeholder}
                value={values[f.key] ?? ""}
                onChange={(e) => handleChange(f.key, e.target.value)}
                style={{
                  width: "100%",
                  minHeight: 40,
                  padding: "8px 12px",
                  border: "1px solid rgba(255,255,255,0.13)",
                  borderRadius: 10,
                  background: "rgba(255,255,255,0.04)",
                  color: "var(--white)",
                  fontSize: 15,
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
