"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { CUS_KEY, INV_KEY, SET_KEY, invBalance, invStatus, invTotal, money, seedCustomers, seedInvoices, seedSettings } from "../data";
import type { Customer, Invoice, Settings } from "../data";
import { nextId } from "../../production/ui";

const blank = { name: "", company: "", email: "", phone: "", address: "", taxNo: "" };

export default function CustomersPage() {
  const [customers, setCustomers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const day = today();
    return customers
      .filter((c) => !t || `${c.name} ${c.company} ${c.email} ${c.phone}`.toLowerCase().includes(t))
      .map((c) => {
        const mine = invoices.filter((i) => i.customer === c.id && i.state !== "Draft" && i.state !== "Void");
        return {
          c,
          count: mine.length,
          invoiced: mine.reduce((s, i) => s + invTotal(i), 0),
          owed: mine.reduce((s, i) => s + Math.max(0, invBalance(i)), 0),
          late: mine.some((i) => invStatus(i, day) === "Overdue"),
        };
      });
  }, [customers, invoices, q]);

  const open = (c?: Customer) => {
    setForm(c ? { name: c.name, company: c.company, email: c.email, phone: c.phone, address: c.address, taxNo: c.taxNo } : blank);
    setEditing(c ? c.id : "new");
  };

  const save = () => {
    if (!form.name.trim() && !form.company.trim()) return;
    if (editing === "new") {
      const id = nextId("C", customers.map((c) => c.id));
      setCustomers((p) => [...p, { id, ...form }]);
      logActivity("Sales", `New customer: ${form.company.trim() || form.name.trim()}`);
    } else {
      setCustomers((p) => p.map((c) => (c.id === editing ? { ...c, ...form } : c)));
      logActivity("Sales", `Customer updated: ${form.company.trim() || form.name.trim()}`);
    }
    setEditing(null);
  };

  const remove = (c: Customer) => {
    if (invoices.some((i) => i.customer === c.id)) {
      window.alert("This customer has invoices and cannot be deleted.");
      return;
    }
    if (window.confirm(`Delete ${c.company || c.name}?`)) {
      logActivity("Sales", `Customer deleted: ${c.company || c.name}`);
      setCustomers((p) => p.filter((x) => x.id !== c.id));
    }
  };

  const owedAll = rows.reduce((s, r) => s + r.owed, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Customers"
        desc="Customer records with invoiced and outstanding amounts from the invoice list."
        right={<button className={btnPrimary} onClick={() => open()}>+ New customer</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Customers" value={customers.length} />
        <Stat label="With open balance" value={rows.filter((r) => r.owed > 0).length} />
        <Stat label="Total outstanding" value={money(settings.currency, owedAll)} />
      </div>
      <input className={`${inputCls} mb-4 max-w-xs`} placeholder="Search customer..." value={q} onChange={(e) => setQ(e.target.value)} />

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Customer</th><th className={th}>Contact</th><th className={th}>Invoices</th><th className={th}>Invoiced</th><th className={th}>Outstanding</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ c, count, invoiced, owed, late }) => (
              <tr key={c.id}>
                <td className={td}>
                  <div className="font-semibold">{c.company || c.name}</div>
                  <div className="text-xs text-[#4B6355]">{c.company ? c.name : ""} <span className="font-bold text-[#00682A]">{c.id}</span></div>
                </td>
                <td className={td}>
                  <div>{c.email || "-"}</div>
                  <div className="text-xs text-[#4B6355]">{c.phone}</div>
                </td>
                <td className={td}>{count}</td>
                <td className={td}>{money(settings.currency, invoiced)}</td>
                <td className={td}>
                  {money(settings.currency, owed)} {late && <Badge kind="bad">Overdue</Badge>}
                </td>
                <td className={td}>
                  <div className="flex gap-1.5">
                    <button className={btnGhost} onClick={() => open(c)}>Edit</button>
                    <button className={btnGhost} onClick={() => remove(c)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No customers found." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New customer" : "Edit customer"} onClose={() => setEditing(null)}>
          <Field label="Company"><input className={inputCls} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
          <Field label="Contact person"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email"><input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          </div>
          <Field label="Address"><textarea className={`${inputCls} min-h-[70px]`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <Field label="Tax / VAT number"><input className={inputCls} value={form.taxNo} onChange={(e) => setForm({ ...form, taxNo: e.target.value })} /></Field>
          <button className={btnPrimary} onClick={save} disabled={!form.name.trim() && !form.company.trim()}>Save</button>
        </Modal>
      )}
    </main>
  );
}
