"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function UrlForm() {
  const [url, setUrl] = useState("https://adlume.co");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url) return;
    startTransition(async () => {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (res.ok) {
        const data = await res.json() as { audit_id: string };
        router.push(`/audit/${data.audit_id}`);
      }
    });
  }

  return (
    <form id="intake-form" className="command-form" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="website-url">Website URL</label>
      <div className="command-glass">
        <div className="command-row">
          <input
            id="website-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoComplete="url"
            required
          />
          <div className="command-actions">
            <button
              className="primary-action"
              type="submit"
              disabled={isPending}
            >
              {isPending ? "Running…" : "Run site audit"}
            </button>
            <span
              className="full-audit-button-wrap"
              data-tooltip="Connect Google Ads or Meta Ads to unlock spend and campaign data."
            >
              <button
                className="secondary-action connected-audit-action"
                type="button"
                disabled
              >
                Run full audit
              </button>
            </span>
          </div>
        </div>
      </div>
      <p className="trust-line">No credit card required.</p>
    </form>
  );
}
