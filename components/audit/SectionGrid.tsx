import type { SourceCoverage } from "@/lib/types";
import { scoreBand, scoreBandLabel } from "@/lib/utils";

interface Props {
  sources: SourceCoverage[];
}

export default function SectionGrid({ sources }: Props) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
      {sources.map((s) => {
        const band = scoreBand(s.score);
        return (
          <div
            key={s.source}
            style={{
              background: "var(--glass-strong)",
              border: "1px solid var(--soft-line)",
              borderRadius: 12,
              padding: "14px 16px",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "var(--muted-2)" }}>{s.source}</span>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 6 }}>
              <strong style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {s.score !== null ? s.score : "--"}
              </strong>
              <span className="source-badge" data-band={band}>
                {s.score !== null ? scoreBandLabel(s.score) : "Not connected"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
