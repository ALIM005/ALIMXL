"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnPrimary, inputCls, td, th, tableWrap, useStore } from "../../production/ui";
import { CFG_KEY, CUSTOMER_TYPES, PROVIDERS, seedConfig } from "../data";
import type { MfsCfg } from "../data";

export default function MfsSettingsPage() {
  const [cfg, setCfg] = useStore<MfsCfg>(CFG_KEY, seedConfig);
  const [rates, setRates] = useState<Record<string, Record<string, string>>>(() => {
    const o: Record<string, Record<string, string>> = {};
    for (const p of PROVIDERS) {
      o[p] = {};
      for (const t of CUSTOMER_TYPES) o[p][t] = String(cfg.rates[p]?.[t] ?? 0);
    }
    return o;
  });
  const [large, setLarge] = useState(String(cfg.largeLimit));
  const [low, setLow] = useState(String(cfg.lowFloat));
  const [saved, setSaved] = useState(false);

  const save = () => {
    const next: Record<string, Record<string, number>> = {};
    for (const p of PROVIDERS) {
      next[p] = {};
      for (const t of CUSTOMER_TYPES) {
        const v = parseFloat(rates[p][t]);
        if (!(v >= 0 && v <= 100)) return window.alert("Every rate must be between 0 and 100 percent.");
        next[p][t] = v;
      }
    }
    const l = parseFloat(large);
    const lo = parseFloat(low);
    if (!(l >= 0) || !(lo >= 0)) return window.alert("Enter valid limits.");
    setCfg((c) => ({ ...c, rates: next, largeLimit: l, lowFloat: lo }));
    logActivity("MFS", "MFS settings updated");
    setSaved(true);
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="MFS Settings" desc="Your commission rates and the limits that trigger a warning." />
      <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">The starting rates are samples. Replace them with the rates in your own agreement with each provider. A rate is the percentage of the amount, saved on each transaction when you record it, so changing it later does not change past records.</p>
      <div className={`${tableWrap} mb-5`}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Commission %</th>{CUSTOMER_TYPES.map((t) => <th key={t} className={th}>{t}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {PROVIDERS.map((p) => <tr key={p}><td className={`${td} font-semibold`}>{p}</td>{CUSTOMER_TYPES.map((t) => <td key={t} className={td}><input type="number" min="0" max="100" step="0.01" className={`${inputCls} w-24`} value={rates[p][t]} onChange={(e) => setRates((r) => ({ ...r, [p]: { ...r[p], [t]: e.target.value } }))} /></td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 rounded-2xl border border-[#CFE5D5] bg-white p-4 sm:grid-cols-2">
        <Field label="Large transaction limit (name and phone required)"><input type="number" min="0" className={inputCls} value={large} onChange={(e) => setLarge(e.target.value)} /></Field>
        <Field label="Low e-float warning below"><input type="number" min="0" className={inputCls} value={low} onChange={(e) => setLow(e.target.value)} /></Field>
      </div>
      <div className="mt-4 flex items-center gap-3"><button className={btnPrimary} onClick={save}>Save settings</button>{saved && <span className="text-sm font-semibold text-[#00682A]">Saved.</span>}</div>
    </main>
  );
}
