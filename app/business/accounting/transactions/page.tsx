"use client";

import { useCallback, useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import ReportBar from "../../reports/report-bar";
import { downloadCsv, inRange, rangeFor } from "../../reports/lib";
import type { RangeKey } from "../../reports/lib";
import { ACC_KEY, BANK, CASH, ENTRY_KEY, nextEntryId, round2, seedAccounts, seedEntries } from "../data";
import type { Account, Entry } from "../data";

export default function TransactionsPage() {
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [range, setRange] = useState<RangeKey>("month");
  const [kind, setKind] = useState<"Income" | "Expense" | null>(null);
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [via, setVia] = useState(CASH);
  const [memo, setMemo] = useState("");
  const m = (n: number) => money(settings.currency, n);
  const type = useCallback((code: string) => accounts.find((a) => a.code === code)?.type, [accounts]);
  const nameOf = (code: string) => accounts.find((a) => a.code === code)?.name ?? code;

  const data = useMemo(() => {
    const r = rangeFor(range);
    const rows: { date: string; id: string; account: string; memo: string; income: number; expense: number }[] = [];
    for (const e of entries) {
      if (!inRange(e.date, r)) continue;
      for (const l of e.lines) {
        const t = type(l.account);
        if (t === "Income") rows.push({ date: e.date, id: e.id, account: l.account, memo: e.memo, income: l.credit - l.debit, expense: 0 });
        if (t === "Expense") rows.push({ date: e.date, id: e.id, account: l.account, memo: e.memo, income: 0, expense: l.debit - l.credit });
      }
    }
    rows.sort((a, b) => (a.date < b.date ? 1 : -1));
    const income = round2(rows.reduce((s, x) => s + x.income, 0));
    const expense = round2(rows.reduce((s, x) => s + x.expense, 0));
    return { rows, income, expense };
  }, [entries, type, range]);

  const start = (k: "Income" | "Expense") => {
    setKind(k);
    setDate(today());
    setAmount("");
    setAccount(accounts.find((a) => a.active && a.type === k)?.code ?? "");
    setVia(CASH);
    setMemo("");
  };

  const save = () => {
    const amt = round2(parseFloat(amount) || 0);
    if (!kind || !(amt > 0) || !account || !memo.trim()) {
      window.alert("Enter amount, account and description.");
      return;
    }
    const id = nextEntryId(entries.map((e) => e.id));
    const lines =
      kind === "Income"
        ? [{ account: via, debit: amt, credit: 0, memo: "" }, { account, debit: 0, credit: amt, memo: "" }]
        : [{ account, debit: amt, credit: 0, memo: "" }, { account: via, debit: 0, credit: amt, memo: "" }];
    setEntries((p) => [...p, { id, date, memo: memo.trim(), lines }]);
    logActivity("Accounting", `${kind} recorded: ${id} (${m(amt)})`);
    setKind(null);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["Date", "Entry", "Account", "Description", "Income", "Expense"]];
    for (const r of data.rows) out.push([r.date, r.id, `${r.account} ${nameOf(r.account)}`, r.memo, r.income || "", r.expense || ""]);
    downloadCsv(`income-expense-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Income & Expense"
        desc="Record money in and out in one step. Each record posts a balanced journal entry behind the scenes."
        right={
          <div className="flex gap-2">
            <button className={btnPrimary} onClick={() => start("Income")}>+ Income</button>
            <button className={btnPrimary} onClick={() => start("Expense")}>+ Expense</button>
          </div>
        }
      />
      <ReportBar range={range} onRange={setRange} onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-3 gap-3">
          <Stat label="Income" value={m(data.income)} />
          <Stat label="Expense" value={m(data.expense)} />
          <Stat label="Net" value={m(round2(data.income - data.expense))} sub={data.income - data.expense < 0 ? "loss" : "profit"} />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Date</th><th className={th}>Account</th><th className={th}>Description</th><th className={`${th} text-right`}>Income</th><th className={`${th} text-right`}>Expense</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.rows.map((r, i) => (
                <tr key={`${r.id}-${i}`}>
                  <td className={td}>{r.date}<div className="text-xs font-bold text-[#00682A]">{r.id}</div></td>
                  <td className={td}>{r.account} {nameOf(r.account)}</td>
                  <td className={td}>{r.memo}</td>
                  <td className={`${td} text-right`}>{r.income !== 0 ? m(r.income) : ""}</td>
                  <td className={`${td} text-right`}>{r.expense !== 0 ? m(r.expense) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.rows.length === 0 && <Empty text="No income or expense in this period." />}
        </div>
      </div>

      {kind && (
        <Modal title={kind === "Income" ? "Record income" : "Record expense"} onClose={() => setKind(null)}>
          <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Amount"><input type="number" min="0" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label={kind === "Income" ? "Income account" : "Expense account"}>
            <select className={inputCls} value={account} onChange={(e) => setAccount(e.target.value)}>
              {accounts.filter((a) => a.active && a.type === kind).map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
            </select>
          </Field>
          <Field label={kind === "Income" ? "Received in" : "Paid from"}>
            <select className={inputCls} value={via} onChange={(e) => setVia(e.target.value)}>
              <option value={CASH}>Cash in Hand</option>
              <option value={BANK}>Bank & Mobile Wallet</option>
            </select>
          </Field>
          <Field label="Description"><input className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setKind(null)}>Cancel</button>
            <button className={btnPrimary} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
