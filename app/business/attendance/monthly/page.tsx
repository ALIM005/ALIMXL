"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, Stat, btnGhost, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { REC_KEY, SHIFT_KEY, STAFF_KEY, dayInfo, fmtHours, seedRecords, seedShifts, seedStaff } from "../data";
import type { Rec, Shift, Staff } from "../data";

export default function MonthlyPage() {
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [shifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [recs] = useStore<Rec[]>(REC_KEY, seedRecords);
  const [month, setMonth] = useState(today().slice(0, 7));
  const now = today();

  const rows = useMemo(() => {
    const [y, mo] = month.split("-").map((x) => parseInt(x, 10));
    const days = new Date(y, mo, 0).getDate();
    return staff
      .filter((s) => s.active)
      .map((s) => {
        const shift = shifts.find((x) => x.id === s.shift);
        const t = { present: 0, late: 0, half: 0, absent: 0, leave: 0, off: 0, worked: 0, ot: 0, lateMin: 0 };
        for (let d = 1; d <= days; d++) {
          const date = `${month}-${String(d).padStart(2, "0")}`;
          if (date > now || date < s.since) continue;
          const info = dayInfo(shift, recs.find((r) => r.staff === s.id && r.date === date), date, now);
          if (info.status === "Present") t.present++;
          else if (info.status === "Late") { t.present++; t.late++; }
          else if (info.status === "Half day") { t.present++; t.half++; }
          else if (info.status === "Absent") t.absent++;
          else if (info.status === "Leave") t.leave++;
          else if (info.status === "Off") t.off++;
          t.worked += info.worked;
          t.ot += info.overtime;
          t.lateMin += info.lateMin;
        }
        return { s, t };
      });
  }, [staff, shifts, recs, month, now]);

  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0);

  const exportCsv = () => {
    const out: (string | number)[][] = [["ID", "Name", "Department", "Days present", "Late days", "Late minutes", "Half days", "Absent", "Leave", "Weekly off", "Hours worked", "Overtime hours"]];
    for (const { s, t } of rows) out.push([s.id, s.name, s.dept, t.present, t.late, t.lateMin, t.half, t.absent, t.leave, t.off, Math.round((t.worked / 60) * 100) / 100, Math.round((t.ot / 60) * 100) / 100]);
    downloadCsv(`attendance-${month}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Monthly Summary"
        desc="Days present, late, absent and leave, with hours and overtime. Counts run up to today and start from each person's joining date."
        right={
          <div className="flex gap-2">
            <input type="month" className={`${inputCls} w-auto`} value={month} max={now.slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            <button className={btnGhost} onClick={exportCsv}>Export CSV</button>
          </div>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Staff" value={rows.length} />
        <Stat label="Late days" value={sum((r) => r.t.late)} />
        <Stat label="Absent days" value={sum((r) => r.t.absent)} />
        <Stat label="Overtime" value={fmtHours(sum((r) => r.t.ot))} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Staff</th><th className={`${th} text-right`}>Present</th><th className={`${th} text-right`}>Late</th><th className={`${th} text-right`}>Half day</th>
              <th className={`${th} text-right`}>Absent</th><th className={`${th} text-right`}>Leave</th><th className={`${th} text-right`}>Hours</th><th className={`${th} text-right`}>Overtime</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ s, t }) => (
              <tr key={s.id}>
                <td className={td}><div className="font-semibold">{s.name}</div><div className="text-xs text-[#4B6355]">{s.dept}</div></td>
                <td className={`${td} text-right`}>{t.present}</td>
                <td className={`${td} text-right`}>{t.late}{t.lateMin > 0 && <span className="text-xs text-[#4B6355]"> ({t.lateMin}m)</span>}</td>
                <td className={`${td} text-right`}>{t.half}</td>
                <td className={`${td} text-right font-semibold`}>{t.absent}</td>
                <td className={`${td} text-right`}>{t.leave}</td>
                <td className={`${td} text-right`}>{fmtHours(t.worked)}</td>
                <td className={`${td} text-right`}>{fmtHours(t.ot)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No active staff." />}
      </div>
    </main>
  );
}
