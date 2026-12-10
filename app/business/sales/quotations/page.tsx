"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, PageHead, Stat, btnGhost, btnPrimary, td, th, tableWrap, today, useStore, inputCls } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { CUS_KEY, INV_KEY, QT_KEY, SET_KEY, addDays, money, nextNo, seedCustomers, seedInvoices, seedSettings, totals } from "../data";
import type { Customer, Invoice, Quote, Settings } from "../data";
import DocEditor from "../doc-editor";
import type { DocDraft } from "../doc-editor";
import DocView from "../doc-view";

type Shown = Quote["state"] | "Expired";
const KIND: Record<Shown, Kind> = { Draft: "mute", Sent: "info", Accepted: "ok", Rejected: "bad", Expired: "warn" };
const FILTERS: (Shown | "All")[] = ["All", "Draft", "Sent", "Accepted", "Rejected", "Expired"];

const seedQuotes = (): Quote[] => [];

export default function QuotationsPage() {
  const [quotes, setQuotes] = useStore<Quote[]>(QT_KEY, seedQuotes);
  const [invoices, setInvoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Shown | "All">("All");
  const [editor, setEditor] = useState<{ id: string | null; draft: DocDraft } | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);

  const day = today();
  const m = (n: number) => money(settings.currency, n);
  const name = (id: string) => {
    const c = customers.find((x) => x.id === id);
    return c ? c.company || c.name : "(deleted customer)";
  };
  const shownState = (x: Quote): Shown => (x.state === "Sent" && x.valid < day ? "Expired" : x.state);
  const total = (x: Quote) => totals(x.lines, x.discount, x.taxRate).total;

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return quotes
      .map((x) => ({ x, st: shownState(x) }))
      .filter(({ x, st }) => (filter === "All" || st === filter) && (!t || `${x.id} ${name(x.customer)}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.x.issued < b.x.issued ? 1 : -1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotes, customers, q, filter, day]);

  const stats = useMemo(() => {
    const open = quotes.filter((x) => x.state === "Draft" || (x.state === "Sent" && x.valid >= day));
    const won = quotes.filter((x) => x.state === "Accepted").length;
    const lost = quotes.filter((x) => x.state === "Rejected").length;
    return {
      open: open.length,
      value: open.reduce((s, x) => s + total(x), 0),
      won,
      rate: won + lost > 0 ? `${Math.round((won / (won + lost)) * 100)}%` : "-",
    };
  }, [quotes, day]);

  const newDraft = (): DocDraft => ({ customer: "", issued: day, end: addDays(day, 30), lines: [], discount: 0, taxRate: settings.taxRate, notes: "" });

  const saveDoc = (d: DocDraft, send: boolean) => {
    if (!editor) return;
    if (editor.id) {
      setQuotes((p) => p.map((x) => (x.id === editor.id ? { ...x, customer: d.customer, issued: d.issued, valid: d.end, lines: d.lines, discount: d.discount, taxRate: d.taxRate, notes: d.notes, state: send ? "Sent" : x.state } : x)));
      logActivity("Sales", `${editor.id} updated${send ? " and sent" : ""}`);
    } else {
      const id = nextNo("QT", quotes.map((x) => x.id));
      setQuotes((p) => [...p, { id, customer: d.customer, issued: d.issued, valid: d.end, lines: d.lines, discount: d.discount, taxRate: d.taxRate, notes: d.notes, state: send ? "Sent" : "Draft" }]);
      logActivity("Sales", `${id} created${send ? " and sent" : " as draft"}`);
    }
    setEditor(null);
  };

  const setState = (x: Quote, state: Quote["state"]) => {
    setQuotes((p) => p.map((y) => (y.id === x.id ? { ...y, state } : y)));
    logActivity("Sales", `${x.id} ${state.toLowerCase()}`);
  };

  const convert = (x: Quote) => {
    const id = nextNo("INV", invoices.map((i) => i.id));
    setInvoices((p) => [...p, { id, customer: x.customer, issued: day, due: addDays(day, settings.termsDays), lines: x.lines, discount: x.discount, taxRate: x.taxRate, notes: x.notes, state: "Draft", payments: [], quote: x.id }]);
    setQuotes((p) => p.map((y) => (y.id === x.id ? { ...y, invoice: id } : y)));
    logActivity("Sales", `${x.id} converted to draft invoice ${id}`);
    window.alert(`Draft invoice ${id} created. Open Invoices to review and send it.`);
  };

  const remove = (x: Quote) => {
    if (!window.confirm(`Delete ${x.id}?`)) return;
    setQuotes((p) => p.filter((y) => y.id !== x.id));
    logActivity("Sales", `${x.id} deleted`);
  };

  const view = viewId ? quotes.find((x) => x.id === viewId) : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Quotations"
        desc="Price proposals to customers. An accepted quotation converts into a draft invoice."
        right={<button className={btnPrimary} onClick={() => setEditor({ id: null, draft: newDraft() })}>+ New quotation</button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open quotations" value={stats.open} />
        <Stat label="Open value" value={m(stats.value)} />
        <Stat label="Accepted" value={stats.won} />
        <Stat label="Win rate" value={stats.rate} sub="accepted / (accepted + rejected)" />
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
            <tr><th className={th}>Quotation</th><th className={th}>Customer</th><th className={th}>Valid until</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ x, st }) => (
              <tr key={x.id}>
                <td className={`${td} font-bold text-[#00682A]`}>{x.id}<div className="text-xs font-normal text-[#4B6355]">{x.issued}</div></td>
                <td className={td}>{name(x.customer)}</td>
                <td className={td}>{x.valid}</td>
                <td className={td}>{m(total(x))}</td>
                <td className={td}>
                  <Badge kind={KIND[st]}>{st}</Badge>
                  {x.invoice && <div className="mt-1 text-xs text-[#4B6355]">Invoice {x.invoice}</div>}
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1.5">
                    <button className={btnGhost} onClick={() => setViewId(x.id)}>View</button>
                    {x.state === "Draft" && (
                      <>
                        <button className={btnGhost} onClick={() => setEditor({ id: x.id, draft: { customer: x.customer, issued: x.issued, end: x.valid, lines: x.lines, discount: x.discount, taxRate: x.taxRate, notes: x.notes } })}>Edit</button>
                        <button className={btnGhost} onClick={() => setState(x, "Sent")}>Send</button>
                      </>
                    )}
                    {x.state === "Sent" && (
                      <>
                        <button className={btnGhost} onClick={() => setState(x, "Accepted")}>Accepted</button>
                        <button className={btnGhost} onClick={() => setState(x, "Rejected")}>Rejected</button>
                      </>
                    )}
                    {x.state === "Accepted" && !x.invoice && <button className={btnGhost} onClick={() => convert(x)}>Convert to invoice</button>}
                    {(x.state === "Draft" || x.state === "Rejected") && <button className={btnGhost} onClick={() => remove(x)}>Delete</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No quotations yet. Create the first one." />}
      </div>

      {editor && <DocEditor kind="quote" customers={customers} settings={settings} initial={editor.draft} onClose={() => setEditor(null)} onSave={saveDoc} />}
      {view && (
        <DocView
          doc={{ title: "QUOTATION", no: view.id, status: shownState(view), issued: view.issued, endLabel: "Valid until", end: view.valid, lines: view.lines, discount: view.discount, taxRate: view.taxRate, notes: view.notes }}
          customer={customers.find((c) => c.id === view.customer)}
          settings={settings}
          onClose={() => setViewId(null)}
        />
      )}
    </main>
  );
}
