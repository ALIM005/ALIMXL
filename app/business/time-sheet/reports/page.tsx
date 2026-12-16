"use client";

import { useCallback, useMemo, useState } from "react";
import { Empty, PageHead, Stat, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import ReportBar from "../../reports/report-bar";
import { downloadCsv } from "../../reports/lib";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { PRJ_KEY, TASK_KEY, seedProjects, seedTasks } from "../../projects/data";
import type { Project, Task } from "../../projects/data";
import { TSCFG_KEY, TS_KEY, r2, seedConfig, seedSheets, totals } from "../data";
import type { Sheet, TsConfig } from "../data";

export default function TimeReportsPage() {
  const [sheets] = useStore<Sheet[]>(TS_KEY, seedSheets);
  const [cfg] = useStore<TsConfig>(TSCFG_KEY, seedConfig);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [month, setMonth] = useState(today().slice(0, 7));
  const nameOf = useCallback((id: string) => staff.find((s) => s.id === id)?.name ?? id, [staff]);

  const data = useMemo(() => {
    const ok = sheets.filter((s) => s.status === "Approved" && s.week.startsWith(month));
    const byStaff = new Map<string, { worked: number; ot: number; leave: number }>();
    const byProject = new Map<string, number>();
    for (const s of ok) {
      const t = totals(s.rows, cfg);
      const cur = byStaff.get(s.staff) ?? { worked: 0, ot: 0, leave: 0 };
      byStaff.set(s.staff, { worked: r2(cur.worked + t.worked), ot: r2(cur.ot + t.overtime), leave: r2(cur.leave + t.leave) });
      for (const r of s.rows) {
        const h = r.hours.reduce((a, b) => a + b, 0);
        const key = r.ref.startsWith("task:") ? projects.find((p) => p.id === tasks.find((x) => x.id === r.ref.slice(5))?.project)?.name ?? "Deleted project" : `Non-project: ${r.ref.slice(5)}`;
        byProject.set(key, r2((byProject.get(key) ?? 0) + h));
      }
    }
    const staffRows = Array.from(byStaff.entries()).map(([id, v]) => ({ name: nameOf(id), ...v })).sort((a, b) => b.worked - a.worked);
    const projRows = Array.from(byProject.entries()).map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours);
    return { ok: ok.length, staffRows, projRows, open: sheets.filter((s) => s.week.startsWith(month) && s.status !== "Approved").length };
  }, [sheets, cfg, tasks, projects, nameOf, month]);

  const totalHours = r2(data.staffRows.reduce((s, r) => s + r.worked + r.leave, 0));

  const exportCsv = () => {
    const out: (string | number)[][] = [["Person", "Worked hours", "Overtime hours", "Paid leave and holiday"]];
    for (const r of data.staffRows) out.push([r.name, r.worked, r.ot, r.leave]);
    out.push([], ["Project or code", "Hours"]);
    for (const r of data.projRows) out.push([r.name, r.hours]);
    downloadCsv(`timesheet-report-${month}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Time Reports" desc="Approved hours for the weeks that start in the chosen month." right={<input type="month" className={`${inputCls} w-auto`} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />} />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Approved timesheets" value={data.ok} />
          <Stat label="Total hours" value={num(totalHours)} />
          <Stat label="Overtime hours" value={num(r2(data.staffRows.reduce((s, r) => s + r.ot, 0)))} />
          <Stat label="Not approved yet" value={data.open} sub="draft, submitted or returned" />
        </div>
        <h2 className="mb-2 text-base font-black text-[#0B2E17]">By person</h2>
        <div className={`${tableWrap} mb-6`}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]"><tr><th className={th}>Person</th><th className={`${th} text-right`}>Worked</th><th className={`${th} text-right`}>Overtime</th><th className={`${th} text-right`}>Paid leave and holiday</th></tr></thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.staffRows.map((r) => <tr key={r.name}><td className={`${td} font-semibold`}>{r.name}</td><td className={`${td} text-right`}>{num(r.worked)}</td><td className={`${td} text-right`}>{num(r.ot)}</td><td className={`${td} text-right`}>{num(r.leave)}</td></tr>)}
            </tbody>
          </table>
          {data.staffRows.length === 0 && <Empty text="No approved timesheets for this month." />}
        </div>
        <h2 className="mb-2 text-base font-black text-[#0B2E17]">By project</h2>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]"><tr><th className={th}>Project or code</th><th className={`${th} text-right`}>Hours</th></tr></thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.projRows.map((r) => <tr key={r.name}><td className={`${td} font-semibold`}>{r.name}</td><td className={`${td} text-right`}>{num(r.hours)}</td></tr>)}
            </tbody>
          </table>
          {data.projRows.length === 0 && <Empty text="Nothing to show." />}
        </div>
      </div>
    </main>
  );
}
