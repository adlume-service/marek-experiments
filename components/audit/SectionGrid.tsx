import type { SourceCoverage } from "@/lib/types";
import { scoreBand, scoreBandLabel } from "@/lib/utils";

interface Props {
  sources: SourceCoverage[];
}

export default function SectionGrid({ sources }: Props) {
  return (
    <div className="grid gap-[10px]" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))" }}>
      {sources.map((s) => {
        const band = scoreBand(s.score);
        return (
          <div
            key={s.source}
            className="bg-[var(--glass-strong)] border border-[var(--soft-line)] rounded-xl px-4 py-[14px]"
          >
            <span className="text-[0.75rem] text-muted-2">{s.source}</span>
            <div className="flex items-baseline gap-[6px] mt-[6px]">
              <strong className="text-[1.25rem] font-bold">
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
