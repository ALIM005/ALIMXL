"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, Stat, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import ReportBar from "../../reports/report-bar";
import { downloadCsv, inRange, rangeFor } from "../../reports/lib";
import type { RangeKey } from "../../reports/lib";
import { ACC_KEY, ENTRY_KEY, isDebitSide, round2, seedAccounts, seedEntries } from "../data";
import type { Account, Entry } from "../data";

export default function LedgerPage() {
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [code, setCode] = useState("1010");
  const [range, setRange] = useState<RangeKey>("all");
  const m = (n: number) => money(settings.currency, n);
  const acc = accounts.find((a) => a.code === code);

  const data = useMemo(() => {
    if (!acc) return { opening: 0, rows: [] as { date: string; id: string; memo: string; debit: number; credit: number; balance: number }[], closing: 0 };
    const r = rangeFor(range);
    const sign = isDebitSide(acc.type) ? 1 : -1;
    const sorted = [...entries].sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? -1 : 1));
    let opening = 0;
    let run = 0;
    const rows: { date: string; id: string; memo: string; debit: number; credit: number; balance: number }[] = [];
    for (const e of sorted) {
      for (const l of e.lines) {
        if (l.account !== acc.code) continue;
        const delta = sign * (l.debit - l.credit);
        if (e.date < r.from) {
          opening += delta;
          run += delta;
        } else if (inRange(e.date, r)) {
          run += delta;
          rows.push({ date: e.date, id: e.id, memo: l.memo ? `${e.memo} (${l.memo})` : e.memo, debit: l.debit, credit: l.credit, balance: round2(run) });
        }
      }
    }
    return { opening: round2(opening), rows, closing: round2(run) };
  }, [entries, acc, range]);

  const exportCsv = () => {
    const out: (string | number)[][] = [["Date", "Entry", "Description", "Debit", "Credit", "Balance"], ["", "", "Opening balance", "", "", data.opening]];
    for (const r of data.rows) out.push([r.date, r.id, r.memo, r.debit || "", r.credit || "", r.balance]);
    downloadCsv(`ledger-${code}-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="General Ledger" desc="Every movement in one account with a running balance." />
      <div className="no-print mb-3">
        <select className={`${inputCls} max-w-sm`} value={code} onChange={(e) => setCode(e.target.value)}>
          {[...accounts].sort((a, b) => (a.code < b.code ? -1 : 1)).map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
        </select>
      </div>
      <ReportBar range={range} onRange={setRange} onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-3 gap-3">
          <Stat label="Account" value={acc ? `${acc.code}` : "-"} sub={acc ? `${acc.name} (${acc.type})` : ""} />
          <Stat label="Opening" value={m(data.opening)} />
          <Stat label="Closing" value={m(data.closing)} />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Date</th><th className={th}>Entry</th><th className={th}>Description</th><th className={`${th} text-right`}>Debit</th><th className={`${th} text-right`}>Credit</th><th className={`${th} text-right`}>Balance</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.rows.map((r, i) => (
                <tr key={`${r.id}-${i}`}>
                  <td className={td}>{r.date}</td>
                  <td className={`${td} font-bold text-[#00682A]`}>{r.id}</td>
                  <td className={td}>{r.memo}</td>
                  <td className={`${td} text-right`}>{r.debit > 0 ? m(r.debit) : ""}</td>
                  <td className={`${td} text-right`}>{r.credit > 0 ? m(r.credit) : ""}</td>
                  <td className={`${td} text-right font-semibold`}>{m(r.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.rows.length === 0 && <Empty text="No movements in this period." />}
        </div>
      </div>
    </main>
  );
}
