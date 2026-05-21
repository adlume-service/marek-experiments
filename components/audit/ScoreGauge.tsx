import { scoreBand, scoreBandLabel } from "@/lib/utils";

interface Props {
  score: number | null;
  size?: number;
}

export default function ScoreGauge({ score, size = 88 }: Props) {
  const band = scoreBand(score);
  const label = scoreBandLabel(score);

  return (
    <div
      className="score-gauge"
      data-band={band}
      style={{ "--score": score ?? 0 } as React.CSSProperties}
      aria-label={`Score: ${score ?? "not connected"} — ${label}`}
    >
      <div className="score-gauge-inner">
        <strong
          style={{ fontSize: size > 72 ? "1.375rem" : "1rem" }}
          className="block font-bold leading-none text-primary-two"
        >
          {score !== null ? score : "--"}
        </strong>
        <span className="text-[0.625rem] text-muted uppercase tracking-[0.04em]">
          {label}
        </span>
      </div>
    </div>
  );
}
