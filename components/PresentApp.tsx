"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import PresentEditor, { SlideView } from "./PresentEditor";
import { createStarterDeck, getSlideSize, getTheme } from "../lib/present-model.mjs";
import type { Deck } from "../lib/present-model.mjs";
import { deleteDeck, listDecks } from "../lib/present-store";
import type { StoredDeck } from "../lib/present-store";

const CSS = `
.ah-root{min-height:100vh;background:#E9F4EC;color:#0F1F17;font-family:system-ui,-apple-system,"Segoe UI",Inter,sans-serif}
.ah-top{display:flex;align-items:center;gap:14px;padding:0 16px;height:48px;background:#04290F}
.ah-top a{display:flex;align-items:center;gap:6px;color:#E9F4EC;text-decoration:none;font-size:14px}
.ah-top a:hover{color:#F2B705}
.ah-brand{font-weight:800;color:#F2B705}
.ah-wrap{max-width:1100px;margin:0 auto;padding:32px 20px}
.ah-wrap h1{margin:0;font-size:26px;color:#04290F}
.ah-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:22px;margin-top:22px}
.ah-new{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;aspect-ratio:16/9;border:2px dashed #107C41;border-radius:12px;background:#fff;color:#107C41;font-weight:700;font-size:15px;cursor:pointer}
.ah-new:hover{background:#f4fbf6;border-color:#04290F;color:#04290F}
.ah-card{position:relative;display:flex;flex-direction:column}
.ah-open{border:none;background:transparent;padding:0;text-align:left;cursor:pointer;color:inherit;width:100%}
.ah-thumb{border-radius:12px;overflow:hidden;box-shadow:0 4px 14px rgba(4,41,15,.18);transition:transform .12s,box-shadow .12s}
.ah-open:hover .ah-thumb{transform:translateY(-2px);box-shadow:0 8px 20px rgba(4,41,15,.25)}
.ah-name{margin-top:10px;font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ah-meta{font-size:12px;color:#40594a;margin-top:2px}
.ah-del{position:absolute;top:8px;right:8px;width:32px;height:32px;display:grid;place-items:center;border:none;border-radius:8px;background:rgba(255,255,255,.92);color:#8a1c1c;cursor:pointer;opacity:0;transition:opacity .12s}
.ah-card:hover .ah-del,.ah-del:focus{opacity:1}
@media (hover:none){.ah-del{opacity:1}}
.ah-note{margin-top:18px;font-size:14px;color:#40594a}
.ah-err{margin-top:18px;font-size:14px;color:#8a1c1c}
.ap-slide{container-type:inline-size;aspect-ratio:16/9;position:relative;overflow:hidden;width:100%;display:flex;flex-direction:column}
`;

function PresentHome({ onOpen }: { onOpen: (deck: Deck) => void }) {
  const [items, setItems] = useState<StoredDeck[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    listDecks()
      .then((rows) => {
        if (alive) setItems(rows);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Could not load your presentations.");
        setItems([]);
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const remove = (item: StoredDeck) => {
    if (!window.confirm(`Delete "${item.name}" from this device?`)) return;
    deleteDeck(item.id)
      .then(() => setVersion((v) => v + 1))
      .catch(() => setError("Could not delete this presentation."));
  };

  return (
    <div className="ah-root">
      <style>{CSS}</style>
      <header className="ah-top">
        <Link href="/">
          <ArrowLeft size={16} aria-hidden />
          Home
        </Link>
        <span className="ah-brand">ALIMXL Present</span>
      </header>
      <main className="ah-wrap">
        <h1>Presentations</h1>
        <div className="ah-grid">
          <button type="button" className="ah-new" onClick={() => onOpen(createStarterDeck())}>
            <Plus size={30} aria-hidden />
            New presentation
          </button>
          {(items ?? []).map((item) => {
            const count = item.deck.slides.length;
            return (
              <div key={item.id} className="ah-card">
                <button type="button" className="ah-open" onClick={() => onOpen(item.deck)}>
                  <div className="ah-thumb">
                    <SlideView slide={item.deck.slides[0]} theme={getTheme(item.deck.themeId)} size={getSlideSize(item.deck)} />
                  </div>
                  <div className="ah-name">{item.name}</div>
                  <div className="ah-meta">
                    {count} {count === 1 ? "slide" : "slides"} ·{" "}
                    {new Date(item.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </button>
                <button type="button" className="ah-del" aria-label={`Delete ${item.name}`} title="Delete" onClick={() => remove(item)}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
        {items === null ? <p className="ah-note">Loading your presentations…</p> : null}
        {items !== null && items.length === 0 && !error ? (
          <p className="ah-note">Your presentations are saved on this device and work offline.</p>
        ) : null}
        {error ? <p className="ah-err">{error}</p> : null}
      </main>
    </div>
  );
}

type OpenDoc = { id: string; name: string };

export default function PresentApp() {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [round, setRound] = useState(0);
  const [docs, setDocs] = useState<OpenDoc[]>([]);
  const openDeck = (next: Deck, prev?: OpenDoc, closePrev = false) => {
    setDocs((list) => {
      let out = list.slice();
      if (prev) {
        const at = out.findIndex((x) => x.id === prev.id);
        if (at >= 0) out[at] = prev;
        else out.push(prev);
      }
      if (closePrev && prev) out = out.filter((x) => x.id !== prev.id);
      const nextAt = out.findIndex((x) => x.id === next.id);
      if (nextAt >= 0) out[nextAt] = { id: next.id, name: next.name };
      else out.push({ id: next.id, name: next.name });
      return out;
    });
    setDeck(next);
    setRound((n) => n + 1);
  };
  const closeDoc = (id: string) => setDocs((list) => list.filter((x) => x.id !== id));
  const startDeck = (first: Deck) => {
    setDocs([{ id: first.id, name: first.name }]);
    setDeck(first);
  };
  const exitAll = () => {
    setDeck(null);
    setDocs([]);
  };
  if (deck) return <PresentEditor key={deck.id + ":" + round} initialDeck={deck} onExit={exitAll} onOpenDeck={openDeck} docs={docs} onCloseDoc={closeDoc} />;
  return <PresentHome onOpen={startDeck} />;
}
