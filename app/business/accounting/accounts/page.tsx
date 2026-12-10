"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, td, th, tableWrap, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ACC_KEY, ENTRY_KEY, TYPES, balances, seedAccounts, seedEntries, sideBalance } from "../data";
import type { AccType, Account, Entry } from "../data";

const blank = { code: "", name: "", type: "Asset" as AccType };

export default function AccountsPage() {
  const [accounts, setAccounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const m = (n: number) => money(settings.currency, n);
  const bal = useMemo(() => balances(entries), [entries]);
  const used = useMemo(() => new Set(entries.flatMap((e) => e.lines.map((l) => l.account))), [entries]);

  const open = (a?: Account) => {
    setForm(a ? { code: a.code, name: a.name, type: a.type } : blank);
    setEditing(a ? a.code : "new");
  };

  const save = () => {
    const code = form.code.trim();
    if (!/^\d{3,6}$/.test(code) || !form.name.trim()) {
      window.alert("Code must be 3 to 6 digits and name is required.");
      return;
    }
    if (editing === "new" && accounts.some((a) => a.code === code)) {
      window.alert("This code already exists.");
      return;
    }
    if (editing === "new") {
      setAccounts((p) => [...p, { code, name: form.name.trim(), type: form.type, active: true }]);
      logActivity("Accounting", `New account: ${code} ${form.name.trim()}`);
    } else {
      const locked = used.has(editing as string);
      setAccounts((p) => p.map((a) => (a.code === editing ? { ...a, name: form.name.trim(), type: locked ? a.type : form.type } : a)));
      logActivity("Accounting", `Account updated: ${editing}`);
    }
    setEditing(null);
  };

  const toggle = (a: Account) => {
    setAccounts((p) => p.map((x) => (x.code === a.code ? { ...x, active: !x.active } : x)));
    logActivity("Accounting", `Account ${a.active ? "deactivated" : "activated"}: ${a.code}`);
  };

  const remove = (a: Account) => {
    if (used.has(a.code)) {
      window.alert("This account has journal entries. Deactivate it instead.");
      return;
    }
    if (window.confirm(`Delete account ${a.code} ${a.name}?`)) setAccounts((p) => p.filter((x) => x.code !== a.code));
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Chart of Accounts"
        desc="Every account in your books, grouped by type. Accounts with entries cannot be deleted or change type."
        right={<button className={btnPrimary} onClick={() => open()}>+ New account</button>}
      />
      {TYPES.map((type) => {
        const list = accounts.filter((a) => a.type === type).sort((a, b) => (a.code < b.code ? -1 : 1));
        return (
          <section key={type} className="mb-6">
            <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-[#4B6355]">{type}</h2>
            <div className={tableWrap}>
              <table className="w-full">
                <tbody className="divide-y divide-[#E3F4E8]">
                  {list.map((a) => {
                    const v = bal.get(a.code) ?? { debit: 0, credit: 0 };
                    return (
                      <tr key={a.code} className={a.active ? "" : "opacity-50"}>
                        <td className={`${td} w-24 font-bold text-[#00682A]`}>{a.code}</td>
                        <td className={td}>{a.name} {!a.active && <Badge kind="mute">Inactive</Badge>}</td>
                        <td className={`${td} text-right font-semibold`}>{m(sideBalance(a.type, v.debit, v.credit))}</td>
                        <td className={`${td} w-56`}>
                          <div className="flex gap-2">
                            <button className={btnGhost} onClick={() => open(a)}>Edit</button>
                            <button className={btnGhost} onClick={() => toggle(a)}>{a.active ? "Deactivate" : "Activate"}</button>
                            <button className={btnGhost} onClick={() => remove(a)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {list.length === 0 && <Empty text="No accounts of this type." />}
            </div>
          </section>
        );
      })}

      {editing && (
        <Modal title={editing === "new" ? "New account" : `Edit ${editing}`} onClose={() => setEditing(null)}>
          <Field label="Code (3 to 6 digits)"><input className={inputCls} disabled={editing !== "new"} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Type">
            <select className={inputCls} disabled={editing !== "new" && used.has(editing)} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as AccType })}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button>
            <button className={btnPrimary} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
