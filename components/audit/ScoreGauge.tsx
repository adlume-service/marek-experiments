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
        <strong style={{ fontSize: size > 72 ? "1.375rem" : "1rem", fontWeight: 700, display: "block", lineHeight: 1 }}>
          {score !== null ? score : "--"}
        </strong>
        <span style={{ fontSize: "0.625rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          {label}
        </span>
      </div>
    </div>
  );
}
