"use client";

import { useMemo, useState } from "react";
import { Badge, Empty, PageHead, Stat, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import ReportBar from "../../reports/report-bar";
import { downloadCsv } from "../../reports/lib";
import { ACC_KEY, ENTRY_KEY, balances, round2, seedAccounts, seedEntries } from "../data";
import type { Account, Entry } from "../data";

export default function TrialBalancePage() {
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [asOf, setAsOf] = useState(today());
  const m = (n: number) => money(settings.currency, n);

  const data = useMemo(() => {
    const bal = balances(entries, "0000-01-01", asOf);
    const rows = [...accounts]
      .sort((a, b) => (a.code < b.code ? -1 : 1))
      .map((a) => {
        const v = bal.get(a.code) ?? { debit: 0, credit: 0 };
        const net = round2(v.debit - v.credit);
        return { a, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0, active: v.debit > 0 || v.credit > 0 };
      })
      .filter((r) => r.active);
    const debit = round2(rows.reduce((s, r) => s + r.debit, 0));
    const credit = round2(rows.reduce((s, r) => s + r.credit, 0));
    return { rows, debit, credit };
  }, [accounts, entries, asOf]);

  const exportCsv = () => {
    const out: (string | number)[][] = [["Code", "Account", "Type", "Debit", "Credit"]];
    for (const r of data.rows) out.push([r.a.code, r.a.name, r.a.type, r.debit || "", r.credit || ""]);
    out.push(["", "Total", "", data.debit, data.credit]);
    downloadCsv(`trial-balance-${asOf}.csv`, out);
  };

  const ok = data.debit === data.credit;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Trial Balance"
        desc="Closing balance of every account with activity. Total debits must equal total credits."
        right={<input type="date" className={`${inputCls} no-print w-auto`} value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} />}
      />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-3 gap-3">
          <Stat label="Total debit" value={m(data.debit)} sub={`as of ${asOf}`} />
          <Stat label="Total credit" value={m(data.credit)} />
          <Stat label="Check" value={ok ? <Badge kind="ok">Balanced</Badge> : <Badge kind="bad">Off by {m(Math.abs(data.debit - data.credit))}</Badge>} />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Code</th><th className={th}>Account</th><th className={th}>Type</th><th className={`${th} text-right`}>Debit</th><th className={`${th} text-right`}>Credit</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.rows.map((r) => (
                <tr key={r.a.code}>
                  <td className={`${td} font-bold text-[#00682A]`}>{r.a.code}</td>
                  <td className={td}>{r.a.name}</td>
                  <td className={td}>{r.a.type}</td>
                  <td className={`${td} text-right`}>{r.debit > 0 ? m(r.debit) : ""}</td>
                  <td className={`${td} text-right`}>{r.credit > 0 ? m(r.credit) : ""}</td>
                </tr>
              ))}
              {data.rows.length > 0 && (
                <tr className="bg-[#F2FAF5] font-black">
                  <td className={td} colSpan={3}>Total</td>
                  <td className={`${td} text-right`}>{m(data.debit)}</td>
                  <td className={`${td} text-right`}>{m(data.credit)}</td>
                </tr>
              )}
            </tbody>
          </table>
          {data.rows.length === 0 && <Empty text="No entries up to this date." />}
        </div>
      </div>
    </main>
  );
}
