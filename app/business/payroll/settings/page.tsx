"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnGhost, btnPrimary, inputCls, useStore } from "../../production/ui";
import { CFG_KEY, seedConfig } from "../data";
import type { PayConfig, Slab } from "../data";

export default function PayrollSettingsPage() {
  const [cfg, setCfg] = useStore<PayConfig>(CFG_KEY, seedConfig);
  const [f, setF] = useState({
    daysInMonth: String(cfg.daysInMonth), hoursPerMonth: String(cfg.hoursPerMonth), lateToDay: String(cfg.lateToDay),
    pfEmployee: String(cfg.pfEmployee), pfEmployer: String(cfg.pfEmployer),
  });
  const [slabs, setSlabs] = useState<{ upTo: string; rate: string }[]>(cfg.slabs.map((s) => ({ upTo: s.upTo === null ? "" : String(s.upTo), rate: String(s.rate) })));
  const [saved, setSaved] = useState(false);

  const save = () => {
    const n = (v: string) => parseFloat(v);
    const days = n(f.daysInMonth);
    const hours = n(f.hoursPerMonth);
    if (!(days > 0) || !(hours > 0) || !(n(f.lateToDay) >= 0) || !(n(f.pfEmployee) >= 0) || !(n(f.pfEmployer) >= 0)) {
      window.alert("Check the numbers. Days and hours must be above zero.");
      return;
    }
    const parsed: Slab[] = slabs.map((s) => ({ upTo: s.upTo.trim() === "" ? null : n(s.upTo), rate: n(s.rate) || 0 }));
    for (let i = 0; i < parsed.length; i++) {
      const cur = parsed[i].upTo;
      if (cur === null && i !== parsed.length - 1) {
      window.alert("Only the last band can be open-ended (empty limit).");
      return;
    }
      if (cur !== null && i > 0) {
        const prev = parsed[i - 1].upTo;
        if (prev === null || cur <= prev) {
      window.alert("Band limits must increase from top to bottom.");
      return;
    }
      }
    }
    if (parsed.length === 0) {
      window.alert("Add at least one tax band.");
      return;
    }
    setCfg({ daysInMonth: days, hoursPerMonth: hours, lateToDay: Math.floor(n(f.lateToDay)), pfEmployee: n(f.pfEmployee), pfEmployer: n(f.pfEmployer), slabs: parsed });
    logActivity("Payroll", "Payroll settings updated");
    setSaved(true);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead title="Payroll Settings" desc="Pay policy used for every new calculation. Approved runs keep the numbers they were calculated with." />
      <div className="mb-5 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Days in pay month (for daily rate)"><input type="number" className={inputCls} value={f.daysInMonth} onChange={(e) => setF({ ...f, daysInMonth: e.target.value })} /></Field>
          <Field label="Working hours per month (for overtime rate)"><input type="number" className={inputCls} value={f.hoursPerMonth} onChange={(e) => setF({ ...f, hoursPerMonth: e.target.value })} /></Field>
          <Field label="Late days that equal one day's pay (0 = off)"><input type="number" className={inputCls} value={f.lateToDay} onChange={(e) => setF({ ...f, lateToDay: e.target.value })} /></Field>
          <div />
          <Field label="Provident fund: employee % of basic"><input type="number" className={inputCls} value={f.pfEmployee} onChange={(e) => setF({ ...f, pfEmployee: e.target.value })} /></Field>
          <Field label="Provident fund: employer % of basic"><input type="number" className={inputCls} value={f.pfEmployer} onChange={(e) => setF({ ...f, pfEmployer: e.target.value })} /></Field>
        </div>
      </div>

      <div className="mb-5 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <h2 className="mb-1 text-base font-black text-[#0B2E17]">Income tax bands (yearly income)</h2>
        <p className="mb-3 text-sm text-[#4B6355]">These are example bands. Replace them with the rates published by your tax authority. Monthly tax is one twelfth of the yearly tax on the yearly-equivalent pay.</p>
        <div className="space-y-2">
          {slabs.map((s, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-2">
              <span className="col-span-3 text-sm text-[#4B6355]">Up to</span>
              <input type="number" min="0" placeholder="no limit" className={`${inputCls} col-span-4`} value={s.upTo} onChange={(e) => setSlabs((p) => p.map((x, j) => (j === i ? { ...x, upTo: e.target.value } : x)))} />
              <input type="number" min="0" className={`${inputCls} col-span-3`} value={s.rate} onChange={(e) => setSlabs((p) => p.map((x, j) => (j === i ? { ...x, rate: e.target.value } : x)))} />
              <button className={`${btnGhost} col-span-2`} onClick={() => setSlabs((p) => p.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#4B6355]">Right column is the tax rate in %. Leave the last limit empty for &quot;everything above&quot;.</p>
        <button className={`${btnGhost} mt-3`} onClick={() => setSlabs((p) => [...p, { upTo: "", rate: "0" }])}>+ Add band</button>
      </div>

      <div className="flex items-center gap-3">
        <button className={btnPrimary} onClick={save}>Save settings</button>
        {saved && <span className="text-sm font-semibold text-[#00682A]">Saved.</span>}
      </div>
    </main>
  );
}
