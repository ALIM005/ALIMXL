"use client";

import { Chip, btnGhost } from "../production/ui";
import { RANGES, printStyle } from "./lib";
import type { RangeKey } from "./lib";

export default function ReportBar({
  range, onRange, onCsv,
}: {
  range?: RangeKey;
  onRange?: (k: RangeKey) => void;
  onCsv: () => void;
}) {
  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2">
      <style>{printStyle}</style>
      {range && onRange && RANGES.map((r) => (
        <Chip key={r.key} active={range === r.key} onClick={() => onRange(r.key)}>{r.label}</Chip>
      ))}
      <div className="ml-auto flex gap-2">
        <button className={btnGhost} onClick={onCsv}>Export CSV</button>
        <button className={btnGhost} onClick={() => window.print()}>Print / PDF</button>
      </div>
    </div>
  );
}
