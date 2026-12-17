"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  FIELD_TYPES,
  buildFormSchema,
  buildFormXml,
  makeField,
  missingRequired,
} from "../../lib/xml-form.mjs";

type Field = {
  id: string;
  name: string;
  label: string;
  type: string;
  required: boolean;
  options: string[];
  placeholder: string;
};

const FONT = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

const DEFAULT_FIELDS: Field[] = [
  makeField("Full name", "text", 0),
  makeField("Email", "email", 1),
  makeField("Department", "select", 2),
  makeField("Joining date", "date", 3),
];

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "7px 9px", border: "1px solid #CBD5E1",
  borderRadius: 7, fontSize: 13, background: "#FFFFFF", color: "#0F172A",
};

export default function XmlFormPage() {
  const [title, setTitle] = useState<string>("Staff information form");
  const [formName, setFormName] = useState<string>("staff-form");
  const [fields, setFields] = useState<Field[]>(DEFAULT_FIELDS);
  const [values, setValues] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string>("");

  const missing = useMemo(() => missingRequired(fields, values), [fields, values]);

  const xml = useMemo(
    () => buildFormXml({ formName: formName || "form", title, fields, values }),
    [formName, title, fields, values],
  );

  const schema = useMemo(
    () => buildFormSchema({ formName: formName || "form", title, fields }),
    [formName, title, fields],
  );

  function updateField(id: string, patch: Partial<Field>) {
    setFields((prev) => prev.map((field) => (field.id === id ? { ...field, ...patch } : field)));
  }

  function addField() {
    setFields((prev) => [...prev, makeField("New field", "text", prev.length)]);
  }

  function removeField(id: string) {
    setFields((prev) => prev.filter((field) => field.id !== id));
    setValues((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function moveField(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function save(content: string, filename: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function downloadXml() {
    if (missing.length > 0) {
      setNotice(`Fill ${missing.length} required field${missing.length === 1 ? "" : "s"} first.`);
      return;
    }
    setNotice("");
    save(xml, `${formName || "form"}.xml`, "application/xml");
  }

  function downloadSchema() {
    save(schema, `${formName || "form"}-schema.xsd`, "application/xml");
  }

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT, color: "#0F172A" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0" }}>
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>XML Form</strong>
        <span style={{ fontSize: 12, color: "#64748B" }}>{fields.length} fields</span>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={downloadSchema}
          style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #CBD5E1", background: "#FFFFFF", fontSize: 12, cursor: "pointer" }}>
          Schema (.xsd)
        </button>
        <button type="button" onClick={downloadXml}
          style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#1687E8", color: "#FFFFFF", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
          Download XML
        </button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr)", gap: 16, padding: 16, alignItems: "start" }}>
        <section style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 16, display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
              <span style={{ fontWeight: 600 }}>Form title</span>
              <input style={inputStyle} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#475467" }}>
              <span style={{ fontWeight: 600 }}>Root element</span>
              <input style={inputStyle} value={formName} onChange={(e) => setFormName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))} />
            </label>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {fields.map((field, index) => (
              <div key={field.id} style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 10, display: "grid", gap: 8, background: "#FBFDFF" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 130px", gap: 8 }}>
                  <input
                    style={inputStyle}
                    value={field.label}
                    aria-label="Field label"
                    onChange={(e) => updateField(field.id, { label: e.target.value, name: field.name })}
                  />
                  <select
                    style={inputStyle}
                    value={field.type}
                    aria-label="Field type"
                    onChange={(e) => {
                      const type = e.target.value;
                      updateField(field.id, { type, options: type === "select" && field.options.length === 0 ? ["Option 1", "Option 2"] : field.options });
                    }}
                  >
                    {FIELD_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>

                {field.type === "select" && (
                  <input
                    style={inputStyle}
                    value={field.options.join(", ")}
                    aria-label="Options"
                    placeholder="Comma separated options"
                    onChange={(e) => updateField(field.id, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })}
                  />
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: "#475467" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, { required: e.target.checked })} />
                    Required
                  </label>
                  <span style={{ flex: 1 }} />
                  <button type="button" onClick={() => moveField(index, -1)} disabled={index === 0}
                    style={{ padding: "3px 8px", borderRadius: 6, border: "1px solid #CBD5E1", background: "#FFFFFF", cursor: index === 0 ? "not-allowed" : "pointer" }}>↑</button>
                  <button type="button" onClick={() => moveField(index, 1)} disabled={index === fields.length - 1}
                    style={{ padding: "3px 8px", borderRadius: 6, border: "1px solid #CBD5E1", background: "#FFFFFF", cursor: index === fields.length - 1 ? "not-allowed" : "pointer" }}>↓</button>
                  <button type="button" onClick={() => removeField(field.id)}
                    style={{ padding: "3px 9px", borderRadius: 6, border: "1px solid #FCA5A5", background: "#FEF2F2", color: "#B91C1C", cursor: "pointer" }}>Remove</button>
                </div>
              </div>
            ))}
          </div>

          <button type="button" onClick={addField}
            style={{ justifySelf: "start", padding: "8px 14px", borderRadius: 8, border: "1px dashed #1687E8", background: "#EFF7FF", color: "#0B5FA5", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
            + Add field
          </button>
        </section>

        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 16 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>{title || "Untitled form"}</h2>
            <div style={{ display: "grid", gap: 12 }}>
              {fields.map((field) => {
                const value = values[field.id] ?? "";
                const set = (next: string) => setValues((prev) => ({ ...prev, [field.id]: next }));
                return (
                  <label key={field.id} style={{ display: "grid", gap: 5, fontSize: 12, color: "#334155" }}>
                    <span style={{ fontWeight: 600 }}>
                      {field.label}{field.required ? <span style={{ color: "#DC2626" }}> *</span> : null}
                    </span>
                    {field.type === "textarea" ? (
                      <textarea style={{ ...inputStyle, minHeight: 70 }} value={value} onChange={(e) => set(e.target.value)} />
                    ) : field.type === "select" ? (
                      <select style={inputStyle} value={value} onChange={(e) => set(e.target.value)}>
                        <option value="">Choose…</option>
                        {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    ) : field.type === "checkbox" ? (
                      <input type="checkbox" checked={value === "true"} onChange={(e) => set(e.target.checked ? "true" : "false")} />
                    ) : (
                      <input
                        style={inputStyle}
                        type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "email" ? "email" : "text"}
                        value={value}
                        onChange={(e) => set(e.target.value)}
                        placeholder={field.placeholder || field.label}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            {notice && <p style={{ margin: "10px 0 0", fontSize: 12, color: "#B91C1C" }}>{notice}</p>}
            {missing.length === 0 && fields.length > 0 && (
              <p style={{ margin: "10px 0 0", fontSize: 12, color: "#15803D" }}>All required fields are filled.</p>
            )}
          </div>

          <div style={{ background: "#0F172A", borderRadius: 12, padding: 14, overflow: "auto" }}>
            <div style={{ fontSize: 11, color: "#94A3B8", marginBottom: 6 }}>{formName || "form"}.xml</div>
            <pre style={{ margin: 0, fontFamily: "Consolas, monospace", fontSize: 11.5, lineHeight: 1.55, color: "#E2E8F0" }}>{xml}</pre>
          </div>
        </section>
      </div>
    </main>
  );
}
