"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnGhost, btnPrimary, inputCls, useStore } from "../../production/ui";
import { SET_KEY, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { BIZ_KEY, MONTHS, seedProfile, validEmail } from "../data";
import type { Profile } from "../data";

export default function CompanyPage() {
  const [settings, setSettings] = useStore<Settings>(SET_KEY, seedSettings);
  const [profile, setProfile] = useStore<Profile>(BIZ_KEY, seedProfile);
  const [f, setF] = useState({ company: settings.company, address: settings.address, taxNo: settings.taxNo, ...profile });
  const [saved, setSaved] = useState(false);
  const dirty = f.company !== settings.company || f.address !== settings.address || f.taxNo !== settings.taxNo || (Object.keys(profile) as (keyof Profile)[]).some((k) => f[k] !== profile[k]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setSaved(false);
  };

  const save = () => {
    if (!f.company.trim()) return window.alert("Enter the company name. It appears on invoices, payslips and reports.");
    if (f.email.trim() && !validEmail(f.email)) return window.alert("The email address looks wrong.");
    if (f.website.trim() && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/.test(f.website.trim())) return window.alert("The website address looks wrong.");
    setSettings((s) => ({ ...s, company: f.company.trim(), address: f.address.trim(), taxNo: f.taxNo.trim() }));
    setProfile({ legalName: f.legalName.trim(), tin: f.tin.trim(), tradeLicense: f.tradeLicense.trim(), phone: f.phone.trim(), email: f.email.trim(), website: f.website.trim(), fiscalStart: f.fiscalStart });
    logActivity("Settings", `Company profile saved: ${f.company.trim()}`);
    setSaved(true);
  };

  const reset = () => {
    setF({ company: settings.company, address: settings.address, taxNo: settings.taxNo, ...profile });
    setSaved(false);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead title="Company Profile" desc="The name, address and tax number below are used by Sales documents, payslips and reports across the business." />
      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Company name (shown on documents)"><input className={inputCls} value={f.company} onChange={(e) => set("company", e.target.value)} /></Field>
          <Field label="Legal name (if different)"><input className={inputCls} value={f.legalName} onChange={(e) => set("legalName", e.target.value)} /></Field>
        </div>
        <Field label="Address"><textarea rows={2} className={inputCls} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Tax registration (BIN or VAT no.)"><input className={inputCls} value={f.taxNo} onChange={(e) => set("taxNo", e.target.value)} /></Field>
          <Field label="TIN"><input className={inputCls} value={f.tin} onChange={(e) => set("tin", e.target.value)} /></Field>
          <Field label="Trade licence no."><input className={inputCls} value={f.tradeLicense} onChange={(e) => set("tradeLicense", e.target.value)} /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Email"><input className={inputCls} value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Website"><input className={inputCls} value={f.website} onChange={(e) => set("website", e.target.value)} /></Field>
        </div>
        <Field label="Financial year starts in"><select className={`${inputCls} max-w-xs`} value={f.fiscalStart} onChange={(e) => set("fiscalStart", parseInt(e.target.value, 10))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></Field>
        <div className="flex flex-wrap items-center gap-3">
          <button className={btnPrimary} onClick={save} disabled={!dirty}>Save profile</button>
          <button className={btnGhost} onClick={reset} disabled={!dirty}>Discard changes</button>
          {dirty && <span className="text-sm font-semibold text-amber-700">Unsaved changes</span>}
          {saved && !dirty && <span className="text-sm font-semibold text-[#00682A]">Saved.</span>}
        </div>
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Company name, address and tax number are read by the other modules today. Phone, email, website, licence and the financial year start are stored here for your records and future documents.</p>
    </main>
  );
}
