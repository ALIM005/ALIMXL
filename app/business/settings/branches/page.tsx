"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import { BR_KEY, USR_KEY, seedBranches, seedUsers } from "../data";
import type { BUser, Branch } from "../data";

const blank = { name: "", code: "", address: "", phone: "", manager: "" };

export default function BranchesPage() {
  const [branches, setBranches] = useStore<Branch[]>(BR_KEY, seedBranches);
  const [users] = useStore<BUser[]>(USR_KEY, seedUsers);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const members = (id: string) => users.filter((u) => u.branch === id && u.status !== "Disabled").length;

  const open = (b?: Branch) => {
    setForm(b ? { name: b.name, code: b.code, address: b.address, phone: b.phone, manager: b.manager } : blank);
    setEditing(b ? b.id : "new");
  };

  const save = () => {
    const code = form.code.trim().toUpperCase();
    if (!form.name.trim() || !code) return window.alert("Enter a branch name and a short code.");
    if (branches.some((b) => b.id !== editing && (b.code === code || b.name.toLowerCase() === form.name.trim().toLowerCase()))) return window.alert("Another branch has this name or code.");
    const data = { name: form.name.trim(), code, address: form.address.trim(), phone: form.phone.trim(), manager: form.manager.trim() };
    if (editing === "new") setBranches((p) => [...p, { id: nextId("BR", p.map((x) => x.id)), head: false, active: true, ...data }]);
    else setBranches((p) => p.map((x) => (x.id === editing ? { ...x, ...data } : x)));
    logActivity("Settings", `Branch saved: ${data.name}`);
    setEditing(null);
  };

  const makeHead = (b: Branch) => {
    if (!b.active) return window.alert("Activate the branch first.");
    setBranches((p) => p.map((x) => ({ ...x, head: x.id === b.id })));
    logActivity("Settings", `Head office is now ${b.name}`);
  };

  const toggle = (b: Branch) => {
    if (b.head) return window.alert("The head office cannot be deactivated. Make another branch the head office first.");
    if (b.active && members(b.id) > 0) return window.alert("People are still assigned to this branch. Move them first.");
    setBranches((p) => p.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x)));
  };

  const remove = (b: Branch) => {
    if (b.head) return window.alert("The head office cannot be deleted.");
    if (users.some((u) => u.branch === b.id)) return window.alert("Users are linked to this branch. Move or remove them first.");
    if (window.confirm(`Delete ${b.name}?`)) setBranches((p) => p.filter((x) => x.id !== b.id));
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead title="Branches" desc="Your offices, shops and stores. Exactly one is the head office. A branch with people assigned cannot be switched off." right={<button className={btnPrimary} onClick={() => open()}>+ New branch</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3"><Stat label="Branches" value={branches.length} /><Stat label="Active" value={branches.filter((b) => b.active).length} /><Stat label="People assigned" value={users.filter((u) => u.branch && u.status !== "Disabled").length} /></div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Branch</th><th className={th}>Manager</th><th className={`${th} text-right`}>People</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {branches.map((b) => (
              <tr key={b.id}>
                <td className={td}><div className="font-semibold">{b.name} <span className="text-xs text-[#4B6355]">({b.code})</span></div><div className="text-xs text-[#4B6355]">{b.address || "no address"}{b.phone ? ` - ${b.phone}` : ""}</div></td>
                <td className={td}>{b.manager || "-"}</td>
                <td className={`${td} text-right`}>{members(b.id)}</td>
                <td className={td}>{b.head && <Badge kind="ok">Head office</Badge>} {!b.active && <Badge kind="mute">Inactive</Badge>}</td>
                <td className={td}><div className="flex flex-wrap gap-2"><button className={btnGhost} onClick={() => open(b)}>Edit</button>{!b.head && <button className={btnGhost} onClick={() => makeHead(b)}>Make head office</button>}<button className={btnGhost} onClick={() => toggle(b)}>{b.active ? "Deactivate" : "Activate"}</button><button className={btnGhost} onClick={() => remove(b)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {branches.length === 0 && <Empty text="No branches." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Branches are a directory today. Sales, stock and accounting records are not split by branch.</p>

      {editing && (
        <Modal title={editing === "new" ? "New branch" : "Edit branch"} onClose={() => setEditing(null)}>
          <div className="grid grid-cols-2 gap-3"><Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Short code"><input className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field></div>
          <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field><Field label="Manager"><input className={inputCls} value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} /></Field></div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
