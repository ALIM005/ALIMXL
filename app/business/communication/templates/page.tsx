"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import { CATEGORIES, TPL_KEY, VARS, merge, seedTemplates, smsInfo } from "../data";
import type { Template } from "../data";

const sample: Record<string, string> = { name: "Rahim Uddin", company: "Your Company", invoice: "INV-0001", amount: "30,000", due: "2026-11-15", currency: "BDT" };
const blank = { name: "", category: CATEGORIES[0], body: "" };

export default function TemplatesPage() {
  const [tpls, setTpls] = useStore<Template[]>(TPL_KEY, seedTemplates);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const open = (t?: Template) => {
    setForm(t ? { name: t.name, category: t.category, body: t.body } : blank);
    setEditing(t ? t.id : "new");
  };

  const save = () => {
    if (!form.name.trim() || !form.body.trim()) {
      window.alert("Enter a name and the message text.");
      return;
    }
    const data = { name: form.name.trim(), category: form.category, body: form.body.trim() };
    if (editing === "new") setTpls((p) => [...p, { id: nextId("TPL", p.map((x) => x.id)), ...data }]);
    else setTpls((p) => p.map((x) => (x.id === editing ? { ...x, ...data } : x)));
    logActivity("Communication", `Template saved: ${data.name}`);
    setEditing(null);
  };

  const remove = (t: Template) => {
    if (window.confirm(`Delete "${t.name}"?`)) setTpls((p) => p.filter((x) => x.id !== t.id));
  };

  const preview = merge(form.body, sample).text;
  const info = smsInfo(preview);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Templates" desc="Reusable messages with placeholders such as {name} and {amount}. They are filled in for each contact." right={<button className={btnPrimary} onClick={() => open()}>+ New template</button>} />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Template</th><th className={th}>Text</th><th className={th}>Type</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {tpls.map((t) => {
              const i = smsInfo(merge(t.body, sample).text);
              return (
                <tr key={t.id}>
                  <td className={td}><div className="font-semibold">{t.name}</div><div className="text-xs"><Badge kind="info">{t.category}</Badge></div></td>
                  <td className={`${td} max-w-lg text-sm`}>{t.body}<div className="text-xs text-[#4B6355]">{i.encoding}, about {i.segments} SMS part(s)</div></td>
                  <td className={td}>{t.id}</td>
                  <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(t)}>Edit</button><button className={btnGhost} onClick={() => remove(t)}>Delete</button></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tpls.length === 0 && <Empty text="No templates." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New template" : "Edit template"} wide onClose={() => setEditing(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category"><select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
          <Field label="Message text"><textarea rows={5} className={inputCls} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <p className="mb-2 text-xs text-[#4B6355]">Placeholders: {VARS.map((v) => `{${v}}`).join("  ")}</p>
          <div className="mb-4 rounded-xl bg-[#F2FAF5] p-3 text-sm text-[#0B2E17]"><p className="mb-1 text-xs font-bold uppercase text-[#4B6355]">Preview with sample data</p>{preview || "-"}<p className="mt-2 text-xs text-[#4B6355]">{info.encoding}, {info.length} characters, {info.segments} SMS part(s)</p></div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
