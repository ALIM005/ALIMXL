"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Empty, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import ReportBar from "../../reports/report-bar";
import { downloadCsv } from "../../reports/lib";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ACC_KEY, ENTRY_KEY, round2, seedAccounts, seedEntries } from "../../accounting/data";
import type { Account, Entry } from "../../accounting/data";
import { AST_KEY, accAt, addMonths, depIn, ensureAccounts, nbvAt, seedAssets, syncFromAssets } from "../data";
import type { Asset } from "../data";

export default function DepreciationPage() {
  const [assets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [accounts, setAccounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(
    () => assets.filter((a) => !a.disposal).map((a) => ({ a, dep: depIn(a, month), acc: accAt(a, month), nbv: nbvAt(a, month), posted: entries.some((e) => e.source === `dep:${a.id}:${month}`) })).filter((r) => r.a.purchase.slice(0, 7) <= month),
    [assets, entries, month],
  );

  const total = (k: "dep" | "acc" | "nbv") => round2(rows.reduce((s, r) => s + r[k], 0));

  const forecast = useMemo(() => {
    const out: { month: string; dep: number }[] = [];
    for (let i = 1; i <= 12; i++) {
      const mo = addMonths(now.slice(0, 7), i);
      out.push({ month: mo, dep: round2(assets.filter((a) => !a.disposal).reduce((s, a) => s + depIn(a, mo), 0)) });
    }
    return out;
  }, [assets, now]);
  const maxDep = Math.max(1, ...forecast.map((f) => f.dep));

  const post = () => {
    const created = syncFromAssets(entries, assets, month);
    if (created.length === 0) {
      window.alert("Nothing new to post up to this month.");
      return;
    }
    if (!window.confirm(`Post ${created.length} entries to Accounting (acquisitions, depreciation through ${month}, disposals)?`)) return;
    setAccounts(ensureAccounts(accounts));
    setEntries((p) => [...p, ...created]);
    logActivity("Assets", `Posted ${created.length} entries to accounting through ${month}`);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["Asset", "Name", "Method", "Depreciation this month", "Accumulated", "Net book value", "Posted"]];
    for (const r of rows) out.push([r.a.id, r.a.name, r.a.method, r.dep, r.acc, r.nbv, r.posted ? "yes" : "no"]);
    downloadCsv(`depreciation-${month}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Depreciation" desc="Monthly charge for each asset, a 12-month forecast, and posting to the books." right={<div className="flex gap-2"><input type="month" className={`${inputCls} w-auto`} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /><button className={btnPrimary} onClick={post}>Post to accounting</button></div>} />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat label={`Charge for ${month}`} value={m(total("dep"))} />
          <Stat label="Accumulated" value={m(total("acc"))} />
          <Stat label="Net book value" value={m(total("nbv"))} />
        </div>
        <div className={`${tableWrap} mb-6`}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]"><tr><th className={th}>Asset</th><th className={th}>Method</th><th className={`${th} text-right`}>This month</th><th className={`${th} text-right`}>Accumulated</th><th className={`${th} text-right`}>Net book value</th><th className={th}>In books</th></tr></thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {rows.map(({ a, dep, acc, nbv, posted }) => (
                <tr key={a.id}>
                  <td className={td}><div className="font-semibold">{a.name}</div><div className="text-xs font-bold text-[#00682A]">{a.id}</div></td>
                  <td className={td}>{a.method === "SL" ? "Straight-line" : "Double-declining"}</td>
                  <td className={`${td} text-right`}>{m(dep)}</td>
                  <td className={`${td} text-right`}>{m(acc)}</td>
                  <td className={`${td} text-right font-semibold`}>{m(nbv)}</td>
                  <td className={td}>{dep <= 0 ? "-" : posted ? "Posted" : "Not yet"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty text="No assets depreciating in this month." />}
        </div>
        <h2 className="mb-2 text-base font-black text-[#0B2E17]">Next 12 months</h2>
        <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
          <div className="flex h-40 items-end gap-2">
            {forecast.map((f) => (
              <div key={f.month} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-[#4B6355]">{Math.round(f.dep / 1000)}k</span>
                <div className="w-full rounded-t bg-[#00B14F]" style={{ height: `${Math.max(2, (f.dep / maxDep) * 110)}px` }} />
                <span className="text-[10px] text-[#4B6355]">{f.month.slice(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-[#4B6355]">Posting is safe to repeat: months already in the books are skipped. It also records acquisitions and disposals that are not yet in the books, and adds the Accumulated Depreciation and Depreciation Expense accounts if missing.</p>
      </div>
      <div className="no-print mt-3"><button className={btnGhost} onClick={() => setMonth(now.slice(0, 7))}>Back to this month</button></div>
    </main>
  );
}
