"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, PageHead, Stat, btnGhost, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { REC_KEY, SHIFT_KEY, STAFF_KEY, dayInfo, fmtHours, nowHM, seedRecords, seedShifts, seedStaff } from "../data";
import type { DayStatus, Rec, Shift, Staff } from "../data";

const STATUS_KIND: Record<DayStatus, Kind> = {
  Present: "ok", Late: "warn", "Half day": "warn", Absent: "bad", Leave: "info", Off: "mute", "Not yet": "mute", Upcoming: "mute",
};

export default function RegisterPage() {
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [shifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [recs, setRecs] = useStore<Rec[]>(REC_KEY, seedRecords);
  const [date, setDate] = useState(today());
  const now = today();

  const rows = useMemo(
    () =>
      staff
        .filter((s) => s.active && s.since <= date)
        .map((s) => {
          const rec = recs.find((r) => r.staff === s.id && r.date === date);
          return { s, rec, info: dayInfo(shifts.find((x) => x.id === s.shift), rec, date, now) };
        }),
    [staff, shifts, recs, date, now],
  );

  const upsert = (id: string, change: Partial<Rec>) => {
    setRecs((prev) => {
      const found = prev.find((r) => r.staff === id && r.date === date);
      const next: Rec = { staff: id, date, in: "", out: "", leave: false, ...found, ...change };
      const empty = next.in === "" && next.out === "" && !next.leave;
      const rest = prev.filter((r) => !(r.staff === id && r.date === date));
      return empty ? rest : [...rest, next];
    });
  };

  const person = (id: string) => staff.find((x) => x.id === id)?.name ?? id;
  const clockIn = (id: string) => {
    upsert(id, { in: nowHM(), leave: false });
    logActivity("Attendance", `Clock in: ${person(id)} ${nowHM()}`);
  };
  const clockOut = (id: string) => {
    upsert(id, { out: nowHM() });
    logActivity("Attendance", `Clock out: ${person(id)} ${nowHM()}`);
  };
  const toggleLeave = (id: string, on: boolean) => {
    upsert(id, on ? { leave: true, in: "", out: "" } : { leave: false });
    logActivity("Attendance", `${on ? "Leave marked" : "Leave removed"}: ${person(id)} (${date})`);
  };

  const count = (st: DayStatus) => rows.filter((r) => r.info.status === st).length;
  const otMin = rows.reduce((s, r) => s + r.info.overtime, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Daily Register"
        desc="Clock people in and out, or correct times by hand. Late, half day and overtime follow each person's shift."
        right={<input type="date" className={`${inputCls} w-auto`} value={date} max={now} onChange={(e) => e.target.value && setDate(e.target.value)} />}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Present" value={count("Present") + count("Late") + count("Half day")} />
        <Stat label="Late" value={count("Late")} />
        <Stat label="Absent" value={count("Absent")} />
        <Stat label="On leave" value={count("Leave")} />
        <Stat label="Overtime" value={fmtHours(otMin)} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Staff</th><th className={th}>In</th><th className={th}>Out</th><th className={`${th} text-right`}>Worked</th>
              <th className={`${th} text-right`}>Overtime</th><th className={th}>Status</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ s, rec, info }) => (
              <tr key={s.id}>
                <td className={td}><div className="font-semibold">{s.name}</div><div className="text-xs text-[#4B6355]">{s.dept} - {shifts.find((x) => x.id === s.shift)?.name}</div></td>
                <td className={td}><input type="time" className={`${inputCls} w-28`} disabled={rec?.leave} value={rec?.in ?? ""} onChange={(e) => upsert(s.id, { in: e.target.value })} /></td>
                <td className={td}><input type="time" className={`${inputCls} w-28`} disabled={rec?.leave} value={rec?.out ?? ""} onChange={(e) => upsert(s.id, { out: e.target.value })} /></td>
                <td className={`${td} text-right`}>{info.worked > 0 ? fmtHours(info.worked) : "-"}</td>
                <td className={`${td} text-right`}>{info.overtime > 0 ? fmtHours(info.overtime) : "-"}</td>
                <td className={td}>
                  <Badge kind={STATUS_KIND[info.status]}>{info.status}</Badge>
                  {info.lateMin > 0 && <div className="mt-0.5 text-xs text-[#4B6355]">{info.lateMin} min late</div>}
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    {date === now && !rec?.leave && !rec?.in && <button className={btnGhost} onClick={() => clockIn(s.id)}>Clock in</button>}
                    {date === now && !rec?.leave && !!rec?.in && !rec?.out && <button className={btnGhost} onClick={() => clockOut(s.id)}>Clock out</button>}
                    {rec?.leave ? <button className={btnGhost} onClick={() => toggleLeave(s.id, false)}>Remove leave</button> : !rec?.in && <button className={btnGhost} onClick={() => toggleLeave(s.id, true)}>Leave</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No active staff for this date. Add people in Staff." />}
      </div>
    </main>
  );
}
