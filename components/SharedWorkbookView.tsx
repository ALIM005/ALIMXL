"use client";

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { parseShareKey, shareColLabel, type ShareSnapshot } from "../lib/share-snapshot.mjs";

const NUMERIC = /^[-+(]?[\d,.]+%?\)?$/;
const HEAD: CSSProperties = {
  background: "#F3F2F1",
  color: "#323130",
  WebkitTextFillColor: "#323130",
  border: "1px solid #C8C6C4",
  fontWeight: 600,
  fontSize: 12,
  position: "sticky",
  top: 0,
  zIndex: 1,
};

export default function SharedWorkbookView({ snapshot }: { snapshot: ShareSnapshot }) {
  const [active, setActive] = useState(0);
  const sheet = snapshot.sheets[Math.min(active, snapshot.sheets.length - 1)];

  const covered = useMemo(() => {
    const set = new Set<string>();
    for (const [key, cell] of Object.entries(sheet.cells)) {
      const pos = parseShareKey(key);
      if (!pos) continue;
      for (let r = 0; r < (cell.rs ?? 1); r += 1) {
        for (let c = 0; c < (cell.cs ?? 1); c += 1) {
          if (r || c) set.add(`${pos.row + r}:${pos.col + c}`);
        }
      }
    }
    return set;
  }, [sheet]);

  const colNumbers = useMemo(() => Array.from({ length: sheet.cols }, (_, i) => i + 1), [sheet.cols]);
  const rowNumbers = useMemo(() => Array.from({ length: sheet.rows }, (_, i) => i + 1), [sheet.rows]);
  const widthOf = (col: number) => sheet.widths[String(col - 1)] ?? 96;
  const totalWidth = 48 + colNumbers.reduce((sum, col) => sum + widthOf(col), 0);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between gap-3 bg-[#0B5D1E] px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-sm font-bold" style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}>
            {snapshot.name}
          </span>
          <span
            className="rounded bg-white/20 px-2 py-0.5 text-[11px] font-bold"
            style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}
          >
            Read-only
          </span>
        </div>
        <Link
          href="/"
          className="shrink-0 text-xs font-bold underline"
          style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}
        >
          Open ALIMXL
        </Link>
      </header>

      <main className="flex-1 overflow-auto">
        <table className="border-collapse" style={{ tableLayout: "fixed", width: totalWidth }}>
          <colgroup>
            <col style={{ width: 48 }} />
            {colNumbers.map((col) => (
              <col key={col} style={{ width: widthOf(col) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th style={{ ...HEAD, left: 0, zIndex: 2 }} />
              {colNumbers.map((col) => (
                <th key={col} style={HEAD}>
                  {shareColLabel(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowNumbers.map((row) => (
              <tr key={row}>
                <th style={{ ...HEAD, position: "sticky", top: "auto", left: 0 }}>{row}</th>
                {colNumbers.map((col) => {
                  if (covered.has(`${row}:${col}`)) return null;
                  const cell = sheet.cells[`${shareColLabel(col)}${row}`];
                  const text = cell?.t ?? "";
                  const color = cell?.c ?? "#000000";
                  const style: CSSProperties = {
                    border: "1px solid #E1DFDD",
                    padding: "2px 6px",
                    height: 24,
                    fontSize: 13,
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                    color,
                    WebkitTextFillColor: color,
                    background: cell?.bg,
                    fontWeight: cell?.b ? 700 : undefined,
                    fontStyle: cell?.i ? "italic" : undefined,
                    textAlign: cell?.a ?? (NUMERIC.test(text) ? "right" : "left"),
                  };
                  return (
                    <td key={col} colSpan={cell?.cs} rowSpan={cell?.rs} style={style} title={text}>
                      {text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {snapshot.truncated && (
          <p className="p-3 text-xs" style={{ color: "#605E5C", WebkitTextFillColor: "#605E5C" }}>
            This is a partial view. Some sheets or cells were too far from the main data to include.
          </p>
        )}
      </main>

      <nav className="flex gap-1 overflow-x-auto border-t border-[#C8C6C4] bg-[#F3F2F1] px-2 py-1" aria-label="Sheets">
        {snapshot.sheets.map((item, index) => (
          <button
            key={`${item.name}-${index}`}
            type="button"
            onClick={() => setActive(index)}
            className={`shrink-0 rounded px-3 py-1 text-xs ${index === active ? "bg-white font-bold shadow" : "hover:bg-white/60"}`}
            style={{ color: "#000000", WebkitTextFillColor: "#000000" }}
          >
            {item.name}
          </button>
        ))}
      </nav>
    </div>
  );
}
