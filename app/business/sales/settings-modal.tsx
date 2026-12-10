"use client";

import { useState } from "react";
import { Field, Modal, btnPrimary, inputCls } from "../production/ui";
import { CURRENCIES } from "./data";
import type { Settings } from "./data";

export default function SettingsModal({ value, onClose, onSave }: { value: Settings; onClose: () => void; onSave: (s: Settings) => void }) {
  const [s, setS] = useState({
    currency: value.currency,
    taxRate: String(value.taxRate),
    termsDays: String(value.termsDays),
    company: value.company,
    address: value.address,
    taxNo: value.taxNo,
  });

  const save = () =>
    onSave({
      currency: s.currency,
      taxRate: Math.max(0, Number(s.taxRate) || 0),
      termsDays: Math.max(0, Math.round(Number(s.termsDays) || 0)),
      company: s.company.trim(),
      address: s.address.trim(),
      taxNo: s.taxNo.trim(),
    });

  return (
    <Modal title="Sales settings" onClose={onClose}>
      <Field label="Company name (shown on documents)"><input className={inputCls} value={s.company} onChange={(e) => setS({ ...s, company: e.target.value })} /></Field>
      <Field label="Address"><textarea className={`${inputCls} min-h-[70px]`} value={s.address} onChange={(e) => setS({ ...s, address: e.target.value })} /></Field>
      <Field label="Tax / VAT registration number"><input className={inputCls} value={s.taxNo} onChange={(e) => setS({ ...s, taxNo: e.target.value })} /></Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Currency">
          <select className={inputCls} value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Default tax %"><input className={inputCls} type="number" min="0" step="any" value={s.taxRate} onChange={(e) => setS({ ...s, taxRate: e.target.value })} /></Field>
        <Field label="Payment terms (days)"><input className={inputCls} type="number" min="0" value={s.termsDays} onChange={(e) => setS({ ...s, termsDays: e.target.value })} /></Field>
      </div>
      <button className={btnPrimary} onClick={save}>Save settings</button>
    </Modal>
  );
}
