"use client";

import { Modal, btnPrimary } from "../production/ui";
import { money, totals } from "./data";
import type { Customer, Line, Payment, Settings } from "./data";

export interface DocViewData {
  title: "INVOICE" | "QUOTATION";
  no: string;
  status: string;
  issued: string;
  endLabel: string;
  end: string;
  lines: Line[];
  discount: number;
  taxRate: number;
  notes: string;
  payments?: Payment[];
}

export default function DocView({ doc, customer, settings, onClose }: { doc: DocViewData; customer?: Customer; settings: Settings; onClose: () => void }) {
  const t = totals(doc.lines, doc.discount, doc.taxRate);
  const paid = (doc.payments ?? []).reduce((s, p) => s + p.amount, 0);
  const m = (n: number) => money(settings.currency, n);

  return (
    <Modal title={`${doc.title} ${doc.no}`} onClose={onClose} wide>
      <style>{`@media print { body * { visibility: hidden !important; } #alimxl-print, #alimxl-print * { visibility: visible !important; } #alimxl-print { position: absolute; left: 0; top: 0; width: 100%; padding: 24px; background: #fff; } }`}</style>
      <div id="alimxl-print" className="text-[#0B2E17]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CFE5D5] pb-4">
          <div>
            <div className="text-xl font-black">{settings.company || "Your company"}</div>
            {settings.address && <div className="mt-1 whitespace-pre-line text-sm text-[#4B6355]">{settings.address}</div>}
            {settings.taxNo && <div className="mt-1 text-sm text-[#4B6355]">Tax no: {settings.taxNo}</div>}
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-[#00682A]">{doc.title}</div>
            <div className="text-sm font-bold">{doc.no}</div>
            <div className="text-xs text-[#4B6355]">Status: {doc.status}</div>
          </div>
        </div>

        <div className="grid gap-4 py-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#4B6355]">Bill to</div>
            <div className="font-bold">{customer ? customer.company || customer.name : "-"}</div>
            {customer?.company && <div>{customer.name}</div>}
            {customer?.address && <div className="whitespace-pre-line">{customer.address}</div>}
            {customer?.email && <div>{customer.email}</div>}
            {customer?.taxNo && <div>Tax no: {customer.taxNo}</div>}
          </div>
          <div className="sm:text-right">
            <div>Issued: <b>{doc.issued}</b></div>
            <div>{doc.endLabel}: <b>{doc.end}</b></div>
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#CFE5D5] text-left text-xs uppercase tracking-wider text-[#4B6355]">
              <th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit price</th><th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {doc.lines.map((l, i) => (
              <tr key={i}>
                <td className="py-2">{l.desc}</td>
                <td className="py-2 text-right">{l.qty}</td>
                <td className="py-2 text-right">{m(l.price)}</td>
                <td className="py-2 text-right">{m(l.qty * l.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{m(t.subtotal)}</span></div>
          {t.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>- {m(t.discount)}</span></div>}
          <div className="flex justify-between"><span>Tax ({doc.taxRate}%)</span><span>{m(t.tax)}</span></div>
          <div className="flex justify-between border-t border-[#BFDDC8] pt-1 text-base font-black"><span>Total</span><span>{m(t.total)}</span></div>
          {doc.payments && (
            <>
              <div className="flex justify-between"><span>Paid</span><span>{m(paid)}</span></div>
              <div className="flex justify-between font-black"><span>Balance due</span><span>{m(Math.round((t.total - paid) * 100) / 100)}</span></div>
            </>
          )}
        </div>

        {doc.payments && doc.payments.length > 0 && (
          <div className="mt-4 text-xs text-[#4B6355]">
            <div className="mb-1 font-bold uppercase tracking-wider">Payments received</div>
            {doc.payments.map((p, i) => (
              <div key={i}>{p.date} - {p.method} - {m(p.amount)}</div>
            ))}
          </div>
        )}
        {doc.notes && <div className="mt-4 whitespace-pre-line border-t border-[#E3F4E8] pt-3 text-sm text-[#35523F]">{doc.notes}</div>}
      </div>
      <button className={`${btnPrimary} mt-4`} onClick={() => window.print()}>Print / Save as PDF</button>
    </Modal>
  );
}
