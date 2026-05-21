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
    <form id="intake-form" className="mt-[26px]" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="website-url">Website URL</label>

      {/* Glass pill container */}
      <div className="w-[min(100%,780px)] p-2 border border-white/[0.16] rounded-full bg-gradient-to-b from-white/[0.115] to-white/[0.055] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_22px_80px_rgba(0,0,0,0.28)] [backdrop-filter:blur(22px)_saturate(1.25)] max-[620px]:rounded-[30px]">
        <div
          className="grid items-center gap-2 max-[620px]:grid-cols-1"
          style={{ gridTemplateColumns: "minmax(0,1fr) minmax(278px,auto)" }}
        >
          <input
            id="website-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoComplete="url"
            required
            className="w-full min-w-0 min-h-[50px] px-[18px] border-0 rounded-full bg-[rgba(12,12,13,0.44)] text-white/[0.94] font-inter text-[15px] font-light outline-none focus:shadow-[inset_0_0_0_1px_rgba(134,255,29,0.5),0_0_0_4px_rgba(134,255,29,0.08)] max-[620px]:min-h-[46px]"
          />
          <div
            className="grid gap-2 max-[620px]:w-full max-[620px]:min-w-0"
            style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))", minWidth: 278 }}
          >
            <button
              className="w-full min-w-0 min-h-[50px] px-[18px] rounded-full bg-gradient-to-r from-primary-three to-primary-four text-surface font-inter text-[14px] font-[500] whitespace-nowrap shadow-glow-green hover:-translate-y-px hover:shadow-[0_12px_30px_rgba(134,255,29,0.25)] transition-all cursor-pointer disabled:cursor-default disabled:opacity-70 max-[620px]:min-h-[46px]"
              type="submit"
              disabled={isPending}
            >
              {isPending ? "Running…" : "Run site audit"}
            </button>

            <span
              className="btn-tooltip-wrap"
              data-tooltip="Connect Google Ads or Meta Ads to unlock spend and campaign data."
            >
              <button
                className="connected-audit-action w-full min-w-0 min-h-[50px] px-[18px] font-inter text-[14px] whitespace-nowrap max-[620px]:min-h-[46px]"
                type="button"
                disabled
              >
                Run full audit
              </button>
            </span>
          </div>
        </div>
      </div>

      <p className="mt-[11px] ml-[18px] text-white/[0.62] font-inter text-[14px] font-light max-[620px]:ml-0.5 max-[620px]:text-center">
        No credit card required.
      </p>
    </form>
  );
}
