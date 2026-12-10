"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { METHODS, SET_KEY, money, round2, seedSettings, totals } from "../../sales/data";
import type { Line, Settings } from "../../sales/data";
import { ACC_KEY, seedAccounts } from "../../accounting/data";
import type { Account } from "../../accounting/data";
import { BILL_KEY, SUP_KEY, addDays, billBalance, billPaid, billStatus, billTotal, nextDoc, seedBills, seedSuppliers } from "../data";
import type { Bill, BillStatus, Supplier } from "../data";

const KIND: Record<BillStatus, Kind> = { Draft: "mute", Open: "info", Partial: "warn", Paid: "ok", Overdue: "bad", Void: "mute" };
const FILTERS: ("All" | BillStatus)[] = ["All", "Draft", "Open", "Partial", "Paid", "Overdue", "Void"];

interface DraftLine {
  desc: string;
  qty: string;
  price: string;
}

export default function BillsPage() {
  const [bills, setBills] = useStore<Bill[]>(BILL_KEY, seedBills);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"All" | BillStatus>("All");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [f, setF] = useState({ supplier: "", ref: "", issued: "", due: "", discount: "0", taxRate: "0", account: "1200", notes: "" });
  const [lines, setLines] = useState<DraftLine[]>([{ desc: "", qty: "1", price: "" }]);
  const [paying, setPaying] = useState<string | null>(null);
  const [pay, setPay] = useState({ date: "", amount: "", method: METHODS[0] });
  const now = today();
  const m = (n: number) => money(settings.currency, n);
  const supName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? "(deleted)";

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...bills]
      .map((b) => ({ b, st: billStatus(b, now) }))
      .filter(({ b, st }) => (filter === "All" || st === filter) && (!t || `${b.id} ${b.ref} ${suppliers.find((s) => s.id === b.supplier)?.name ?? ""}`.toLowerCase().includes(t)))
      .sort((a, c) => (a.b.id < c.b.id ? 1 : -1));
  }, [bills, suppliers, q, filter, now]);

  const stats = useMemo(() => {
    const month = now.slice(0, 7);
    const open = bills.filter((b) => b.state === "Open");
    return {
      owed: open.reduce((s, b) => s + Math.max(0, billBalance(b)), 0),
      late: open.filter((b) => billStatus(b, now) === "Overdue").reduce((s, b) => s + billBalance(b), 0),
      billed: open.filter((b) => b.issued.startsWith(month)).reduce((s, b) => s + billTotal(b), 0),
      paid: open.reduce((s, b) => s + b.payments.filter((p) => p.date.startsWith(month)).reduce((a, p) => a + p.amount, 0), 0),
    };
  }, [bills, now]);

  const draftLines: Line[] = lines.map((l) => ({ desc: l.desc.trim(), qty: parseFloat(l.qty) || 0, price: parseFloat(l.price) || 0 })).filter((l) => l.desc && l.qty > 0);
  const preview = totals(draftLines, parseFloat(f.discount) || 0, parseFloat(f.taxRate) || 0);
  const setLine = (i: number, k: keyof DraftLine, v: string) => setLines((p) => p.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  const startNew = () => {
    setF({ supplier: suppliers[0]?.id ?? "", ref: "", issued: now, due: addDays(now, suppliers[0]?.terms ?? 30), discount: "0", taxRate: "0", account: "1200", notes: "" });
    setLines([{ desc: "", qty: "1", price: "" }]);
    setEditing("new");
  };

  const startEdit = (b: Bill) => {
    setF({ supplier: b.supplier, ref: b.ref, issued: b.issued, due: b.due, discount: String(b.discount), taxRate: String(b.taxRate), account: b.account, notes: b.notes });
    setLines(b.lines.map((l) => ({ desc: l.desc, qty: String(l.qty), price: String(l.price) })));
    setEditing(b.id);
  };

  const pickSupplier = (id: string) => {
    const s = suppliers.find((x) => x.id === id);
    setF((p) => ({ ...p, supplier: id, due: s ? addDays(p.issued || now, s.terms) : p.due }));
  };

  const save = () => {
    if (!f.supplier || draftLines.length === 0 || !f.issued || !f.due) {
      window.alert("Choose a supplier, dates and at least one item.");
      return;
    }
    const data = { supplier: f.supplier, ref: f.ref.trim(), issued: f.issued, due: f.due, lines: draftLines, discount: Math.max(0, parseFloat(f.discount) || 0), taxRate: Math.max(0, parseFloat(f.taxRate) || 0), account: f.account, notes: f.notes.trim() };
    if (editing === "new") {
      const id = nextDoc("BILL", bills.map((b) => b.id));
      setBills((p) => [...p, { id, po: "", state: "Draft", payments: [], ...data }]);
      logActivity("Purchase", `Bill drafted: ${id}`);
    } else {
      setBills((p) => p.map((b) => (b.id === editing ? { ...b, ...data } : b)));
      logActivity("Purchase", `Bill updated: ${editing}`);
    }
    setEditing(null);
  };

  const patch = (id: string, change: Partial<Bill>) => setBills((p) => p.map((b) => (b.id === id ? { ...b, ...change } : b)));

  const postBill = (b: Bill) => {
    patch(b.id, { state: "Open" });
    logActivity("Purchase", `Bill posted: ${b.id} (${m(billTotal(b))})`);
  };

  const voidBill = (b: Bill) => {
    if (b.payments.length > 0) {
      window.alert("This bill has payments. Void is only allowed before any payment.");
      return;
    }
    if (window.confirm(`Void ${b.id}?`)) {
      patch(b.id, { state: "Void" });
      logActivity("Purchase", `Bill voided: ${b.id}`);
    }
  };

  const removeDraft = (b: Bill) => {
    if (window.confirm(`Delete draft ${b.id}?`)) {
      setBills((p) => p.filter((x) => x.id !== b.id));
      logActivity("Purchase", `Draft bill deleted: ${b.id}`);
    }
  };

  const startPay = (b: Bill) => {
    setPay({ date: now, amount: String(Math.max(0, billBalance(b))), method: METHODS[0] });
    setPaying(b.id);
  };

  const savePay = () => {
    const b = bills.find((x) => x.id === paying);
    const amount = round2(parseFloat(pay.amount) || 0);
    if (!b || !(amount > 0)) return;
    if (amount > billBalance(b) + 0.001) {
      window.alert("The payment is more than the balance.");
      return;
    }
    patch(b.id, { payments: [...b.payments, { date: pay.date, amount, method: pay.method }] });
    logActivity("Purchase", `Payment made: ${b.id} ${m(amount)}`);
    setPaying(null);
  };

  const accOptions = accounts.filter((a) => a.active && (a.type === "Asset" || a.type === "Expense")).sort((a, b) => (a.code < b.code ? -1 : 1));
  const payingBill = bills.find((b) => b.id === paying) ?? null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Bills" desc="Supplier invoices you owe. Draft first, post when checked, then record payments." right={<button className={btnPrimary} onClick={startNew} disabled={suppliers.length === 0}>+ New bill</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="You owe" value={m(stats.owed)} />
        <Stat label="Overdue" value={m(stats.late)} />
        <Stat label="Billed this month" value={m(stats.billed)} />
        <Stat label="Paid this month" value={m(stats.paid)} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search bill, ref or supplier..." value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Bill</th><th className={th}>Supplier</th><th className={th}>Due</th><th className={`${th} text-right`}>Total</th><th className={`${th} text-right`}>Balance</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ b, st }) => (
              <tr key={b.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{b.id}</div><div className="text-xs text-[#4B6355]">{b.ref ? `Ref ${b.ref} - ` : ""}{b.issued}</div></td>
                <td className={td}>{supName(b.supplier)}{b.po && <div className="text-xs text-[#4B6355]">{b.po}</div>}</td>
                <td className={td}>{b.due}{st === "Overdue" && <div className="text-xs font-bold text-red-600">{Math.round((Date.parse(now) - Date.parse(b.due)) / 86400000)} days late</div>}</td>
                <td className={`${td} text-right`}>{m(billTotal(b))}</td>
                <td className={`${td} text-right font-semibold`}>{b.state === "Open" ? m(billBalance(b)) : "-"}</td>
                <td className={td}><Badge kind={KIND[st]}>{st}</Badge></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    {b.state === "Draft" && <><button className={btnGhost} onClick={() => startEdit(b)}>Edit</button><button className={btnGhost} onClick={() => postBill(b)}>Post</button><button className={btnGhost} onClick={() => removeDraft(b)}>Delete</button></>}
                    {b.state === "Open" && billBalance(b) > 0 && <button className={btnGhost} onClick={() => startPay(b)}>Record payment</button>}
                    {b.state === "Open" && b.payments.length === 0 && <button className={btnGhost} onClick={() => voidBill(b)}>Void</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No bills match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New bill" : `Edit ${editing}`} wide onClose={() => setEditing(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Supplier">
              <select className={inputCls} value={f.supplier} onChange={(e) => pickSupplier(e.target.value)}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            </Field>
            <Field label="Supplier invoice no."><input className={inputCls} value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} /></Field>
            <Field label="Bill date"><input type="date" className={inputCls} value={f.issued} onChange={(e) => setF({ ...f, issued: e.target.value })} /></Field>
            <Field label="Due date"><input type="date" className={inputCls} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
          </div>
          <div className="mb-3 space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input placeholder="Item or service" className={`${inputCls} col-span-6`} value={l.desc} onChange={(e) => setLine(i, "desc", e.target.value)} />
                <input type="number" min="0" placeholder="Qty" className={`${inputCls} col-span-2`} value={l.qty} onChange={(e) => setLine(i, "qty", e.target.value)} />
                <input type="number" min="0" placeholder="Price" className={`${inputCls} col-span-3`} value={l.price} onChange={(e) => setLine(i, "price", e.target.value)} />
                <button className={`${btnGhost} col-span-1`} onClick={() => setLines((p) => (p.length > 1 ? p.filter((_, j) => j !== i) : p))}>x</button>
              </div>
            ))}
            <button className={btnGhost} onClick={() => setLines((p) => [...p, { desc: "", qty: "1", price: "" }])}>+ Add line</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Discount (amount)"><input type="number" min="0" className={inputCls} value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></Field>
            <Field label="Tax / VAT %"><input type="number" min="0" className={inputCls} value={f.taxRate} onChange={(e) => setF({ ...f, taxRate: e.target.value })} /></Field>
            <Field label="Books account">
              <select className={inputCls} value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })}>{accOptions.map((a) => <option key={a.code} value={a.code}>{a.code} - {a.name}</option>)}</select>
            </Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          <div className="mb-4 ml-auto w-full max-w-xs space-y-1 text-sm text-[#0B2E17]">
            <div className="flex justify-between"><span>Subtotal</span><span>{m(preview.subtotal)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>- {m(preview.discount)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>{m(preview.tax)}</span></div>
            <div className="flex justify-between border-t border-[#CFE5D5] pt-1 text-base font-black"><span>Total</span><span>{m(preview.total)}</span></div>
          </div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save draft</button></div>
        </Modal>
      )}

      {payingBill && (
        <Modal title={`Pay ${payingBill.id}`} onClose={() => setPaying(null)}>
          <p className="mb-3 text-sm text-[#4B6355]">{supName(payingBill.supplier)} - paid so far {m(billPaid(payingBill))}, balance {m(billBalance(payingBill))}</p>
          <Field label="Date"><input type="date" className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
          <Field label="Amount"><input type="number" min="0" className={inputCls} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
          <Field label="Method"><select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{METHODS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setPaying(null)}>Cancel</button><button className={btnPrimary} onClick={savePay}>Save payment</button></div>
        </Modal>
      )}
    </main>
  );
}
