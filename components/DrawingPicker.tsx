"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { documentToSvg } from "../lib/draw-svg.mjs";
import { listDrawings } from "../lib/draw-store";
import type { StoredDrawing } from "../lib/draw-store";
import { renderDrawingPng } from "../lib/draw-raster";
import type { EmbedImage } from "../lib/draw-raster";

const CSS = `
.dp-back{position:fixed;inset:0;z-index:2147483000;background:rgba(4,41,15,.45);display:grid;place-items:center;padding:16px}
.dp-box{width:min(720px,100%);max-height:86vh;overflow:auto;background:#fff;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.35);padding:18px;color:#0F1F17;font-family:system-ui,-apple-system,"Segoe UI",Inter,sans-serif;outline:none}
.dp-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dp-head h2{margin:0;font-size:18px;color:#04290F}
.dp-x{border:1px solid #107C41;background:#fff;border-radius:8px;height:32px;padding:0 12px;cursor:pointer;color:#04290F;font-weight:600}
.dp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px;margin-top:14px}
.dp-item{border:1px solid #c9ddd0;background:#fff;border-radius:10px;padding:8px;text-align:left;cursor:pointer;color:inherit}
.dp-item:hover:not(:disabled){border-color:#107C41;background:#f4fbf6}
.dp-item:disabled{opacity:.5;cursor:default}
.dp-thumb{background:#fff;border-radius:6px;overflow:hidden;border:1px solid #e3eee7}
.dp-thumb svg{display:block;width:100%;height:auto}
.dp-name{margin-top:6px;font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-note{margin:14px 0 0;font-size:14px;color:#40594a}
.dp-err{margin:14px 0 0;font-size:14px;color:#8a1c1c}
.dp-note a{color:#107C41;font-weight:600}
`;

export default function DrawingPicker({ onPick, onClose }: { onPick: (image: EmbedImage) => void; onClose: () => void }) {
  const [items, setItems] = useState<StoredDrawing[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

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
  }, []);

  useEffect(() => {
    boxRef.current?.focus({ preventScroll: true });
  }, []);

  const choose = (item: StoredDrawing) => {
    setBusy(true);
    setError("");
    renderDrawingPng(item.doc)
      .then((image) => onPick(image))
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "Could not insert the drawing.");
        setBusy(false);
      });
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.key === "Escape") onClose();
  };

  return createPortal(
    <div className="dp-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <style>{CSS}</style>
      <div className="dp-box" role="dialog" aria-modal="true" aria-label="Insert a drawing" tabIndex={-1} ref={boxRef} onKeyDown={onKeyDown}>
        <div className="dp-head">
          <h2>Insert a drawing</h2>
          <button type="button" className="dp-x" onClick={onClose}>
            Cancel
          </button>
        </div>
        {error ? <p className="dp-err">{error}</p> : null}
        {items && items.length === 0 && !error ? (
          <p className="dp-note">
            You have no drawings on this device yet. <a href="/draw?new=1" target="_blank" rel="noreferrer">Make one in ALIMXL Draw</a>, then come back.
          </p>
        ) : null}
        <div className="dp-grid">
          {(items ?? []).map((item) => (
            <button type="button" className="dp-item" key={item.id} disabled={busy} onClick={() => choose(item)}>
              <div className="dp-thumb" dangerouslySetInnerHTML={{ __html: documentToSvg(item.doc, { background: "#FFFFFF" }) }} />
              <div className="dp-name">{item.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
