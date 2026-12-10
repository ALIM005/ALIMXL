"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnPrimary, inputCls, useStore } from "../../production/ui";
import { CCFG_KEY, seedConfig } from "../data";
import type { CommConfig } from "../data";

export default function CommSettingsPage() {
  const [cfg, setCfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const [f, setF] = useState({ countryCode: cfg.countryCode, quietFrom: cfg.quietFrom, quietTo: cfg.quietTo, cost: String(cfg.costPerSegment), signature: cfg.signature });
  const [saved, setSaved] = useState(false);

  const save = () => {
    const cc = f.countryCode.replace(/\D/g, "");
    const cost = parseFloat(f.cost);
    if (!cc || cc.length > 4 || !(cost >= 0)) {
      window.alert("Enter a country code (digits only, for example 880) and a valid cost.");
      return;
    }
    setCfg({ countryCode: cc, quietFrom: f.quietFrom, quietTo: f.quietTo, costPerSegment: cost, signature: f.signature.trim() });
    logActivity("Communication", "Communication settings updated");
    setSaved(true);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-5">
      <PageHead title="Communication Settings" desc="Defaults used when numbers are written without a country code, and sending rules." />
      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Default country code (digits, for example 880 for Bangladesh)"><input className={inputCls} value={f.countryCode} onChange={(e) => setF({ ...f, countryCode: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quiet hours start"><input type="time" className={inputCls} value={f.quietFrom} onChange={(e) => setF({ ...f, quietFrom: e.target.value })} /></Field>
          <Field label="Quiet hours end"><input type="time" className={inputCls} value={f.quietTo} onChange={(e) => setF({ ...f, quietTo: e.target.value })} /></Field>
        </div>
        <Field label="Cost of one SMS part (for estimates)"><input type="number" min="0" step="0.01" className={inputCls} value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
        <Field label="Signature added to messages (optional)"><input className={inputCls} value={f.signature} onChange={(e) => setF({ ...f, signature: e.target.value })} /></Field>
        <div className="flex items-center gap-3"><button className={btnPrimary} onClick={save}>Save settings</button>{saved && <span className="text-sm font-semibold text-[#00682A]">Saved.</span>}</div>
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Quiet hours only warn you before sending. Check the consent and marketing-message rules of the countries you send to.</p>
    </main>
  );
}
