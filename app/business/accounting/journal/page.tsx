"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ACC_KEY, ENTRY_KEY, lineTotals, nextEntryId, reversalOf, round2, seedAccounts, seedEntries } from "../data";
import type { Account, Entry } from "../data";

interface Draft {
  account: string;
  debit: string;
  credit: string;
  memo: string;
}

const emptyLine = (): Draft => ({ account: "", debit: "", credit: "", memo: "" });

export default function JournalPage() {
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState("");
  const [lines, setLines] = useState<Draft[]>([emptyLine(), emptyLine()]);
  const [viewId, setViewId] = useState<string | null>(null);
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (code: string) => accounts.find((a) => a.code === code)?.name ?? code;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...entries]
      .filter((e) => !t || `${e.id} ${e.memo}`.toLowerCase().includes(t))
      .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
  }, [entries, q]);

  const parsed = lines.map((l) => ({ account: l.account, debit: round2(parseFloat(l.debit) || 0), credit: round2(parseFloat(l.credit) || 0), memo: l.memo.trim() }));
  const tot = lineTotals(parsed);
  const setLine = (i: number, k: keyof Draft, v: string) => setLines((p) => p.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const startNew = () => {
    setDate(today());
    setMemo("");
    setLines([emptyLine(), emptyLine()]);
    setCreating(true);
  };

  const post = () => {
    const used = parsed.filter((l) => l.account || l.debit || l.credit);
    if (!memo.trim()) {
      window.alert("Enter a description.");
      return;
    }
    if (used.length < 2) {
      window.alert("An entry needs at least two lines.");
      return;
    }
    if (used.some((l) => !l.account || (l.debit > 0) === (l.credit > 0))) {
      window.alert("Each line needs an account and either a debit or a credit amount.");
      return;
    }
    const t = lineTotals(used);
    if (t.diff !== 0) {
      window.alert(`Debits and credits must be equal. Difference: ${t.diff}`);
      return;
    }
    if (!(t.debit > 0)) {
      window.alert("Amount must be greater than zero.");
      return;
    }
    const id = nextEntryId(entries.map((e) => e.id));
    setEntries((p) => [...p, { id, date, memo: memo.trim(), lines: used }]);
    logActivity("Accounting", `Journal posted: ${id} (${m(t.debit)})`);
    setCreating(false);
  };

  const view = entries.find((e) => e.id === viewId) ?? null;

  const reverse = (e: Entry) => {
    if (!window.confirm(`Post a reversing entry for ${e.id}?`)) return;
    const id = nextEntryId(entries.map((x) => x.id));
    const rev = reversalOf(e, id, today());
    setEntries((p) => [...p.map((x) => (x.id === e.id ? { ...x, reversedBy: id } : x)), rev]);
    logActivity("Accounting", `Journal reversed: ${e.id} by ${id}`);
    setViewId(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Journal"
        desc="Posted entries cannot be edited or deleted. To fix a mistake, reverse the entry and post a correct one."
        right={<button className={btnPrimary} onClick={startNew}>+ New entry</button>}
      />
      <input className={`${inputCls} mb-4 max-w-xs`} placeholder="Search number or description..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Entry</th><th className={th}>Description</th><th className={`${th} text-right`}>Amount</th><th className={th}>Note</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((e) => (
              <tr key={e.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{e.id}</div><div className="text-xs text-[#4B6355]">{e.date}</div></td>
                <td className={td}>{e.memo}</td>
                <td className={`${td} text-right font-semibold`}>{m(lineTotals(e.lines).debit)}</td>
                <td className={td}>
                  {e.reversedBy && <Badge kind="mute">Reversed by {e.reversedBy}</Badge>}
                  {e.reversalOf && <Badge kind="warn">Reversal</Badge>}
                  {e.source && !e.reversedBy && !e.reversalOf && <Badge kind="info">From Sales</Badge>}
                </td>
                <td className={td}><button className={btnGhost} onClick={() => setViewId(e.id)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No journal entries." />}
      </div>

      {creating && (
        <Modal title="New journal entry" wide onClose={() => setCreating(false)}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <div className="sm:col-span-2"><Field label="Description"><input className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} /></Field></div>
          </div>
          <div className="mb-3 space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <select className={`${inputCls} col-span-5`} value={l.account} onChange={(e) => setLine(i, "account", e.target.value)}>
                  <option value="">Account...</option>
                  {accounts.filter((a) => a.active).sort((a, b) => (a.code < b.code ? -1 : 1)).map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}
                </select>
                <input type="number" min="0" placeholder="Debit" className={`${inputCls} col-span-2`} value={l.debit} onChange={(e) => setLine(i, "debit", e.target.value)} />
                <input type="number" min="0" placeholder="Credit" className={`${inputCls} col-span-2`} value={l.credit} onChange={(e) => setLine(i, "credit", e.target.value)} />
                <input placeholder="Line note" className={`${inputCls} col-span-2`} value={l.memo} onChange={(e) => setLine(i, "memo", e.target.value)} />
                <button className={`${btnGhost} col-span-1`} onClick={() => setLines((p) => (p.length > 2 ? p.filter((_, j) => j !== i) : p))}>x</button>
              </div>
            ))}
            <button className={btnGhost} onClick={() => setLines((p) => [...p, emptyLine()])}>+ Add line</button>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F2FAF5] px-4 py-2 text-sm text-[#0B2E17]">
            <span>Debit {m(tot.debit)} | Credit {m(tot.credit)}</span>
            {tot.diff === 0 && tot.debit > 0 ? <Badge kind="ok">Balanced</Badge> : <Badge kind="bad">Difference {m(Math.abs(tot.diff))}</Badge>}
          </div>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setCreating(false)}>Cancel</button>
            <button className={btnPrimary} onClick={post}>Post entry</button>
          </div>
        </Modal>
      )}

      {view && (
        <Modal title={view.id} wide onClose={() => setViewId(null)}>
          <p className="mb-3 text-sm text-[#0B2E17]">{view.date} - {view.memo}</p>
          <table className="mb-4 w-full text-sm text-[#0B2E17]">
            <thead><tr className="text-left text-xs uppercase text-[#4B6355]"><th className="py-1">Account</th><th className="py-1 text-right">Debit</th><th className="py-1 text-right">Credit</th></tr></thead>
            <tbody>
              {view.lines.map((l, i) => (
                <tr key={i} className="border-t border-[#E3F4E8]">
                  <td className="py-1.5">{l.account} - {nameOf(l.account)}{l.memo && <span className="text-[#4B6355]"> ({l.memo})</span>}</td>
                  <td className="py-1.5 text-right">{l.debit > 0 ? m(l.debit) : ""}</td>
                  <td className="py-1.5 text-right">{l.credit > 0 ? m(l.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!view.reversedBy && !view.reversalOf && <button className={btnGhost} onClick={() => reverse(view)}>Reverse entry</button>}
          {view.reversedBy && <p className="text-sm text-[#4B6355]">Reversed by {view.reversedBy}.</p>}
          {view.reversalOf && <p className="text-sm text-[#4B6355]">This reverses {view.reversalOf}.</p>}
        </Modal>
      )}
    </main>
  );
}
