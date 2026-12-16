"use client";

import { useCallback, useMemo, useState } from "react";
import { Badge, Chip, PageHead, inputCls, td, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import ReportBar from "../../reports/report-bar";
import { downloadCsv, rangeFor } from "../../reports/lib";
import type { RangeKey } from "../../reports/lib";
import { ACC_KEY, ENTRY_KEY, balances, round2, seedAccounts, seedEntries, sideBalance } from "../data";
import type { AccType, Account, Entry } from "../data";

interface Row {
  label: string;
  value: number;
  strong?: boolean;
}

export default function StatementsPage() {
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [tab, setTab] = useState<"pl" | "bs">("pl");
  const [range, setRange] = useState<RangeKey>("month");
  const [asOf, setAsOf] = useState(today());
  const m = (n: number) => money(settings.currency, n);

  const build = useCallback((from: string, to: string) => {
    const bal = balances(entries, from, to);
    const group = (type: AccType) =>
      accounts
        .filter((a) => a.type === type)
        .sort((a, b) => (a.code < b.code ? -1 : 1))
        .map((a) => {
          const v = bal.get(a.code) ?? { debit: 0, credit: 0 };
          return { a, value: sideBalance(a.type, v.debit, v.credit) };
        })
        .filter((r) => r.value !== 0);
    return group;
  }, [accounts, entries]);

  const pl = useMemo(() => {
    const r = rangeFor(range);
    const g = build(r.from, r.to);
    const income = g("Income");
    const expenses = g("Expense");
    const cogs = expenses.filter((x) => x.a.code === "5010");
    const opex = expenses.filter((x) => x.a.code !== "5010");
    const sum = (l: { value: number }[]) => round2(l.reduce((s, x) => s + x.value, 0));
    const revenue = sum(income);
    const gross = round2(revenue - sum(cogs));
    const net = round2(gross - sum(opex));
    const rows: Row[] = [
      ...income.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Total income", value: revenue, strong: true },
      ...cogs.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Gross profit", value: gross, strong: true },
      ...opex.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Total operating expenses", value: sum(opex), strong: true },
      { label: net >= 0 ? "Net profit" : "Net loss", value: net, strong: true },
    ];
    return rows;
  }, [build, range]);

  const bs = useMemo(() => {
    const g = build("0000-01-01", asOf);
    const assets = g("Asset");
    const liabilities = g("Liability");
    const equity = g("Equity");
    const earnings = round2(g("Income").reduce((s, x) => s + x.value, 0) - g("Expense").reduce((s, x) => s + x.value, 0));
    const sum = (l: { value: number }[]) => round2(l.reduce((s, x) => s + x.value, 0));
    const tA = sum(assets);
    const tL = sum(liabilities);
    const tE = round2(sum(equity) + earnings);
    const rows: Row[] = [
      ...assets.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Total assets", value: tA, strong: true },
      ...liabilities.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Total liabilities", value: tL, strong: true },
      ...equity.map((x) => ({ label: `${x.a.code} ${x.a.name}`, value: x.value })),
      { label: "Earnings to date (income less expense)", value: earnings },
      { label: "Total equity", value: tE, strong: true },
      { label: "Liabilities + equity", value: round2(tL + tE), strong: true },
    ];
    return { rows, balanced: tA === round2(tL + tE) };
  }, [build, asOf]);

  const rows = tab === "pl" ? pl : bs.rows;

  const exportCsv = () => {
    const out: (string | number)[][] = [["Line", "Amount"]];
    for (const r of rows) out.push([r.label, r.value]);
    downloadCsv(`${tab === "pl" ? "profit-and-loss" : "balance-sheet"}-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead
        title="Financial Statements"
        desc={tab === "pl" ? "Profit and loss for the chosen period, built from posted entries." : "Balance sheet as of a date. Assets equal liabilities plus equity."}
      />
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        <Chip active={tab === "pl"} onClick={() => setTab("pl")}>Profit & Loss</Chip>
        <Chip active={tab === "bs"} onClick={() => setTab("bs")}>Balance Sheet</Chip>
        {tab === "bs" && <input type="date" className={`${inputCls} w-auto`} value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} />}
        {tab === "bs" && (bs.balanced ? <Badge kind="ok">Balanced</Badge> : <Badge kind="bad">Not balanced</Badge>)}
      </div>
      <ReportBar range={tab === "pl" ? range : undefined} onRange={tab === "pl" ? setRange : undefined} onCsv={exportCsv} />
      <div id="report-print" className={tableWrap}>
        <table className="w-full">
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((r, i) => (
              <tr key={`${r.label}-${i}`} className={r.strong ? "bg-[#F2FAF5] font-black" : ""}>
                <td className={td}>{r.label}</td>
                <td className={`${td} text-right`}>{m(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.every((r) => r.value === 0) && <div className="p-6 text-center text-sm text-[#4B6355]">Not much to show yet. Post entries first.</div>}
      </div>
    </main>
  );
}
