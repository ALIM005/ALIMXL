"use client";

import { useRef, useState } from "react";
import { logActivity } from "../../support/activity";
import { Field, PageHead, btnGhost, btnPrimary, today, useStore } from "../../production/ui";
import { SET_KEY, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ROLES_KEY, seedRoles } from "../../security/lib";
import type { Role } from "../../security/lib";
import { BIZ_KEY, BR_KEY, TAX_KEY, USR_KEY, parseBundle, seedBranches, seedProfile, seedTaxCodes, seedUsers } from "../data";
import type { Bundle, BUser, Branch, Profile, TaxCode } from "../data";

export default function BackupPage() {
  const [settings, setSettings] = useStore<Settings>(SET_KEY, seedSettings);
  const [profile, setProfile] = useStore<Profile>(BIZ_KEY, seedProfile);
  const [branches, setBranches] = useStore<Branch[]>(BR_KEY, seedBranches);
  const [users, setUsers] = useStore<BUser[]>(USR_KEY, seedUsers);
  const [codes, setCodes] = useStore<TaxCode[]>(TAX_KEY, seedTaxCodes);
  const [roles] = useStore<Role[]>(ROLES_KEY, seedRoles);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const exportFile = () => {
    const bundle: Bundle = { app: "alimxl-business-settings", version: 1, exportedAt: new Date().toISOString(), settings, profile, branches, users, taxCodes: codes };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `business-settings-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    logActivity("Settings", "Business settings exported");
    setMsg({ ok: true, text: "Settings file downloaded." });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_000_000) {
      setMsg({ ok: false, text: "The file is too large to be a settings file." });
      return;
    }
    const res = parseBundle(await file.text());
    if (fileRef.current) fileRef.current.value = "";
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    const b = res.data;
    const unknown = b.users.filter((u) => !roles.some((r) => r.id === u.role)).length;
    const ok = window.confirm(`Replace the current company settings with this file?\n\nCompany: ${b.settings.company || "(blank)"}\nBranches: ${b.branches.length}\nUsers: ${b.users.length}${unknown ? ` (${unknown} with a role that does not exist here)` : ""}\nTax codes: ${b.taxCodes.length}\n\nThis cannot be undone.`);
    if (!ok) return;
    setSettings(b.settings);
    setProfile(b.profile);
    setBranches(b.branches);
    setUsers(b.users);
    setCodes(b.taxCodes);
    logActivity("Settings", `Business settings imported (${b.settings.company || "no company name"})`);
    setMsg({ ok: true, text: "Settings imported." });
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-5">
      <PageHead title="Export and Import" desc="Move your company settings to another browser or keep a copy. The file holds the company profile, tax and currency, branches, users and tax codes." />
      <div className="mb-4 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <p className="mb-3 text-sm text-[#0B2E17]">Download everything on this page group as one file.</p>
        <button className={btnPrimary} onClick={exportFile}>Download settings file</button>
      </div>
      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Import a settings file (replaces the current settings)"><input ref={fileRef} type="file" accept="application/json,.json" className="block w-full text-sm" onChange={(e) => void onFile(e.target.files?.[0])} /></Field>
        <button className={btnGhost} onClick={() => fileRef.current?.click()}>Choose file</button>
      </div>
      {msg && <p className={`mt-4 rounded-xl border p-3 text-sm font-semibold ${msg.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{msg.text}</p>}
      <p className="mt-4 text-xs text-[#4B6355]">This does not include sales, stock or accounting records. Use Security backup for the full data of this browser.</p>
    </main>
  );
}
