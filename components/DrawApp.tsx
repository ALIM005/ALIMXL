"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, FolderOpen, Plus, Trash2 } from "lucide-react";
import DrawEditor from "./DrawEditor";
import { DRAW_CSS } from "./draw-css";
import { createDocument, makeId, normalizeDocument } from "../lib/draw-model.mjs";
import { documentToSvg } from "../lib/draw-svg.mjs";
import { deleteDrawing, listDrawings, saveDrawing } from "../lib/draw-store";
import type { StoredDrawing } from "../lib/draw-store";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

function DrawHome({ onOpen }: { onOpen: (item: StoredDrawing) => void }) {
  const [items, setItems] = useState<StoredDrawing[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    listDrawings()
      .then((rows) => {
        if (alive) setItems(rows);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Could not load your drawings.");
        setItems([]);
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const create = async () => {
    try {
      const doc = createDocument();
      await saveDrawing(doc);
      onOpen({ id: doc.id, name: doc.name, updatedAt: doc.updatedAt, doc });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not create a drawing.");
    }
  };

  const remove = (item: StoredDrawing) => {
    if (!window.confirm(`Delete "${item.name}" from this device?`)) return;
    deleteDrawing(item.id)
      .then(() => setVersion((v) => v + 1))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not delete the drawing."));
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError("That file is too large (20 MB limit).");
      return;
    }
    try {
      const parsed = normalizeDocument(JSON.parse(await file.text()));
      if (!parsed.doc) {
        setError("That file is not an ALIMXL Draw file.");
        return;
      }
      const doc = { ...parsed.doc, id: makeId("d") };
      await saveDrawing(doc);
      onOpen({ id: doc.id, name: doc.name, updatedAt: doc.updatedAt, doc });
    } catch {
      setError("That file could not be read.");
    }
  };

  return (
    <div className="dr-root">
      <div className="dr-top">
        <Link href="/">
          <ArrowLeft size={16} aria-hidden="true" /> Home
        </Link>
        <span className="dr-brand">ALIMXL Draw</span>
      </div>
      <div className="dr-wrap">
        <h1>Your drawings</h1>
        <div className="dr-actions">
          <button type="button" className="dr-btn dr-gold" onClick={create}>
            <Plus size={16} aria-hidden="true" /> New drawing
          </button>
          <label className="dr-btn">
            <FolderOpen size={16} aria-hidden="true" /> Open file
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void importFile(file);
              }}
            />
          </label>
        </div>
        {error ? <p className="dr-err">{error}</p> : null}
        {items && items.length === 0 && !error ? <p className="dr-note">No drawings yet. Drawings are saved on this device only.</p> : null}
        <div className="dr-grid">
          {(items ?? []).map((item) => (
            <div className="dr-card" key={item.id}>
              <button type="button" className="dr-open" onClick={() => onOpen(item)}>
                <div className="dr-thumb" dangerouslySetInnerHTML={{ __html: documentToSvg(item.doc, { background: "#FFFFFF" }) }} />
                <div className="dr-cardname">{item.name}</div>
                <div className="dr-meta">{item.doc.objects.length} objects</div>
              </button>
              <button type="button" className="dr-del" aria-label={`Delete ${item.name}`} onClick={() => remove(item)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DrawApp() {
  const [open, setOpen] = useState<StoredDrawing | null>(null);

  // The New menu opens /draw?new=1: make a fresh drawing once, then drop the flag so a refresh does not make another.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("new") !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    const doc = createDocument();
    saveDrawing(doc)
      .catch(() => undefined)
      .then(() => setOpen({ id: doc.id, name: doc.name, updatedAt: doc.updatedAt, doc }));
  }, []);

  return (
    <>
      <style>{DRAW_CSS}</style>
      {open ? <DrawEditor key={open.id} initial={open} onClose={() => setOpen(null)} /> : <DrawHome onOpen={setOpen} />}
    </>
  );
}
