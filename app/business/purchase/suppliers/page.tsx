"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { BILL_KEY, PO_KEY, SUP_KEY, billBalance, billStatus, seedBills, seedOrders, seedSuppliers } from "../data";
import type { Bill, PO, Supplier } from "../data";

const blank = { name: "", contact: "", email: "", phone: "", address: "", taxNo: "", terms: "30" };

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [orders] = useStore<PO[]>(PO_KEY, seedOrders);
  const [bills] = useStore<Bill[]>(BILL_KEY, seedBills);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const now = today();
    return suppliers
      .filter((s) => !t || `${s.name} ${s.contact} ${s.email}`.toLowerCase().includes(t))
      .map((s) => {
        const mine = bills.filter((b) => b.supplier === s.id && b.state === "Open");
        return {
          s,
          count: orders.filter((o) => o.supplier === s.id).length,
          owed: mine.reduce((a, b) => a + Math.max(0, billBalance(b)), 0),
          late: mine.some((b) => billStatus(b, now) === "Overdue"),
        };
      });
  }, [suppliers, orders, bills, q]);

  const open = (s?: Supplier) => {
    setForm(s ? { name: s.name, contact: s.contact, email: s.email, phone: s.phone, address: s.address, taxNo: s.taxNo, terms: String(s.terms) } : blank);
    setEditing(s ? s.id : "new");
  };

  const save = () => {
    const terms = parseInt(form.terms || "0", 10);
    if (!form.name.trim() || !(terms >= 0)) return;
    const data = { name: form.name.trim(), contact: form.contact.trim(), email: form.email.trim(), phone: form.phone.trim(), address: form.address.trim(), taxNo: form.taxNo.trim(), terms };
    if (editing === "new") {
      const id = nextId("SUP", suppliers.map((s) => s.id));
      setSuppliers((p) => [...p, { id, ...data }]);
      logActivity("Purchase", `New supplier: ${data.name}`);
    } else {
      setSuppliers((p) => p.map((s) => (s.id === editing ? { ...s, ...data } : s)));
      logActivity("Purchase", `Supplier updated: ${data.name}`);
    }
    setEditing(null);
  };

  const remove = (s: Supplier) => {
    if (orders.some((o) => o.supplier === s.id) || bills.some((b) => b.supplier === s.id)) {
      window.alert("This supplier has orders or bills and cannot be deleted.");
      return;
    }
    if (window.confirm(`Delete ${s.name}?`)) {
      logActivity("Purchase", `Supplier deleted: ${s.name}`);
      setSuppliers((p) => p.filter((x) => x.id !== s.id));
    }
  };

  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Suppliers" desc="Supplier records with payment terms and the amount you currently owe each one." right={<button className={btnPrimary} onClick={() => open()}>+ New supplier</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Suppliers" value={suppliers.length} />
        <Stat label="With open balance" value={rows.filter((r) => r.owed > 0).length} />
        <Stat label="Total payable" value={m(rows.reduce((a, r) => a + r.owed, 0))} />
      </div>
      <input className={`${inputCls} mb-4 max-w-xs`} placeholder="Search supplier..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Supplier</th><th className={th}>Contact</th><th className={`${th} text-right`}>Terms</th><th className={`${th} text-right`}>Orders</th><th className={`${th} text-right`}>You owe</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ s, count, owed, late }) => (
              <tr key={s.id}>
                <td className={td}><div className="font-semibold">{s.name}</div><div className="text-xs font-bold text-[#00682A]">{s.id}</div></td>
                <td className={td}><div>{s.contact || "-"}</div><div className="text-xs text-[#4B6355]">{s.email}</div></td>
                <td className={`${td} text-right`}>Net {s.terms}</td>
                <td className={`${td} text-right`}>{count}</td>
                <td className={`${td} text-right font-semibold`}>{m(owed)} {late && <Badge kind="bad">Overdue</Badge>}</td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(s)}>Edit</button><button className={btnGhost} onClick={() => remove(s)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No suppliers match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New supplier" : "Edit supplier"} onClose={() => setEditing(null)}>
          <Field label="Supplier name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact person"><input className={inputCls} value={form.contact} onChange={(e) => set("contact", e.target.value)} /></Field>
            <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Tax / VAT number"><input className={inputCls} value={form.taxNo} onChange={(e) => set("taxNo", e.target.value)} /></Field>
          </div>
          <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <Field label="Payment terms (days to pay)"><input type="number" min="0" className={inputCls} value={form.terms} onChange={(e) => set("terms", e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
