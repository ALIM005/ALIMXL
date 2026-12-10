"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnPrimary, inputCls, useStore } from "../../production/ui";
import { WEEKDAYS } from "../../attendance/data";
import { TSCFG_KEY, seedConfig } from "../data";
import type { TsConfig } from "../data";

export default function TimeSheetSettingsPage() {
  const [cfg, setCfg] = useStore<TsConfig>(TSCFG_KEY, seedConfig);
  const [f, setF] = useState({ weekStart: String(cfg.weekStart), regularWeek: String(cfg.regularWeek), maxDaily: String(cfg.maxDaily) });
  const [saved, setSaved] = useState(false);

  const save = () => {
    const regularWeek = parseFloat(f.regularWeek);
    const maxDaily = parseFloat(f.maxDaily);
    if (!(regularWeek > 0) || !(maxDaily > 0) || maxDaily > 24) {
      window.alert("Regular hours must be above zero and the daily limit between 1 and 24.");
      return;
    }
    setCfg({ weekStart: parseInt(f.weekStart, 10), regularWeek, maxDaily });
    logActivity("Time Sheet", "Timesheet settings updated");
    setSaved(true);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-5">
      <PageHead title="Timesheet Settings" desc="Week and overtime rules. Existing timesheets keep the week they were created for." />
      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Week starts on"><select className={inputCls} value={f.weekStart} onChange={(e) => setF({ ...f, weekStart: e.target.value })}>{WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
        <Field label="Regular hours per week (overtime starts after this)"><input type="number" min="1" className={inputCls} value={f.regularWeek} onChange={(e) => setF({ ...f, regularWeek: e.target.value })} /></Field>
        <Field label="Maximum hours in one day"><input type="number" min="1" max="24" className={inputCls} value={f.maxDaily} onChange={(e) => setF({ ...f, maxDaily: e.target.value })} /></Field>
        <div className="flex items-center gap-3"><button className={btnPrimary} onClick={save}>Save settings</button>{saved && <span className="text-sm font-semibold text-[#00682A]">Saved.</span>}</div>
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Set the regular week to your local labour rule (for example 40, 44 or 48 hours). Overtime here is a report figure; Payroll still takes overtime from the Attendance clock.</p>
    </main>
  );
}
