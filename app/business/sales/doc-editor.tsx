"use client";

import { useState } from "react";
import { Field, Modal, btnGhost, btnPrimary, inputCls } from "../production/ui";
import { money, totals } from "./data";
import type { Customer, Line, Settings } from "./data";

export interface DocDraft {
  customer: string;
  issued: string;
  end: string;
  lines: Line[];
  discount: number;
  taxRate: number;
  notes: string;
}

interface Row {
  desc: string;
  qty: string;
  price: string;
}

export default function DocEditor({
  kind, customers, settings, initial, onClose, onSave,
}: {
  kind: "invoice" | "quote";
  customers: Customer[];
  settings: Settings;
  initial: DocDraft;
  onClose: () => void;
  onSave: (d: DocDraft, send: boolean) => void;
}) {
  const [customer, setCustomer] = useState(initial.customer);
  const [issued, setIssued] = useState(initial.issued);
  const [end, setEnd] = useState(initial.end);
  const [rows, setRows] = useState<Row[]>(
    initial.lines.length > 0
      ? initial.lines.map((l) => ({ desc: l.desc, qty: String(l.qty), price: String(l.price) }))
      : [{ desc: "", qty: "1", price: "" }],
  );
  const [discount, setDiscount] = useState(String(initial.discount || ""));
  const [taxRate, setTaxRate] = useState(String(initial.taxRate));
  const [notes, setNotes] = useState(initial.notes);

  const lines: Line[] = rows
    .filter((r) => r.desc.trim() !== "")
    .map((r) => ({ desc: r.desc.trim(), qty: Number(r.qty) || 0, price: Number(r.price) || 0 }));
  const t = totals(lines, Number(discount) || 0, Number(taxRate) || 0);
  const valid = customer !== "" && lines.length > 0 && lines.every((l) => l.qty > 0 && l.price >= 0) && end >= issued;

  const patch = (i: number, k: keyof Row, v: string) => setRows((p) => p.map((r, x) => (x === i ? { ...r, [k]: v } : r)));

  const save = (send: boolean) =>
    onSave({ customer, issued, end, lines, discount: Number(discount) || 0, taxRate: Number(taxRate) || 0, notes: notes.trim() }, send);

  return (
    <Modal title={kind === "invoice" ? "Invoice" : "Quotation"} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Customer">
          <select className={inputCls} value={customer} onChange={(e) => setCustomer(e.target.value)}>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.company || c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Issue date"><input className={inputCls} type="date" value={issued} onChange={(e) => setIssued(e.target.value)} /></Field>
        <Field label={kind === "invoice" ? "Due date" : "Valid until"}><input className={inputCls} type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
      </div>

      <div className="mb-2 mt-1 text-xs font-bold uppercase tracking-wider text-[#4B6355]">Items</div>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1fr_80px_110px_auto] items-center gap-2">
            <input className={inputCls} placeholder="Description" value={r.desc} onChange={(e) => patch(i, "desc", e.target.value)} />
            <input className={inputCls} type="number" min="0" step="any" placeholder="Qty" value={r.qty} onChange={(e) => patch(i, "qty", e.target.value)} />
            <input className={inputCls} type="number" min="0" step="any" placeholder="Unit price" value={r.price} onChange={(e) => patch(i, "price", e.target.value)} />
            <button type="button" className="px-2 text-lg font-bold text-red-700 disabled:opacity-30" disabled={rows.length === 1} onClick={() => setRows((p) => p.filter((_, x) => x !== i))} aria-label="Remove line">×</button>
          </div>
        ))}
      </div>
      <button type="button" className={`${btnGhost} mt-2`} onClick={() => setRows((p) => [...p, { desc: "", qty: "1", price: "" }])}>+ Add item</button>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <Field label="Notes / payment instructions"><textarea className={`${inputCls} min-h-[96px]`} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        </div>
        <div className="rounded-xl bg-[#F2FAF5] p-3 text-sm text-[#0B2E17]">
          <div className="mb-2 grid grid-cols-2 gap-2">
            <Field label="Discount (amount)"><input className={inputCls} type="number" min="0" step="any" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
            <Field label="Tax %"><input className={inputCls} type="number" min="0" step="any" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} /></Field>
          </div>
          <div className="flex justify-between"><span>Subtotal</span><span>{money(settings.currency, t.subtotal)}</span></div>
          <div className="flex justify-between"><span>Discount</span><span>- {money(settings.currency, t.discount)}</span></div>
          <div className="flex justify-between"><span>Tax</span><span>{money(settings.currency, t.tax)}</span></div>
          <div className="mt-1 flex justify-between border-t border-[#BFDDC8] pt-1 text-base font-black"><span>Total</span><span>{money(settings.currency, t.total)}</span></div>
        </div>
      </div>

      {end < issued && <p className="mt-2 text-xs font-bold text-red-700">The end date cannot be before the issue date.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={btnPrimary} disabled={!valid} onClick={() => save(false)}>Save as draft</button>
        <button className={btnGhost} disabled={!valid} onClick={() => save(true)}>Save and mark sent</button>
      </div>
    </Modal>
  );
}
