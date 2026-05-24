"use client";

import Image from "next/image";

export type AnalysisStep = "url" | "tracking" | "google" | "meta" | "roadmap";

const STEPS: { id: AnalysisStep; label: string }[] = [
  { id: "url",      label: "Read" },
  { id: "tracking", label: "Diagnose" },
  { id: "google",   label: "Actions" },
  { id: "meta",     label: "Client copy" },
  { id: "roadmap",  label: "Schedule" },
];

interface Props {
  title?: string;
  note?: string;
  progress?: number;
  activeStep?: AnalysisStep;
  channel?: string;
}

function stepState(id: AnalysisStep, activeStep?: AnalysisStep): "done" | "active" | "idle" {
  if (!activeStep) return "idle";
  const stepIds = STEPS.map((s) => s.id);
  const activeIdx = stepIds.indexOf(activeStep);
  const thisIdx = stepIds.indexOf(id);
  if (thisIdx < activeIdx) return "done";
  if (thisIdx === activeIdx) return "active";
  return "idle";
}

export default function LumyOperatingOverlay({
  title = "Reading the business and account signals.",
  note = "Lumy is finding the first useful move.",
  progress = 0,
  activeStep,
  channel = "Website scan",
}: Props) {
  return (
    <div className="lumy-operating-overlay" role="status" aria-live="polite">
      <div className="loading-card">
        <div className="lumy-orb">
          <Image src="/assets/adlume-sygnet.svg" alt="Lumy" width={52} height={52} />
        </div>

        <p className="lumy-kicker">Lumy is operating</p>

        <h2 className="loading-title">{title}</h2>

        <div className="loading-track">
          <div className="loading-progress-bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="analysis-steps">
          {STEPS.map((step) => (
            <span key={step.id} data-state={stepState(step.id, activeStep)}>
              {step.label}
            </span>
          ))}
        </div>

        <p className="loading-note">{note}</p>

        <div className="handoff-note">
          <span className="handoff-note-dot" aria-hidden="true" />
          <strong>USING: <em>{channel}</em></strong>
        </div>
      </div>
    </div>
  );
}
