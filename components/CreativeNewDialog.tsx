"use client";
// New Document popover (centered). Opens/closes from the "+ New" button (click again to close), File > New, Ctrl+N. Esc also closes.
import { PRINT_TEMPLATES } from "../lib/creative/creative-templates.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const GROUPS = [
  { id: "card", title: "কার্ড / Cards", color: "#2563eb" },
  { id: "form", title: "ফর্ম ও কাগজপত্র / Forms", color: "#16a34a" },
  { id: "flyer", title: "লিফলেট / Flyers", color: "#f59e0b" },
  { id: "poster", title: "পোস্টার / Posters", color: "#ec4899" },
  { id: "banner", title: "ব্যানার / Banners", color: "#06b6d4" },
];

function Thumb({ w, h, color }: { w: number; h: number; color: string }) {
  const k = Math.min(46 / w, 34 / h);
  return <span className="cr-thumb"><i style={{ width: Math.max(6, w * k), height: Math.max(6, h * k), borderColor: color, background: color + "33" }} /></span>;
}

export default function CreativeNewDialog({ onPick, onOpenFile, onClose }: { onPick: (id: string) => void; onOpenFile: (f: File) => void; onClose: () => void }) {
  const all = PRINT_TEMPLATES as unknown as any[];
  const known = new Set(GROUPS.map((g) => g.id));
  const groups = [...GROUPS, { id: "other", title: "অন্যান্য / Other", color: "#6b7280" }];
  return (
    <div className="cr-popover" role="dialog" aria-label="New Document">
      <div className="cr-pop-head"><h3>New Document</h3><span>নতুন ডিজাইন শুরু করুন</span><button className="cr-pop-close" onClick={onClose} aria-label="Close" title="Close (Esc)">✕</button></div>
      <div className="cr-pop-body">
        {groups.map((g) => {
          const items = all.filter((t) => (g.id === "other" ? !known.has(t.group) : t.group === g.id));
          if (!items.length) return null;
          return (
            <section key={g.id}>
              <h4 style={{ color: g.color }}>{g.title}</h4>
              <div className="cr-tpl">
                {items.map((t) => (
                  <button key={t.id} style={{ borderLeft: `4px solid ${g.color}` }} onClick={() => onPick(t.id)}>
                    <Thumb w={t.w} h={t.h} color={g.color} />
                    <span className="cr-tpl-text"><b>{t.label}</b><small>{t.w} x {t.h} mm</small></span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="cr-pop-foot">
        <label>ফাইল খুলুন (.alimxl-creative.json): <input type="file" accept=".json" onChange={(e) => { const f = e.target.files?.[0]; if (f) onOpenFile(f); }} /></label>
        <span style={{ opacity: 0.7 }}>আবার + New চাপলে বা Esc চাপলে বন্ধ হবে</span>
      </div>
    </div>
  );
}
