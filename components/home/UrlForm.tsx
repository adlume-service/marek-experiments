"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import LumyOperatingOverlay, { type AnalysisStep } from "@/components/loading/LumyOperatingOverlay";

const STEPS: AnalysisStep[] = ["url", "tracking", "google", "meta", "roadmap"];

const STEP_COPY: Record<AnalysisStep, { title: string; note: string }> = {
  url:      { title: "Reading the business and account signals.", note: "Lumy is scanning the page structure and tracking setup." },
  tracking: { title: "Diagnosing tracking and conversion setup.", note: "Checking tag coverage, pixel health, and event quality." },
  google:   { title: "Turning the audit into approval-ready operator actions.", note: "Mapping findings to the 386-task execution library." },
  meta:     { title: "Preparing client-ready recommendations.", note: "Structuring insights for Slack delivery." },
  roadmap:  { title: "Preparing actions.", note: "Turning the audit into approval-ready operator actions." },
};

export default function UrlForm() {
  const [url, setUrl] = useState("https://adlume.co");
  const [isPending, startTransition] = useTransition();
  const [activeStep, setActiveStep] = useState<AnalysisStep | undefined>(undefined);
  const [progress, setProgress] = useState(0);
  const router = useRouter();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isPending) {
      let stepIdx = 0;
      setActiveStep(STEPS[0]);
      setProgress(8);

      intervalRef.current = setInterval(() => {
        stepIdx = Math.min(stepIdx + 1, STEPS.length - 1);
        setActiveStep(STEPS[stepIdx]);
        setProgress(Math.round(((stepIdx + 1) / STEPS.length) * 90));
      }, 1400);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setActiveStep(undefined);
      setProgress(0);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPending]);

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
        const data = (await res.json()) as { audit_id: string };
        setProgress(100);
        router.push(`/audit/${data.audit_id}`);
      }
    });
  }

  const stepCopy = activeStep ? STEP_COPY[activeStep] : STEP_COPY.url;

  return (
    <>
      {isPending && (
        <LumyOperatingOverlay
          title={stepCopy.title}
          note={stepCopy.note}
          progress={progress}
          activeStep={activeStep}
          channel="Website scan"
        />
      )}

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
    </>
  );
}
