"use client";

import { useMemo, useState } from "react";
import { ACTIVITY_KEY } from "../../support/activity";
import type { ActivityEntry } from "../../support/activity";
import { Chip, Empty, PageHead, Stat, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import ReportBar from "../../reports/report-bar";
import { downloadCsv, inRange, rangeFor } from "../../reports/lib";
import type { RangeKey } from "../../reports/lib";

const local = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` };
};

export default function AuditPage() {
  const [log] = useStore<ActivityEntry[]>(ACTIVITY_KEY, () => []);
  const [range, setRange] = useState<RangeKey>("month");
  const [mod, setMod] = useState("All");
  const [q, setQ] = useState("");

  const modules = useMemo(() => ["All", ...Array.from(new Set(log.map((e) => e.module))).sort()], [log]);

  const rows = useMemo(() => {
    const r = rangeFor(range);
    const t = q.trim().toLowerCase();
    return log
      .map((e) => ({ e, at: local(e.time) }))
      .filter(({ e, at }) => inRange(at.date, r) && (mod === "All" || e.module === mod) && (!t || `${e.action} ${e.module}`.toLowerCase().includes(t)));
  }, [log, range, mod, q]);

  const exportCsv = () => {
    const out: (string | number)[][] = [["Date", "Time", "Module", "Action"]];
    for (const { e, at } of rows) out.push([at.date, at.time, e.module, e.action]);
    downloadCsv(`audit-trail-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Audit Trail" desc="Every create, edit, post and delete the modules record, newest first. Same source as Support > Activity Logs." />
      <ReportBar range={range} onRange={setRange} onCsv={exportCsv} />
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search action..." value={q} onChange={(e) => setQ(e.target.value)} />
        {modules.map((m) => <Chip key={m} active={mod === m} onClick={() => setMod(m)}>{m}</Chip>)}
      </div>
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat label="Events" value={rows.length} />
          <Stat label="Modules involved" value={new Set(rows.map((r) => r.e.module)).size} />
          <Stat label="Total stored" value={log.length} sub="latest 500 are kept" />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]"><tr><th className={th}>When</th><th className={th}>Module</th><th className={th}>Action</th></tr></thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {rows.map(({ e, at }) => (
                <tr key={e.id}>
                  <td className={`${td} whitespace-nowrap`}>{at.date} {at.time}</td>
                  <td className={`${td} font-semibold`}>{e.module}</td>
                  <td className={td}>{e.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty text="No events match." />}
        </div>
      </div>
    </main>
  );
}
