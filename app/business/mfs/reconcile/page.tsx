"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import { ENTRY_KEY, nextEntryId, reversalOf, seedEntries } from "../../accounting/data";
import type { Entry, JLine } from "../../accounting/data";
import { CFG_KEY, CLOSE_KEY, TX_KEY, WAL_KEY, effects, lastClose, position, round2, seedConfig, seedTxs, seedWallets, todayStr } from "../data";
import type { CloseRec, MfsCfg, Tx, Wallet } from "../data";

const CASH = "1010";
const WALLET = "1020";
const INCOME = "4020";
const LOSS = "5900";

export default function ReconcilePage() {
  const [txs] = useStore<Tx[]>(TX_KEY, seedTxs);
  const [wallets] = useStore<Wallet[]>(WAL_KEY, seedWallets);
  const [closes, setCloses] = useStore<CloseRec[]>(CLOSE_KEY, () => []);
  const [cfg] = useStore<MfsCfg>(CFG_KEY, seedConfig);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const today = todayStr();
  const [date, setDate] = useState(today);
  const [cashActual, setCashActual] = useState("");
  const [floatActual, setFloatActual] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const active = wallets.filter((w) => w.active);
  const prev = lastClose(closes);
  const pos = position(txs, wallets, closes, cfg, date);
  const valid = date <= today && (!prev || date > prev.date);

  const cashVar = cashActual === "" ? 0 : round2(parseFloat(cashActual) - pos.cash);
  const floatVar = (p: string) => (floatActual[p] === undefined || floatActual[p] === "" ? 0 : round2(parseFloat(floatActual[p]) - (pos.floats[p] ?? 0)));
  const totalVar = round2(cashVar + active.reduce((s, w) => s + floatVar(w.provider), 0));
  const ready = valid && cashActual !== "" && active.every((w) => floatActual[w.provider] !== undefined && floatActual[w.provider] !== "");

  const closeDay = () => {
    if (!ready) return;
    const cashA = parseFloat(cashActual);
    if (!(cashA >= 0) || active.some((w) => !(parseFloat(floatActual[w.provider]) >= 0))) return window.alert("Enter valid counted amounts.");
    if (!window.confirm(`Close ${date}? Transactions up to this date will be locked and a summary entry will be posted to Accounting.`)) return;
    const period = txs.filter((t) => !t.voided && t.date <= date && (!prev || t.date > prev.date));
    let cash = 0;
    let bankAndFloat = 0;
    let income = 0;
    for (const t of period) {
      const e = effects(t);
      cash += e.cash;
      bankAndFloat += e.float + e.bank;
      income += e.income;
    }
    const fv = active.reduce((s, w) => s + floatVar(w.provider), 0);
    const acc: Record<string, number> = { [CASH]: cash + cashVar, [WALLET]: bankAndFloat + fv, [INCOME]: -income };
    if (totalVar < 0) acc[LOSS] = -totalVar;
    if (totalVar > 0) acc[INCOME] = (acc[INCOME] ?? 0) - totalVar;
    const lines: JLine[] = [];
    for (const [account, v] of Object.entries(acc)) {
      const x = round2(v);
      if (x > 0) lines.push({ account, debit: x, credit: 0, memo: `MFS ${date}` });
      else if (x < 0) lines.push({ account, debit: 0, credit: -x, memo: `MFS ${date}` });
    }
    const dr = round2(lines.reduce((s, l) => s + l.debit, 0));
    const cr = round2(lines.reduce((s, l) => s + l.credit, 0));
    if (dr !== cr) return window.alert("The day summary does not balance. Nothing was posted.");
    let entryId = "";
    if (lines.length > 0) {
      entryId = nextEntryId(entries.map((e) => e.id));
      setEntries((p) => [...p, { id: entryId, date, memo: `MFS day close ${date}`, lines, source: `mfs:close:${date}` }]);
    }
    const floats: CloseRec["floats"] = {};
    for (const w of active) floats[w.provider] = { expected: pos.floats[w.provider] ?? 0, actual: parseFloat(floatActual[w.provider]) };
    setCloses((p) => [...p, { date, cashExpected: pos.cash, cashActual: cashA, floats, entry: entryId, note: note.trim() }]);
    logActivity("MFS", `Day closed ${date}, difference ${num(totalVar)}`);
    setCashActual("");
    setFloatActual({});
    setNote("");
    setDate(today);
  };

  const undo = () => {
    if (!prev) return;
    if (!window.confirm(`Undo the close of ${prev.date}? Its accounting entry will be reversed.`)) return;
    if (prev.entry) {
      const orig = entries.find((e) => e.id === prev.entry);
      if (orig && !orig.reversedBy) {
        const id = nextEntryId(entries.map((e) => e.id));
        const rev = reversalOf(orig, id, today);
        setEntries((p) => [...p.map((e) => (e.id === orig.id ? { ...e, reversedBy: id } : e)), rev]);
      }
    }
    setCloses((p) => p.filter((c) => c.date !== prev.date));
    logActivity("MFS", `Day close undone ${prev.date}`);
  };

  const sorted = [...closes].sort((a, b) => (a.date < b.date ? 1 : -1));
  const diffOf = (c: CloseRec) => round2(c.cashActual - c.cashExpected + Object.values(c.floats).reduce((s, v) => s + v.actual - v.expected, 0));

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead title="Day Close" desc="Count your cash and read each wallet balance from the provider app. Differences are posted as a short or over, and the day is locked." />
      {!valid && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{date > today ? "A future day cannot be closed." : `Pick a date after the last close (${prev?.date}).`}</p>}
      <div className="mb-5 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Close up to"><input type="date" className={`${inputCls} max-w-xs`} value={date} max={today} min={prev?.date} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F2FAF5] p-3">
            <p className="text-xs font-bold uppercase text-[#4B6355]">Cash in hand</p>
            <p className="mb-2 text-sm text-[#0B2E17]">System: <b>{num(pos.cash)}</b></p>
            <input type="number" min="0" className={inputCls} placeholder="Counted cash" value={cashActual} onChange={(e) => setCashActual(e.target.value)} />
            {cashActual !== "" && <p className={`mt-1 text-xs font-bold ${cashVar === 0 ? "text-[#00682A]" : "text-red-600"}`}>{cashVar === 0 ? "Matches" : `Difference ${cashVar > 0 ? "+" : ""}${num(cashVar)}`}</p>}
          </div>
          {active.map((w) => {
            const v = floatVar(w.provider);
            return (
              <div key={w.provider} className="rounded-xl bg-[#F2FAF5] p-3">
                <p className="text-xs font-bold uppercase text-[#4B6355]">{w.provider} e-float</p>
                <p className="mb-2 text-sm text-[#0B2E17]">System: <b>{num(pos.floats[w.provider] ?? 0)}</b></p>
                <input type="number" min="0" className={inputCls} placeholder="Balance in the app" value={floatActual[w.provider] ?? ""} onChange={(e) => setFloatActual((p) => ({ ...p, [w.provider]: e.target.value }))} />
                {(floatActual[w.provider] ?? "") !== "" && <p className={`mt-1 text-xs font-bold ${v === 0 ? "text-[#00682A]" : "text-red-600"}`}>{v === 0 ? "Matches" : `Difference ${v > 0 ? "+" : ""}${num(v)}`}</p>}
              </div>
            );
          })}
        </div>
        <Field label="Note"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex items-center gap-3"><button className={btnPrimary} disabled={!ready} onClick={closeDay}>Close day and post</button>{ready && <span className="text-sm font-semibold">{totalVar === 0 ? "Everything matches." : `Total ${totalVar < 0 ? "short" : "over"} ${num(Math.abs(totalVar))}`}</span>}</div>
      </div>

      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-black text-[#0B2E17]">Closed days</h2>{prev && <button className={btnGhost} onClick={undo}>Undo last close</button>}</div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Date</th><th className={`${th} text-right`}>Cash counted</th><th className={`${th} text-right`}>Difference</th><th className={th}>Accounting entry</th><th className={th}>Note</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {sorted.map((c) => {
              const d = diffOf(c);
              return <tr key={c.date}><td className={`${td} font-semibold`}>{c.date}</td><td className={`${td} text-right`}>{num(c.cashActual)}</td><td className={`${td} text-right`}>{d === 0 ? <Badge kind="ok">Matched</Badge> : <Badge kind="bad">{d > 0 ? "+" : ""}{num(d)}</Badge>}</td><td className={td}>{c.entry || "-"}</td><td className={td}>{c.note || "-"}</td></tr>;
            })}
          </tbody>
        </table>
        {sorted.length === 0 && <Empty text="No day has been closed yet." />}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3"><Stat label="Closed days" value={closes.length} /><Stat label="Last close" value={prev?.date ?? "none"} /></div>
    </main>
  );
}
