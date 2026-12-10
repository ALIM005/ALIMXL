"use client";

import { useMemo, useState } from "react";
import { Chip, Empty, PageHead, btnGhost, inputCls, td, th, tableWrap } from "../../production/ui";
import { ACTIVITY_KEY } from "../activity";
import type { ActivityEntry } from "../activity";

const load = (): ActivityEntry[] => {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    return raw ? (JSON.parse(raw) as ActivityEntry[]) : [];
  } catch {
    return [];
  }
};

const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function ActivityLogsPage() {
  const [items, setItems] = useState<ActivityEntry[]>(load);
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("All");

  const modules = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.module)))], [items]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter((i) => (mod === "All" || i.module === mod) && (!t || `${i.module} ${i.action}`.toLowerCase().includes(t)));
  }, [items, q, mod]);

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = [["Time", "Module", "Action"], ...shown.map((i) => [i.time, i.module, i.action])];
    const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "alimxl-activity-log.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const clear = () => {
    if (!window.confirm("সব লগ মুছে ফেলবেন?")) return;
    try {
      localStorage.removeItem(ACTIVITY_KEY);
    } catch {
      /* ignore */
    }
    setItems([]);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead
        title="Activity Logs"
        desc="Production মডিউলে এই ব্রাউজার থেকে যা যা বদলানো হয়েছে, সময়সহ। ব্যবহারকারীর নাম এখনো রাখা হয় না।"
        right={
          <div className="flex gap-2">
            <button className={btnGhost} onClick={() => setItems(load())}>রিফ্রেশ</button>
            <button className={btnGhost} onClick={exportCsv} disabled={shown.length === 0}>CSV ডাউনলোড</button>
            <button className={btnGhost} onClick={clear} disabled={items.length === 0}>সব মুছুন</button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="খুঁজুন..." value={q} onChange={(e) => setQ(e.target.value)} />
        {modules.map((m) => (
          <Chip key={m} active={mod === m} onClick={() => setMod(m)}>{m}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>সময়</th><th className={th}>মডিউল</th><th className={th}>কাজ</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {shown.map((i) => (
              <tr key={i.id}>
                <td className={`${td} whitespace-nowrap`}>{fmt(i.time)}</td>
                <td className={`${td} font-semibold`}>{i.module}</td>
                <td className={td}>{i.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <Empty text="এখনো কোনো কাজ লেখা হয়নি। Production-এর কোনো পেজে পরিবর্তন করলে এখানে আসবে।" />}
      </div>
    </main>
  );
}
