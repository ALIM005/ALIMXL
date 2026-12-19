"use client";
// Entry screen: pick a print template or open a saved file, then show the editor.
import { useState } from "react";
import CreativeEditor from "./CreativeEditor";
import { CREATIVE_CSS } from "./creative-css";
import { PRINT_TEMPLATES, artboardFromTemplate } from "../lib/creative/creative-templates.mjs";
import { createPrintDocument, normalizeDocument } from "../lib/creative/creative-model.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function CreativeApp() {
  const [doc, setDoc] = useState<any>(null);

  async function openFile(file: File) {
    try { setDoc(normalizeDocument(JSON.parse(await file.text()))); } catch { alert("ফাইলটি খোলা যায়নি"); }
  }

  if (doc) return <CreativeEditor initial={doc} onClose={() => setDoc(null)} />;
  return (
    <main className="cr-home">
      <style>{CREATIVE_CSS}</style>
      <h1>ALIMXL Creative</h1>
      <p>Vector &amp; Print Studio - নতুন ডিজাইন শুরু করুন</p>
      <div className="cr-tpl">
        {PRINT_TEMPLATES.map((t: any) => (
          <button key={t.id} onClick={() => setDoc(createPrintDocument({ name: t.label, artboard: artboardFromTemplate(t.id) ?? undefined }))}>
            {t.label}<br /><small>{t.w} x {t.h} mm</small>
          </button>
        ))}
      </div>
      <p style={{ marginTop: 24 }}>
        <label>ফাইল খুলুন (.alimxl-creative.json): <input type="file" accept=".json" onChange={(e) => e.target.files?.[0] && openFile(e.target.files[0])} /></label>
      </p>
    </main>
  );
}
