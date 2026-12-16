"use client";

import { useCallback, useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { ACTIONS, MODULES, ROLES_KEY, seedRoles } from "../../security/lib";
import type { Role } from "../../security/lib";
import { BR_KEY, USR_KEY, seedBranches, seedUsers, validEmail } from "../data";
import type { BUser, Branch, UserStatus } from "../data";

const SK: Record<UserStatus, Kind> = { Active: "ok", Invited: "warn", Disabled: "mute" };
const OWNER_ROLE = "R-1001";
const blank = { name: "", email: "", phone: "", role: OWNER_ROLE, branch: "", staff: "", status: "Active" as UserStatus, note: "" };

export default function UsersPage() {
  const [users, setUsers] = useStore<BUser[]>(USR_KEY, seedUsers);
  const [roles] = useStore<Role[]>(ROLES_KEY, seedRoles);
  const [branches] = useStore<Branch[]>(BR_KEY, seedBranches);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");
  const roleName = useCallback((id: string) => roles.find((r) => r.id === id)?.name ?? "Unknown role", [roles]);
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "-";
  const activeOwners = (list: BUser[]) => list.filter((u) => u.role === OWNER_ROLE && u.status === "Active");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return users.filter((u) => (filter === "All" || u.status === filter) && (!s || `${u.name} ${u.email} ${roleName(u.role)}`.toLowerCase().includes(s)));
  }, [users, filter, q, roleName]);

  const open = (u?: BUser) => {
    setForm(u ? { name: u.name, email: u.email, phone: u.phone, role: u.role, branch: u.branch, staff: u.staff, status: u.status, note: u.note } : { ...blank, branch: branches.find((b) => b.head)?.id ?? "", role: roles.find((r) => r.id !== OWNER_ROLE)?.id ?? OWNER_ROLE });
    setEditing(u ? u.id : "new");
  };

  const save = () => {
    if (!form.name.trim()) return window.alert("Enter the person's name.");
    if (!validEmail(form.email)) return window.alert("Enter a valid email address.");
    if (users.some((u) => u.id !== editing && u.email.toLowerCase() === form.email.trim().toLowerCase())) return window.alert("Another user has this email.");
    const next: BUser = { id: editing === "new" ? nextId("U", users.map((x) => x.id)) : (editing as string), name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), role: form.role, branch: form.branch, staff: form.staff, status: form.status, note: form.note.trim() };
    const after = editing === "new" ? [...users, next] : users.map((u) => (u.id === editing ? next : u));
    if (activeOwners(after).length === 0) return window.alert("At least one active user must keep the Owner role.");
    setUsers(after);
    logActivity("Settings", `User saved: ${next.name} (${roleName(next.role)}, ${next.status})`);
    setEditing(null);
  };

  const disable = (u: BUser) => {
    const after = users.map((x) => (x.id === u.id ? { ...x, status: (u.status === "Disabled" ? "Active" : "Disabled") as UserStatus } : x));
    if (activeOwners(after).length === 0) return window.alert("This is the last active Owner. Make someone else an Owner first.");
    setUsers(after);
    logActivity("Settings", `${u.name} ${u.status === "Disabled" ? "enabled" : "disabled"}`);
  };

  const remove = (u: BUser) => {
    if (activeOwners(users.filter((x) => x.id !== u.id)).length === 0) return window.alert("This is the last active Owner and cannot be deleted.");
    if (window.confirm(`Delete ${u.name}?`)) setUsers((p) => p.filter((x) => x.id !== u.id));
  };

  const exportCsv = () => {
    const o: (string | number)[][] = [["Name", "Email", "Role", "Branch", "Status", ...MODULES]];
    for (const u of users) {
      const r = roles.find((x) => x.id === u.role);
      o.push([u.name, u.email, roleName(u.role), branchName(u.branch), u.status, ...MODULES.map((m) => (r?.perms[m] ?? []).join(" / "))]);
    }
    downloadCsv(`user-access-${today()}.csv`, o);
  };

  const viewUser = users.find((u) => u.id === view) ?? null;
  const viewRole = viewUser ? roles.find((r) => r.id === viewUser.role) : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Users and Roles" desc="Who works in the business, their role and branch, and what each role may do. Role rules are edited in Security." right={<div className="flex gap-2"><button className={btnGhost} onClick={exportCsv}>Export access list</button><button className={btnPrimary} onClick={() => open()}>+ New user</button></div>} />
      <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">This list records who should have access and with which role. It does not create sign-in accounts or block pages. Sign-in is handled by your ALIMXL account login.</p>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Users" value={users.length} />
        <Stat label="Active" value={users.filter((u) => u.status === "Active").length} />
        <Stat label="Invited" value={users.filter((u) => u.status === "Invited").length} />
        <Stat label="Active owners" value={activeOwners(users).length} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search name, email or role..." value={q} onChange={(e) => setQ(e.target.value)} />
        {["All", "Active", "Invited", "Disabled"].map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>User</th><th className={th}>Role</th><th className={th}>Branch</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((u) => (
              <tr key={u.id}>
                <td className={td}><div className="font-semibold">{u.name}</div><div className="text-xs text-[#4B6355]">{u.email}{u.staff ? ` - staff ${staff.find((s) => s.id === u.staff)?.name ?? u.staff}` : ""}</div></td>
                <td className={td}>{roleName(u.role)}</td>
                <td className={td}>{branchName(u.branch)}</td>
                <td className={td}><Badge kind={SK[u.status]}>{u.status}</Badge></td>
                <td className={td}><div className="flex flex-wrap gap-2"><button className={btnGhost} onClick={() => setView(u.id)}>Access</button><button className={btnGhost} onClick={() => open(u)}>Edit</button><button className={btnGhost} onClick={() => disable(u)}>{u.status === "Disabled" ? "Enable" : "Disable"}</button><button className={btnGhost} onClick={() => remove(u)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No users match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New user" : "Edit user"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field><Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field></div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Role"><select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
            <Field label="Branch"><select className={inputCls} value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}><option value="">None</option>{branches.filter((b) => b.active || b.id === form.branch).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
            <Field label="Linked staff record (Attendance)"><select className={inputCls} value={form.staff} onChange={(e) => setForm({ ...form, staff: e.target.value })}><option value="">Not linked</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Status"><select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as UserStatus })}><option>Active</option><option>Invited</option><option>Disabled</option></select></Field>
          </div>
          <Field label="Note"><input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}

      {viewUser && (
        <Modal title={`Access - ${viewUser.name}`} wide onClose={() => setView(null)}>
          <p className="mb-3 text-sm text-[#0B2E17]">Role: <b>{roleName(viewUser.role)}</b>{viewRole?.desc ? ` - ${viewRole.desc}` : ""}</p>
          <div className={tableWrap}>
            <table className="w-full"><thead className="bg-[#F2FAF5]"><tr><th className={th}>Module</th>{ACTIONS.map((a) => <th key={a} className={`${th} text-center`}>{a}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#E3F4E8]">{MODULES.map((m) => <tr key={m}><td className={`${td} font-semibold`}>{m}</td>{ACTIONS.map((a) => <td key={a} className={`${td} text-center`}>{(viewRole?.perms[m] ?? []).includes(a) ? "Yes" : "-"}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </Modal>
      )}
    </main>
  );
}
