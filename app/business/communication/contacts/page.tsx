"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import { CUS_KEY, seedCustomers } from "../../sales/data";
import type { Customer } from "../../sales/data";
import { SUP_KEY, seedSuppliers } from "../../purchase/data";
import type { Supplier } from "../../purchase/data";
import { CCFG_KEY, MAN_KEY, PREF_KEY, buildContacts, seedConfig, seedManual, seedPrefs } from "../data";
import type { CommConfig, Contact, Manual, Pref } from "../data";

export default function ContactsPage() {
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [manual, setManual] = useStore<Manual[]>(MAN_KEY, seedManual);
  const [prefs, setPrefs] = useStore<Pref[]>(PREF_KEY, seedPrefs);
  const [cfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const [kind, setKind] = useState("All");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Contact | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", note: "", optOut: false });
  const [adding, setAdding] = useState(false);

  const contacts = useMemo(() => buildContacts(customers, suppliers, manual, prefs, cfg.countryCode), [customers, suppliers, manual, prefs, cfg.countryCode]);
  const rows = contacts.filter((c) => (kind === "All" || c.kind === kind) && (!q.trim() || `${c.name} ${c.sub} ${c.phone} ${c.email}`.toLowerCase().includes(q.trim().toLowerCase())));

  const openEdit = (c: Contact) => {
    setForm({ name: c.name, phone: c.phone, email: c.email, note: c.sub, optOut: c.optOut });
    setEdit(c);
  };

  const setPref = (key: string, change: Partial<Pref>) => setPrefs((p) => (p.some((x) => x.key === key) ? p.map((x) => (x.key === key ? { ...x, ...change } : x)) : [...p, { key, phone: "", email: "", optOut: false, ...change }]));

  const saveEdit = () => {
    if (!edit) return;
    if (edit.kind === "Other") {
      const id = edit.key.slice(4);
      setManual((p) => p.map((x) => (x.id === id ? { ...x, name: form.name.trim() || x.name, phone: form.phone.trim(), email: form.email.trim(), note: form.note.trim() } : x)));
      setPref(edit.key, { optOut: form.optOut });
    } else {
      setPref(edit.key, { phone: form.phone.trim(), email: form.email.trim(), optOut: form.optOut });
    }
    logActivity("Communication", `Contact updated: ${edit.name}`);
    setEdit(null);
  };

  const addManual = () => {
    if (!form.name.trim() || (!form.phone.trim() && !form.email.trim())) {
      window.alert("Enter a name and a phone number or email.");
      return;
    }
    setManual((p) => [...p, { id: nextId("MC", p.map((x) => x.id)), name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), note: form.note.trim() }]);
    logActivity("Communication", `Contact added: ${form.name.trim()}`);
    setAdding(false);
  };

  const removeManual = (c: Contact) => {
    if (window.confirm(`Delete ${c.name}?`)) setManual((p) => p.filter((x) => x.id !== c.key.slice(4)));
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Contacts" desc="Customers, suppliers and other contacts in one list, with consent. Fix a number here without changing the original record." right={<button className={btnPrimary} onClick={() => { setForm({ name: "", phone: "", email: "", note: "", optOut: false }); setAdding(true); }}>+ Other contact</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Contacts" value={contacts.length} />
        <Stat label="With valid phone" value={contacts.filter((c) => c.e164).length} />
        <Stat label="Without phone" value={contacts.filter((c) => !c.e164).length} />
        <Stat label="Do not contact" value={contacts.filter((c) => c.optOut).length} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
        {["All", "Customer", "Supplier", "Other"].map((k) => <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{k}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Contact</th><th className={th}>Phone (international)</th><th className={th}>Email</th><th className={th}>Consent</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((c) => (
              <tr key={c.key}>
                <td className={td}><div className="font-semibold">{c.name}</div><div className="text-xs text-[#4B6355]">{c.kind}{c.sub ? ` - ${c.sub}` : ""}</div></td>
                <td className={td}>{c.e164 || (c.phone ? <Badge kind="bad">invalid: {c.phone}</Badge> : <span className="text-[#4B6355]">-</span>)}</td>
                <td className={td}>{c.email || "-"}</td>
                <td className={td}>{c.optOut ? <Badge kind="bad">Do not contact</Badge> : <Badge kind="ok">OK to contact</Badge>}</td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => openEdit(c)}>Edit</button>{c.kind === "Other" && <button className={btnGhost} onClick={() => removeManual(c)}>Delete</button>}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No contacts." />}
      </div>

      {(edit || adding) && (
        <Modal title={adding ? "New contact" : `Edit ${edit?.name}`} onClose={() => { setEdit(null); setAdding(false); }}>
          {(adding || edit?.kind === "Other") && <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>}
          <Field label="Phone (with or without country code)"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          {(adding || edit?.kind === "Other") && <Field label="Note"><input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>}
          {!adding && <label className="mb-4 flex items-center gap-2 text-sm text-[#0B2E17]"><input type="checkbox" checked={form.optOut} onChange={(e) => setForm({ ...form, optOut: e.target.checked })} /> Do not contact (opted out)</label>}
          {edit && edit.kind !== "Other" && <p className="mb-3 text-xs text-[#4B6355]">Phone and email here replace the value in Sales or Purchase only for messages. The original record is not changed.</p>}
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => { setEdit(null); setAdding(false); }}>Cancel</button><button className={btnPrimary} onClick={adding ? addManual : saveEdit}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
