"use client";

import Link from "next/link";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import {
  addSection,
  buildToc,
  compileHtml,
  createMaster,
  moveSection,
  removeSection,
  totalWords,
  updateSection,
  wordCount,
  type Master,
} from "../../lib/master-doc.mjs";

const STORE_KEY = "alimxl-master-doc-v1";
const FONT = 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

function starter(): Master {
  let m = createMaster("My master document", "");
  m = addSection(m, "Introduction", "Write the introduction here.\n\n# Purpose\nExplain why this document exists.");
  m = addSection(m, "Main part", "Write the main content here.");
  return m;
}

const input: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "7px 9px", border: "1px solid #CBD5E1",
  borderRadius: 6, fontSize: 13, background: "#FFFFFF", color: "#0F172A", fontFamily: FONT,
};
const btn: React.CSSProperties = {
  padding: "7px 12px", borderRadius: 8, border: "1px solid #CBD5E1", background: "#FFFFFF",
  fontSize: 12, cursor: "pointer", color: "#0F172A", fontFamily: FONT,
};
const small: React.CSSProperties = { ...btn, padding: "2px 7px", fontSize: 11 };

export default function MasterDocumentPage() {
  const [master, setMaster] = useState<Master>(() => starter());
  const [loaded, setLoaded] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<number>(1);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [notice, setNotice] = useState<string>("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    let saved: Master | null = null;
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) saved = JSON.parse(raw) as Master;
    } catch {
      saved = null;
    }
    startTransition(() => {
      if (saved && Array.isArray(saved.sections) && saved.sections.length > 0) {
        setMaster(saved);
        setSelectedId(saved.sections[0].id);
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(master));
    } catch {
      /* storage full or blocked */
    }
  }, [master, loaded]);

  const selected = master.sections.find((s) => s.id === selectedId) ?? master.sections[0] ?? null;
  const toc = useMemo(() => buildToc(master), [master]);
  const html = useMemo(() => (view === "preview" ? compileHtml(master) : ""), [master, view]);

  function newSection() {
    const next = addSection(master, "", "");
    setMaster(next);
    setSelectedId(next.nextId - 1);
    setView("edit");
  }

  function deleteSelected() {
    if (!selected) return;
    if (selected.locked) return setNotice("Unlock this section before deleting it.");
    if (!window.confirm(`Delete "${selected.title}"?`)) return;
    const next = removeSection(master, selected.id);
    setMaster(next);
    setSelectedId(next.sections[0]?.id ?? 0);
  }

  function downloadHtml() {
    const blob = new Blob([compileHtml(master)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${master.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "master-document"}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function printPreview() {
    const win = frameRef.current?.contentWindow;
    if (win) { win.focus(); win.print(); }
  }

  function importText(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    let pending = files.length;
    const loadedParts: { name: string; text: string }[] = [];
    files.forEach((file, index) => {
      if (file.size > 3 * 1024 * 1024) { pending -= 1; return; }
      const reader = new FileReader();
      reader.onload = () => {
        loadedParts[index] = { name: file.name.replace(/\.[^.]+$/, ""), text: String(reader.result || "") };
        pending -= 1;
        if (pending === 0) {
          const parts = loadedParts.filter(Boolean);
          setMaster((prev) => parts.reduce((acc, p) => addSection(acc, p.name, p.text), prev));
          setNotice(`Added ${parts.length} section${parts.length === 1 ? "" : "s"} from text files`);
        }
      };
      reader.readAsText(file);
    });
  }

  return (
    <main style={{ minHeight: "100vh", background: "#F1F5F9", fontFamily: FONT, color: "#0F172A" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 20px", background: "#FFFFFF", borderBottom: "1px solid #E2E8F0" }}>
        <Link href="/" style={{ textDecoration: "none", color: "#1687E8", fontWeight: 700, fontSize: 13 }}>ALIMXL</Link>
        <strong style={{ fontSize: 15 }}>Master Document</strong>
        <input aria-label="Document title" style={{ ...input, width: 240 }} value={master.title}
          onChange={(e) => setMaster({ ...master, title: e.target.value })} />
        <input aria-label="Author" style={{ ...input, width: 160 }} placeholder="Author" value={master.author}
          onChange={(e) => setMaster({ ...master, author: e.target.value })} />
        <span style={{ fontSize: 12, color: "#64748B" }}>{master.sections.length} sections · {totalWords(master)} words</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={{ ...btn, fontWeight: view === "edit" ? 700 : 400, background: view === "edit" ? "#E8F2FD" : "#FFFFFF" }} onClick={() => setView("edit")}>Edit</button>
        <button type="button" style={{ ...btn, fontWeight: view === "preview" ? 700 : 400, background: view === "preview" ? "#E8F2FD" : "#FFFFFF" }} onClick={() => setView("preview")}>Compiled preview</button>
        <button type="button" style={btn} onClick={downloadHtml}>Download HTML</button>
        <button type="button" style={{ ...btn, background: "#1687E8", color: "#FFFFFF", border: "none", fontWeight: 700 }}
          onClick={() => { setView("preview"); setTimeout(printPreview, 400); }}>Print / Save as PDF</button>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "290px minmax(0, 1fr)", gap: 16, padding: 16, alignItems: "start" }}>
        <aside style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
          <strong style={{ fontSize: 13 }}>Sub-documents</strong>
          {master.sections.map((s, i) => (
            <div key={s.id} onClick={() => { setSelectedId(s.id); setView("edit"); }}
              style={{ border: `1px solid ${selected?.id === s.id ? "#1687E8" : "#E2E8F0"}`, background: selected?.id === s.id ? "#EFF7FF" : "#FFFFFF", borderRadius: 8, padding: "7px 9px", cursor: "pointer", display: "grid", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, fontSize: 13, fontWeight: 600 }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i + 1}. {s.title}</span>
                <span title={s.locked ? "Locked" : "Unlocked"}>{s.locked ? "🔒" : ""}</span>
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <span style={{ fontSize: 11, color: "#94A3B8", flex: 1 }}>{wordCount(s.body)} words</span>
                <button type="button" style={small} aria-label="Move up" onClick={(e) => { e.stopPropagation(); setMaster(moveSection(master, s.id, -1)); }}>↑</button>
                <button type="button" style={small} aria-label="Move down" onClick={(e) => { e.stopPropagation(); setMaster(moveSection(master, s.id, 1)); }}>↓</button>
                <button type="button" style={small} onClick={(e) => { e.stopPropagation(); setMaster(updateSection(master, s.id, { locked: !s.locked })); }}>{s.locked ? "Unlock" : "Lock"}</button>
              </div>
            </div>
          ))}
          <button type="button" style={{ ...btn, borderStyle: "dashed", color: "#0B5FA5" }} onClick={newSection}>+ New section</button>
          <button type="button" style={btn} onClick={() => fileRef.current?.click()}>Add text files as sections</button>
          <input ref={fileRef} type="file" multiple accept=".txt,.md,text/plain" style={{ display: "none" }} onChange={importText} />
          {notice && <p style={{ margin: 0, fontSize: 12, color: "#15803D" }}>{notice}</p>}
          <strong style={{ fontSize: 13, marginTop: 6 }}>Contents</strong>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 12, color: "#475467", display: "grid", gap: 2 }}>
            {toc.map((t) => (
              <li key={t.anchor} style={{ paddingLeft: t.level === 2 ? 14 : 0 }}>{t.number}&nbsp; {t.title}</li>
            ))}
          </ul>
        </aside>

        <section style={{ minWidth: 0 }}>
          {view === "edit" ? (
            selected ? (
              <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 14, display: "grid", gap: 10 }}>
                <input aria-label="Section title" style={{ ...input, fontSize: 16, fontWeight: 700 }} value={selected.title} disabled={selected.locked}
                  onChange={(e) => setMaster(updateSection(master, selected.id, { title: e.target.value }))} />
                <textarea aria-label="Section text" value={selected.body} disabled={selected.locked}
                  onChange={(e) => setMaster(updateSection(master, selected.id, { body: e.target.value }))}
                  style={{ ...input, minHeight: "58vh", resize: "vertical", lineHeight: 1.6, fontSize: 14 }} />
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, color: "#64748B" }}>
                    {selected.locked ? "This section is locked. Press Unlock to edit." : "Leave a blank line for a new paragraph. Start a line with # to make a sub-heading."}
                  </span>
                  <span style={{ flex: 1 }} />
                  <button type="button" onClick={deleteSelected} style={{ ...btn, color: "#B91C1C", borderColor: "#FCA5A5" }}>Delete section</button>
                </div>
              </div>
            ) : (
              <div style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 12, padding: 40, textAlign: "center", color: "#94A3B8" }}>
                No sections yet. Press + New section.
              </div>
            )
          ) : (
            <iframe ref={frameRef} title="Compiled preview" srcDoc={html}
              style={{ width: "100%", height: "74vh", border: "1px solid #E2E8F0", borderRadius: 12, background: "#FFFFFF" }} />
          )}
        </section>
      </div>
    </main>
  );
}
