"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import {
  CUS_KEY, INV_KEY, METHODS, SET_KEY, addDays, daysBetween, invBalance, invPaid, invStatus, invTotal, money, nextNo,
  round2, seedCustomers, seedInvoices, seedSettings,
} from "../data";
import type { Customer, InvStatus, Invoice, Settings } from "../data";
import DocEditor from "../doc-editor";
import type { DocDraft } from "../doc-editor";
import DocView from "../doc-view";
import SettingsModal from "../settings-modal";

const KIND: Record<InvStatus, Kind> = { Draft: "mute", Sent: "info", Partial: "warn", Paid: "ok", Overdue: "bad", Void: "mute" };
const FILTERS: (InvStatus | "All")[] = ["All", "Draft", "Sent", "Partial", "Paid", "Overdue", "Void"];

export default function InvoicesPage() {
  const [invoices, setInvoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [settings, setSettings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<InvStatus | "All">("All");
  const [editor, setEditor] = useState<{ id: string | null; draft: DocDraft } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [payId, setPayId] = useState<string | null>(null);
  const [pay, setPay] = useState({ date: today(), amount: "", method: METHODS[0] });
  const [showSettings, setShowSettings] = useState(false);

  const day = today();
  const name = (id: string) => {
    const c = customers.find((x) => x.id === id);
    return c ? c.company || c.name : "(deleted customer)";
  };
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return invoices
      .map((i) => ({ i, status: invStatus(i, day) }))
      .filter(({ i, status }) => (filter === "All" || status === filter) && (!t || `${i.id} ${name(i.customer)}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.i.issued < b.i.issued ? 1 : -1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, customers, q, filter, day]);

  const stats = useMemo(() => {
    const month = day.slice(0, 7);
    let out = 0, late = 0, billed = 0, collected = 0;
    for (const i of invoices) {
      const st = invStatus(i, day);
      if (st !== "Draft" && st !== "Void") {
        out += Math.max(0, invBalance(i));
        if (st === "Overdue") late += Math.max(0, invBalance(i));
        if (i.issued.startsWith(month)) billed += invTotal(i);
      }
      if (i.state !== "Void") collected += i.payments.filter((p) => p.date.startsWith(month)).reduce((s, p) => s + p.amount, 0);
    }
    return { out, late, billed, collected };
  }, [invoices, day]);

  const newDraft = (): DocDraft => ({
    customer: "", issued: day, end: addDays(day, settings.termsDays), lines: [], discount: 0, taxRate: settings.taxRate, notes: "",
  });

  const saveDoc = (d: DocDraft, send: boolean) => {
    if (!editor) return;
    if (editor.id) {
      setInvoices((p) => p.map((i) => (i.id === editor.id ? { ...i, customer: d.customer, issued: d.issued, due: d.end, lines: d.lines, discount: d.discount, taxRate: d.taxRate, notes: d.notes, state: send ? "Sent" : i.state } : i)));
      logActivity("Sales", `${editor.id} updated${send ? " and sent" : ""}`);
    } else {
      const id = nextNo("INV", invoices.map((i) => i.id));
      setInvoices((p) => [...p, { id, customer: d.customer, issued: d.issued, due: d.end, lines: d.lines, discount: d.discount, taxRate: d.taxRate, notes: d.notes, state: send ? "Sent" : "Draft", payments: [] }]);
      logActivity("Sales", `${id} created${send ? " and sent" : " as draft"}`);
    }
    setEditor(null);
  };

  const send = (i: Invoice) => {
    setInvoices((p) => p.map((x) => (x.id === i.id ? { ...x, state: "Sent" } : x)));
    logActivity("Sales", `${i.id} marked sent`);
  };

  const voidInv = (i: Invoice) => {
    if (!window.confirm(`Void ${i.id}? This cannot be undone.`)) return;
    setInvoices((p) => p.map((x) => (x.id === i.id ? { ...x, state: "Void" } : x)));
    logActivity("Sales", `${i.id} voided`);
  };

  const removeInv = (i: Invoice) => {
    if (!window.confirm(`Delete draft ${i.id}?`)) return;
    setInvoices((p) => p.filter((x) => x.id !== i.id));
    logActivity("Sales", `${i.id} draft deleted`);
  };

  const target = payId ? invoices.find((i) => i.id === payId) : undefined;
  const bal = target ? invBalance(target) : 0;
  const amt = Number(pay.amount);
  const payOk = amt > 0 && amt <= bal + 0.004;

  const savePayment = () => {
    if (!target || !payOk) return;
    setInvoices((p) => p.map((i) => (i.id === target.id ? { ...i, payments: [...i.payments, { date: pay.date, amount: round2(amt), method: pay.method }] } : i)));
    logActivity("Sales", `${target.id}: payment ${m(round2(amt))} (${pay.method})`);
    setPayId(null);
  };

  const view = viewId ? invoices.find((i) => i.id === viewId) : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Invoices"
        desc="Sales invoices with items, discount, tax, payments and automatic overdue status."
        right={
          <div className="flex gap-2">
            <button className={btnGhost} onClick={() => setShowSettings(true)}>Settings</button>
            <button className={btnPrimary} onClick={() => setEditor({ id: null, draft: newDraft() })}>+ New invoice</button>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Outstanding" value={m(stats.out)} />
        <Stat label="Overdue" value={m(stats.late)} />
        <Stat label="Invoiced this month" value={m(stats.billed)} />
        <Stat label="Collected this month" value={m(stats.collected)} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search number or customer..." value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Invoice</th><th className={th}>Customer</th><th className={th}>Due</th><th className={th}>Total</th>
              <th className={th}>Balance</th><th className={th}>Status</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ i, status }) => (
              <tr key={i.id}>
                <td className={`${td} font-bold text-[#00682A]`}>{i.id}<div className="text-xs font-normal text-[#4B6355]">{i.issued}</div></td>
                <td className={td}>{name(i.customer)}</td>
                <td className={td}>
                  {i.due}
                  {status === "Overdue" && <div className="text-xs font-bold text-red-700">{daysBetween(i.due, day)} days late</div>}
                </td>
                <td className={td}>{m(invTotal(i))}</td>
                <td className={`${td} font-semibold`}>{status === "Draft" || status === "Void" ? "-" : m(Math.max(0, invBalance(i)))}</td>
                <td className={td}><Badge kind={KIND[status]}>{status}</Badge></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1.5">
                    <button className={btnGhost} onClick={() => setViewId(i.id)}>View</button>
                    {status === "Draft" && (
                      <>
                        <button className={btnGhost} onClick={() => setEditor({ id: i.id, draft: { customer: i.customer, issued: i.issued, end: i.due, lines: i.lines, discount: i.discount, taxRate: i.taxRate, notes: i.notes } })}>Edit</button>
                        <button className={btnGhost} onClick={() => send(i)}>Send</button>
                        <button className={btnGhost} onClick={() => removeInv(i)}>Delete</button>
                      </>
                    )}
                    {(status === "Sent" || status === "Partial" || status === "Overdue") && (
                      <button className={btnGhost} onClick={() => { setPay({ date: day, amount: String(invBalance(i)), method: METHODS[0] }); setPayId(i.id); }}>Record payment</button>
                    )}
                    {(status === "Sent" || status === "Overdue") && invPaid(i) === 0 && <button className={btnGhost} onClick={() => voidInv(i)}>Void</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No invoices found." />}
      </div>

      {editor && <DocEditor kind="invoice" customers={customers} settings={settings} initial={editor.draft} onClose={() => setEditor(null)} onSave={saveDoc} />}

      {view && (
        <DocView
          doc={{ title: "INVOICE", no: view.id, status: invStatus(view, day), issued: view.issued, endLabel: "Due", end: view.due, lines: view.lines, discount: view.discount, taxRate: view.taxRate, notes: view.notes, payments: view.payments }}
          customer={customers.find((c) => c.id === view.customer)}
          settings={settings}
          onClose={() => setViewId(null)}
        />
      )}

      {target && (
        <Modal title={`Record payment - ${target.id}`} onClose={() => setPayId(null)}>
          <p className="mb-3 text-sm text-[#4B6355]">Balance due: <b>{m(bal)}</b></p>
          <Field label="Date"><input className={inputCls} type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
          <Field label="Amount"><input className={inputCls} type="number" min="0" step="any" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
          <Field label="Method">
            <select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
              {METHODS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          {amt > bal + 0.004 && <p className="mb-2 text-xs font-bold text-red-700">The payment cannot be more than the balance due.</p>}
          <button className={btnPrimary} onClick={savePayment} disabled={!payOk}>Save payment</button>
        </Modal>
      )}

      {showSettings && <SettingsModal value={settings} onClose={() => setShowSettings(false)} onSave={(s) => { setSettings(s); setShowSettings(false); logActivity("Sales", "Sales settings updated"); }} />}
    </main>
  );
}
