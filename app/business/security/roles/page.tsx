"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { ACTIONS, MODULES, ROLES_KEY, seedRoles } from "../lib";
import type { Action, Role } from "../lib";

export default function RolesPage() {
  const [roles, setRoles] = useStore<Role[]>(ROLES_KEY, seedRoles);
  const [sel, setSel] = useState<string>(roles[0]?.id ?? "");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const role = roles.find((r) => r.id === sel) ?? roles[0];

  const toggle = (module: string, action: Action) => {
    if (!role || role.locked) return;
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== role.id) return r;
        const have = r.perms[module] ?? [];
        const next = have.includes(action) ? have.filter((a) => a !== action) : [...have, action];
        return { ...r, perms: { ...r.perms, [module]: next } };
      }),
    );
  };

  const addRole = () => {
    if (!name.trim()) return;
    const id = nextId("R", roles.map((r) => r.id));
    setRoles((p) => [...p, { id, name: name.trim(), desc: desc.trim(), locked: false, perms: Object.fromEntries(MODULES.map((m) => [m, [] as Action[]])) }]);
    logActivity("Security", `Role created: ${name.trim()}`);
    setSel(id);
    setAdding(false);
    setName("");
    setDesc("");
  };

  const removeRole = () => {
    if (!role || role.locked) return;
    if (window.confirm(`Delete role ${role.name}?`)) {
      logActivity("Security", `Role deleted: ${role.name}`);
      setRoles((p) => p.filter((r) => r.id !== role.id));
      setSel(roles.find((r) => r.id !== role.id)?.id ?? "");
    }
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["Role", "Module", ...ACTIONS]];
    for (const r of roles) for (const m of MODULES) out.push([r.name, m, ...ACTIONS.map((a) => ((r.perms[m] ?? []).includes(a) ? "Yes" : ""))]);
    downloadCsv(`access-policy-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead
        title="Roles & Permissions"
        desc="Define who should be able to do what in each module (least privilege). Export it as your written access policy."
        right={<div className="flex gap-2"><button className={btnGhost} onClick={exportCsv}>Export policy CSV</button><button className={btnPrimary} onClick={() => setAdding(true)}>+ New role</button></div>}
      />
      <div className="mb-4 rounded-xl border border-[#F0D36B] bg-[#FFF6D6] px-4 py-3 text-sm text-[#6B4B00]">
        This is a policy definition. It is not yet enforced by the sign-in system, so it does not block anyone from opening a page. Real enforcement must be done on the server.
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {roles.map((r) => <Chip key={r.id} active={role?.id === r.id} onClick={() => setSel(r.id)}>{r.name}</Chip>)}
      </div>
      {role && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[#0B2E17]">
            <span>{role.desc}</span>
            {role.locked ? <Badge kind="mute">Locked</Badge> : <button className={btnGhost} onClick={removeRole}>Delete role</button>}
          </div>
          <div className={tableWrap}>
            <table className="w-full">
              <thead className="bg-[#F2FAF5]">
                <tr><th className={th}>Module</th>{ACTIONS.map((a) => <th key={a} className={`${th} text-center`}>{a}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#E3F4E8]">
                {MODULES.map((m) => (
                  <tr key={m}>
                    <td className={`${td} font-semibold`}>{m}</td>
                    {ACTIONS.map((a) => (
                      <td key={a} className={`${td} text-center`}>
                        <input type="checkbox" disabled={role.locked} checked={(role.perms[m] ?? []).includes(a)} onChange={() => toggle(m, a)} aria-label={`${role.name} ${m} ${a}`} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {adding && (
        <Modal title="New role" onClose={() => setAdding(false)}>
          <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Description"><input className={inputCls} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <p className="mb-4 text-xs text-[#4B6355]">A new role starts with no permissions. Tick what it needs afterwards.</p>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setAdding(false)}>Cancel</button><button className={btnPrimary} onClick={addRole}>Create</button></div>
        </Modal>
      )}
    </main>
  );
}
