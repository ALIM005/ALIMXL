"use client";
// New Document popover (centered). Opens/closes from the "+ New" button (click again to close), File > New, Ctrl+N. Esc also closes.
// All text comes from the interface language (English main, Bangla by switch).
import { PRINT_TEMPLATES } from "../lib/creative/creative-templates.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const GROUPS = [
  { id: "card", color: "#2563eb" }, { id: "form", color: "#16a34a" }, { id: "flyer", color: "#f59e0b" },
  { id: "poster", color: "#ec4899" }, { id: "banner", color: "#06b6d4" },
];

function Thumb({ w, h, color }: { w: number; h: number; color: string }) {
  const k = Math.min(46 / w, 34 / h);
  return <span className="cr-thumb"><i style={{ width: Math.max(6, w * k), height: Math.max(6, h * k), borderColor: color, background: color + "33" }} /></span>;
}

type Tr = (key: string, vars?: Record<string, string | number>) => string;

export default function CreativeNewDialog({ onPick, onOpenFile, onClose, tr }: { onPick: (id: string) => void; onOpenFile: (f: File) => void; onClose: () => void; tr: Tr }) {
  const all = PRINT_TEMPLATES as unknown as any[];
  const known = new Set(GROUPS.map((g) => g.id));
  const groups = [...GROUPS, { id: "other", color: "#6b7280" }];
  return (
    <div className="cr-popover" role="dialog" aria-label={tr("dlg.title")}>
      <div className="cr-pop-head"><h3>{tr("dlg.title")}</h3><span>{tr("dlg.sub")}</span><button className="cr-pop-close" onClick={onClose} aria-label={tr("ui.close")} title={tr("dlg.closeTitle")}>✕</button></div>
      <div className="cr-pop-body">
        {groups.map((g) => {
          const items = all.filter((t) => (g.id === "other" ? !known.has(t.group) : t.group === g.id));
          if (!items.length) return null;
          return (
            <section key={g.id}>
              <h4 style={{ color: g.color }}>{tr(`grp.${g.id}`)}</h4>
              <div className="cr-tpl">
                {items.map((t) => (
                  <button key={t.id} style={{ borderLeft: `4px solid ${g.color}` }} onClick={() => onPick(t.id)}>
                    <Thumb w={t.w} h={t.h} color={g.color} />
                    <span className="cr-tpl-text"><b>{tr(`tpl.${t.id}`)}</b><small>{t.w} x {t.h} {tr("unit.mm")}</small></span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="cr-pop-foot">
        <label>{tr("dlg.open")} <input type="file" accept=".json" onChange={(e) => { const f = e.target.files?.[0]; if (f) onOpenFile(f); }} /></label>
        <span style={{ opacity: 0.7 }}>{tr("dlg.hint")}</span>
      </div>
    </div>
  );
}
