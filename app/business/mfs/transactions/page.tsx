"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { CFG_KEY, CLOSE_KEY, PROVIDERS, TX_KEY, TX_TYPES, WAL_KEY, commissionFor, effects, isCustomerType, lastClose, nextTxId, position, round2, seedConfig, seedTxs, seedWallets, timeStr, todayStr } from "../data";
import type { CloseRec, MfsCfg, Provider, Tx, TxType, Wallet } from "../data";

const TK: Record<string, Kind> = { "Cash In": "ok", "Cash Out": "warn", "Send Money": "info", "Mobile Recharge": "info", "Bill Payment": "info", "Float Top-up": "mute", "Float to Bank": "mute" };

export default function TransactionsPage() {
  const [txs, setTxs] = useStore<Tx[]>(TX_KEY, seedTxs);
  const [wallets] = useStore<Wallet[]>(WAL_KEY, seedWallets);
  const [closes] = useStore<CloseRec[]>(CLOSE_KEY, () => []);
  const [cfg] = useStore<MfsCfg>(CFG_KEY, seedConfig);
  const today = todayStr();
  const closed = lastClose(closes)?.date ?? "";
  const active = wallets.filter((w) => w.active);
  const [f, setF] = useState({ provider: (active[0]?.provider ?? "bKash") as Provider, type: "Cash In" as TxType, amount: "", fee: "", commission: "", customer: "", phone: "", trxId: "", source: "Cash" as "Cash" | "Bank", note: "", date: today });
  const [commEdited, setCommEdited] = useState(false);
  const [fp, setFp] = useState("All");
  const [ft, setFt] = useState("All");
  const [fd, setFd] = useState("");
  const [q, setQ] = useState("");

  const pos = position(txs, wallets, closes, cfg);
  const amount = parseFloat(f.amount) || 0;
  const custom = isCustomerType(f.type);
  const autoComm = custom ? commissionFor(cfg, f.provider, f.type, amount) : 0;
  const commission = commEdited ? f.commission : String(autoComm);
  const large = amount >= cfg.largeLimit && cfg.largeLimit > 0 && custom;

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const save = () => {
    const fee = custom ? parseFloat(f.fee || "0") : 0;
    const comm = custom ? parseFloat(commission || "0") : 0;
    if (!(amount > 0) || !(fee >= 0) || !(comm >= 0)) return window.alert("Enter an amount above zero and valid fee and commission.");
    if (f.date > today) return window.alert("The date cannot be in the future.");
    if (closed && f.date <= closed) return window.alert(`The books are closed up to ${closed}. Pick a later date.`);
    if (!wallets.some((w) => w.provider === f.provider && w.active)) return window.alert("This provider has no active wallet. Add one in Wallets.");
    if (large && (!f.customer.trim() || !f.phone.trim())) return window.alert(`Amounts of ${num(cfg.largeLimit)} or more need the customer name and phone.`);
    const t = f.trxId.trim();
    if (t && txs.some((x) => !x.voided && x.provider === f.provider && x.trxId.toLowerCase() === t.toLowerCase())) return window.alert("This provider transaction ID is already recorded.");
    const candidate: Tx = { id: "", date: f.date, time: timeStr(), provider: f.provider, type: f.type, amount, fee, commission: comm, customer: f.customer.trim(), phone: f.phone.trim(), trxId: t, source: f.source, note: f.note.trim(), voided: false, voidReason: "" };
    const e = effects(candidate);
    const floatNow = pos.floats[f.provider] ?? 0;
    if (e.float < 0 && floatNow + e.float < 0 && f.type !== "Float to Bank") return window.alert(`Not enough ${f.provider} e-float. Available: ${num(floatNow)}.`);
    if (f.type === "Float to Bank" && amount > floatNow) return window.alert(`Not enough ${f.provider} e-float. Available: ${num(floatNow)}.`);
    if (e.cash < 0 && pos.cash + e.cash < 0) return window.alert(`Not enough cash in hand. Available: ${num(pos.cash)}.`);
    const id = nextTxId(txs.map((x) => x.id));
    setTxs((p) => [...p, { ...candidate, id }]);
    logActivity("MFS", `${f.type} ${f.provider} ${num(amount)}`);
    setF((p) => ({ ...p, amount: "", fee: "", commission: "", customer: "", phone: "", trxId: "", note: "" }));
    setCommEdited(false);
  };

  const voidTx = (t: Tx) => {
    if (closed && t.date <= closed) return window.alert("This day is closed. Undo the day close first.");
    const reason = window.prompt(`Why void ${t.id}?`);
    if (!reason || !reason.trim()) return;
    setTxs((p) => p.map((x) => (x.id === t.id ? { ...x, voided: true, voidReason: reason.trim() } : x)));
    logActivity("MFS", `Voided ${t.id}: ${reason.trim()}`);
  };

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...txs].filter((t) => (fp === "All" || t.provider === fp) && (ft === "All" || t.type === ft) && (!fd || t.date === fd) && (!s || `${t.id} ${t.customer} ${t.phone} ${t.trxId}`.toLowerCase().includes(s))).sort((a, b) => (`${a.date}${a.time}${a.id}` < `${b.date}${b.time}${b.id}` ? 1 : -1)).slice(0, 300);
  }, [txs, fp, ft, fd, q]);

  const live = rows.filter((t) => !t.voided && isCustomerType(t.type));
  const exportCsv = () => {
    const o: (string | number)[][] = [["ID", "Date", "Time", "Provider", "Type", "Amount", "Fee", "Commission", "Customer", "Phone", "Provider TrxID", "Status", "Note"]];
    for (const t of rows) o.push([t.id, t.date, t.time, t.provider, t.type, t.amount, t.fee, t.commission, t.customer, t.phone, t.trxId, t.voided ? `Void: ${t.voidReason}` : "OK", t.note]);
    downloadCsv("mfs-transactions.csv", o);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Transactions" desc="Record each cash in, cash out, send money, recharge, bill payment and float top-up. Balances update at once." right={<button className={btnGhost} onClick={exportCsv}>Export CSV</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Cash in hand" value={num(pos.cash)} />
        {PROVIDERS.slice(0, 3).map((p) => <Stat key={p} label={`${p} e-float`} value={num(pos.floats[p] ?? 0)} sub={(pos.floats[p] ?? 0) < cfg.lowFloat && wallets.some((w) => w.provider === p && w.active) ? "low, top up soon" : undefined} />)}
      </div>

      <div className="mb-6 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <div className="mb-3 flex flex-wrap gap-2">{PROVIDERS.map((p) => <Chip key={p} active={f.provider === p} onClick={() => set("provider", p)}>{p}</Chip>)}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Type"><select className={inputCls} value={f.type} onChange={(e) => { set("type", e.target.value as TxType); setCommEdited(false); }}>{TX_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Amount"><input type="number" min="0" className={inputCls} value={f.amount} onChange={(e) => set("amount", e.target.value)} /></Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} max={today} min={closed || undefined} onChange={(e) => set("date", e.target.value)} /></Field>
          {custom ? (
            <>
              <Field label="Service fee you keep (optional)"><input type="number" min="0" className={inputCls} value={f.fee} onChange={(e) => set("fee", e.target.value)} /></Field>
              <Field label="Commission from provider (auto)"><input type="number" min="0" className={inputCls} value={commission} onChange={(e) => { setCommEdited(true); set("commission", e.target.value); }} /></Field>
              <Field label="Provider transaction ID"><input className={inputCls} value={f.trxId} onChange={(e) => set("trxId", e.target.value)} /></Field>
              <Field label={`Customer name${large ? " (required)" : ""}`}><input className={inputCls} value={f.customer} onChange={(e) => set("customer", e.target.value)} /></Field>
              <Field label={`Customer phone${large ? " (required)" : ""}`}><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            </>
          ) : (
            <>
              {f.type === "Float Top-up" && <Field label="Paid from"><select className={inputCls} value={f.source} onChange={(e) => set("source", e.target.value as "Cash" | "Bank")}><option>Cash</option><option>Bank</option></select></Field>}
              <Field label="Reference"><input className={inputCls} value={f.trxId} onChange={(e) => set("trxId", e.target.value)} /></Field>
            </>
          )}
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => set("note", e.target.value)} /></Field>
        </div>
        {large && <p className="mb-3 text-sm font-semibold text-amber-700">Large transaction. Record who it is for.</p>}
        <button className={btnPrimary} onClick={save}>Save transaction</button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search ID, customer, phone, TrxID..." value={q} onChange={(e) => setQ(e.target.value)} />
        <input type="date" className={`${inputCls} w-auto`} value={fd} onChange={(e) => setFd(e.target.value)} />
        <select className={`${inputCls} w-auto`} value={fp} onChange={(e) => setFp(e.target.value)}><option>All</option>{PROVIDERS.map((p) => <option key={p}>{p}</option>)}</select>
        <select className={`${inputCls} w-auto`} value={ft} onChange={(e) => setFt(e.target.value)}><option>All</option>{TX_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <span className="text-sm text-[#4B6355]">{live.length} customer transactions, volume {num(round2(live.reduce((s, t) => s + t.amount, 0)))}, commission {num(round2(live.reduce((s, t) => s + t.commission, 0)))}</span>
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Time</th><th className={th}>Provider</th><th className={th}>Type</th><th className={`${th} text-right`}>Amount</th><th className={`${th} text-right`}>Fee + commission</th><th className={th}>Customer</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((t) => (
              <tr key={t.id} className={t.voided ? "opacity-50" : ""}>
                <td className={td}><div className="text-xs">{t.date} {t.time}</div><div className="text-xs font-bold text-[#00682A]">{t.id}</div></td>
                <td className={td}>{t.provider}</td>
                <td className={td}><Badge kind={TK[t.type]}>{t.type}</Badge>{t.voided && <div className="text-xs text-red-600">Void: {t.voidReason}</div>}</td>
                <td className={`${td} text-right font-bold`}>{num(t.amount)}</td>
                <td className={`${td} text-right`}>{num(round2(t.fee + t.commission))}</td>
                <td className={td}>{t.customer || "-"}<div className="text-xs text-[#4B6355]">{t.phone}{t.trxId ? ` ${t.trxId}` : ""}</div></td>
                <td className={td}>{!t.voided && <button className={btnGhost} onClick={() => voidTx(t)}>Void</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No transactions." />}
      </div>
    </main>
  );
}
