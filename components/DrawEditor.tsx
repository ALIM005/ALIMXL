"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ArrowUpRight, Circle, Copy, Download, Minus, MousePointer2, Pencil, Redo2, Square, Trash2, Type, Undo2 } from "lucide-react";
import { DEFAULT_STYLE, FONT_FAMILIES, MAX_POINTS, PAGE_PRESETS, makeId } from "../lib/draw-model.mjs";
import type { DrawDocument, DrawObject, DrawStyle } from "../lib/draw-model.mjs";
import {
  addObject,
  alignObjects,
  canRedo,
  canUndo,
  commit,
  createHistory,
  duplicateObjects,
  getBounds,
  getObject,
  hitTest,
  moveObjects,
  removeObjects,
  redo,
  reorderObject,
  resizeObject,
  selectionBounds,
  undo,
  updateObject,
} from "../lib/draw-ops.mjs";
import type { AlignAction, ArrangeAction, Bounds, DrawHistory } from "../lib/draw-ops.mjs";
import { canGroup, canUngroup, expandSelection, groupObjects, rotateObjects, selectionCentre, snapAngle, ungroupObjects } from "../lib/draw-group.mjs";
import { documentToSvg } from "../lib/draw-svg.mjs";
import { TOOL_KEYS, fitText, isTooSmall, newTextObject, resizeFromCorner, shapeFromDrag } from "../lib/draw-tools.mjs";
import type { DrawCorner, DrawPoint, DrawTool } from "../lib/draw-tools.mjs";
import { saveDrawing } from "../lib/draw-store";
import type { StoredDrawing } from "../lib/draw-store";

type Gesture =
  | { kind: "move"; start: DrawPoint; base: DrawDocument; ids: string[]; latest: DrawDocument | null }
  | { kind: "resize"; base: DrawDocument; id: string; box: Bounds; corner: DrawCorner; latest: DrawDocument | null }
  | { kind: "rotate"; base: DrawDocument; ids: string[]; centre: DrawPoint; startAngle: number; latest: DrawDocument | null }
  | { kind: "create"; tool: DrawTool; start: DrawPoint; base: DrawDocument; id: string; points: DrawPoint[]; latest: DrawDocument | null };

const TOOL_BUTTONS: { id: DrawTool; label: string; key: string; icon: typeof Square }[] = [
  { id: "select", label: "Select", key: "V", icon: MousePointer2 },
  { id: "rect", label: "Rectangle", key: "R", icon: Square },
  { id: "ellipse", label: "Ellipse", key: "E", icon: Circle },
  { id: "line", label: "Line", key: "L", icon: Minus },
  { id: "arrow", label: "Arrow", key: "A", icon: ArrowUpRight },
  { id: "pencil", label: "Pencil", key: "P", icon: Pencil },
  { id: "text", label: "Text", key: "T", icon: Type },
];

const ALIGN_OPTIONS: { id: AlignAction; label: string }[] = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
  { id: "top", label: "Top" },
  { id: "middle", label: "Middle" },
  { id: "bottom", label: "Bottom" },
];

const ORDER_OPTIONS: { id: ArrangeAction; label: string }[] = [
  { id: "front", label: "Bring to front" },
  { id: "forward", label: "Bring forward" },
  { id: "backward", label: "Send backward" },
  { id: "back", label: "Send to back" },
];

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;

function fileSafe(name: string): string {
  return (name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "drawing").slice(0, 80);
}

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function cornersOf(box: Bounds): { id: DrawCorner; x: number; y: number }[] {
  return [
    { id: "nw", x: box.x, y: box.y },
    { id: "ne", x: box.x + box.w, y: box.y },
    { id: "sw", x: box.x, y: box.y + box.h },
    { id: "se", x: box.x + box.w, y: box.y + box.h },
  ];
}

function toHex(value: string, fallback: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
}

export default function DrawEditor({ initial, onClose }: { initial: StoredDrawing; onClose: () => void }) {
  const [history, setHistory] = useState<DrawHistory>(() => createHistory(initial.doc));
  const [draft, setDraft] = useState<DrawDocument | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [tool, setTool] = useState<DrawTool>("select");
  const [defaults, setDefaults] = useState<DrawStyle>({ ...DEFAULT_STYLE });
  const [zoom, setZoom] = useState<number | null>(null);
  const [pageW, setPageW] = useState(0);
  const [status, setStatus] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastEdit = useRef<string | null>(null);

  const doc = history.present;
  const shownDoc = draft ?? doc;
  const present = history.present;
  const svg = useMemo(() => documentToSvg(shownDoc), [shownDoc]);
  const selectedIds = selected.filter((id) => shownDoc.objects.some((o) => o.id === id));
  const selectedObjs = selectedIds.map((id) => getObject(shownDoc, id)).filter((o): o is DrawObject => o !== null);
  const single = selectedObjs.length === 1 ? selectedObjs[0] : null;
  const shown: DrawStyle = selectedObjs[0]?.style ?? defaults;
  const ppu = pageW > 0 ? pageW / shownDoc.page.width : 1;
  const box = selectedIds.length > 0 ? selectionBounds(shownDoc, selectedIds) : null;
  const ratio = shownDoc.page.width / shownDoc.page.height;

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const el = pageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setPageW(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveDrawing(present)
        .then(() => setStatus(""))
        .catch((e: unknown) => setStatus(e instanceof Error ? e.message : "Could not save."));
    }, 600);
    return () => clearTimeout(timer);
  }, [present]);

  function apply(next: DrawDocument) {
    if (next === doc) return;
    lastEdit.current = null;
    setHistory((h) => commit(h, next));
  }

  // Slider/colour/text edits fire many times in a row; repeats of the same edit become one undo step.
  function applyEdit(next: DrawDocument, key: string) {
    if (next === doc) return;
    const same = lastEdit.current === key;
    lastEdit.current = key;
    if (same) setHistory((h) => ({ ...h, present: next }));
    else setHistory((h) => commit(h, next));
  }

  function styleChange(patch: Partial<DrawStyle>, key: string) {
    setDefaults((d) => ({ ...d, ...patch }));
    if (selectedIds.length === 0) return;
    let next = doc;
    for (const id of selectedIds) next = updateObject(next, id, { style: patch });
    if (patch.fontSize !== undefined || patch.fontFamily !== undefined) {
      for (const id of selectedIds) {
        const o = getObject(next, id);
        if (o && o.type === "text") next = updateObject(next, id, fitText(o.text ?? "", o.style.fontSize));
      }
    }
    applyEdit(next, key);
  }

  function setTextValue(id: string, text: string) {
    const o = getObject(doc, id);
    if (!o) return;
    applyEdit(updateObject(doc, id, { text, ...fitText(text, o.style.fontSize) }), "text:" + id);
  }

  function toPage(e: ReactPointerEvent<SVGElement>): DrawPoint {
    const svgEl = overlayRef.current;
    if (!svgEl) return [0, 0];
    const r = svgEl.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return [0, 0];
    return [((e.clientX - r.left) * doc.page.width) / r.width, ((e.clientY - r.top) * doc.page.height) / r.height];
  }

  function capture(e: ReactPointerEvent<SVGElement>) {
    try {
      overlayRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Capture is only a convenience for dragging outside the canvas.
    }
  }

  function onDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    rootRef.current?.focus({ preventScroll: true });
    const p = toPage(e);
    if (tool === "select") {
      if (selectedObjs.length > 0 && box && selectedObjs.every((o) => !o.locked)) {
        const hx = box.x + box.w / 2;
        const hy = box.y - 24 / ppu;
        if (Math.hypot(p[0] - hx, p[1] - hy) <= 12 / ppu) {
          const c = selectionCentre(doc, selectedIds);
          if (c) {
            capture(e);
            gesture.current = { kind: "rotate", base: doc, ids: selectedIds, centre: [c.x, c.y], startAngle: (Math.atan2(p[1] - c.y, p[0] - c.x) * 180) / Math.PI, latest: null };
            return;
          }
        }
      }
      if (single && !single.locked && box) {
        const reach = 12 / ppu;
        const grabbed = cornersOf(box).find((c) => Math.abs(p[0] - c.x) <= reach && Math.abs(p[1] - c.y) <= reach);
        if (grabbed) {
          capture(e);
          gesture.current = { kind: "resize", base: doc, id: single.id, box, corner: grabbed.id, latest: null };
          return;
        }
      }
      const hit = hitTest(doc, p[0], p[1], 6 / ppu);
      if (!hit) {
        if (!e.shiftKey) setSelected([]);
        return;
      }
      const hitIds = expandSelection(doc, [hit.id]);
      let ids = selectedIds;
      if (e.shiftKey) {
        ids = ids.includes(hit.id) ? ids.filter((x) => !hitIds.includes(x)) : [...new Set([...ids, ...hitIds])];
        setSelected(ids);
        if (!ids.includes(hit.id)) return;
      } else if (!ids.includes(hit.id)) {
        ids = hitIds;
        setSelected(ids);
      }
      capture(e);
      gesture.current = { kind: "move", start: p, base: doc, ids, latest: null };
      return;
    }
    if (tool === "text") {
      const t = newTextObject(p, defaults);
      if (!t) return;
      const next = addObject(doc, t);
      apply(next);
      setSelected([t.id]);
      setTool("select");
      setTimeout(() => textRef.current?.select(), 0);
      return;
    }
    capture(e);
    gesture.current = { kind: "create", tool, start: p, base: doc, id: makeId("o"), points: [p], latest: null };
  }

  function onMove(e: ReactPointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g) return;
    const p = toPage(e);
    if (g.kind === "move") {
      const dx = p[0] - g.start[0];
      const dy = p[1] - g.start[1];
      if (!g.latest && Math.hypot(dx, dy) < 3 / ppu) return;
      const next = moveObjects(g.base, g.ids, dx, dy);
      g.latest = next;
      setDraft(next);
    } else if (g.kind === "rotate") {
      let delta = (Math.atan2(p[1] - g.centre[1], p[0] - g.centre[0]) * 180) / Math.PI - g.startAngle;
      if (e.shiftKey) delta = snapAngle(delta);
      const next = rotateObjects(g.base, g.ids, delta);
      g.latest = next;
      setDraft(next);
    } else if (g.kind === "resize") {
      const next = resizeObject(g.base, g.id, resizeFromCorner(g.box, g.corner, p, e.shiftKey));
      g.latest = next;
      setDraft(next);
    } else {
      if (g.tool === "pencil") {
        const last = g.points[g.points.length - 1];
        if (g.points.length < MAX_POINTS && Math.hypot(p[0] - last[0], p[1] - last[1]) >= 1.5 / ppu) g.points.push(p);
      }
      const obj = shapeFromDrag(g.tool, g.start, p, g.points, e.shiftKey, defaults);
      const next = obj ? addObject(g.base, { ...obj, id: g.id }) : g.base;
      g.latest = next;
      setDraft(next);
    }
  }

  function onUp() {
    const g = gesture.current;
    gesture.current = null;
    setDraft(null);
    if (!g || !g.latest || g.latest === g.base) return;
    if (g.kind === "create") {
      if (isTooSmall(getObject(g.latest, g.id))) return;
      setHistory((h) => commit(h, g.latest as DrawDocument));
      lastEdit.current = null;
      setSelected([g.id]);
      if (g.tool !== "pencil") setTool("select");
      return;
    }
    lastEdit.current = null;
    setHistory((h) => commit(h, g.latest as DrawDocument));
  }

  function doUndo() {
    lastEdit.current = null;
    setHistory(undo);
  }

  function doRedo() {
    lastEdit.current = null;
    setHistory(redo);
  }

  function doRemove() {
    if (selectedIds.length === 0) return;
    apply(removeObjects(doc, selectedIds));
    setSelected([]);
  }

  function doDuplicate() {
    if (selectedIds.length === 0) return;
    const out = duplicateObjects(doc, selectedIds);
    apply(out.doc);
    setSelected(out.ids);
  }

  function doAlign(how: AlignAction) {
    if (selectedIds.length === 0) return;
    apply(alignObjects(doc, selectedIds, how, selectedIds.length > 1 ? "selection" : "page"));
  }

  function doOrder(action: ArrangeAction) {
    const order = doc.objects.filter((o) => selectedIds.includes(o.id)).map((o) => o.id);
    if (action === "forward" || action === "back") order.reverse();
    let next = doc;
    for (const id of order) next = reorderObject(next, id, action);
    apply(next);
  }

  function doGroup() {
    const out = groupObjects(doc, selectedIds);
    if (!out.groupId) return;
    apply(out.doc);
  }

  function doUngroup() {
    apply(ungroupObjects(doc, selectedIds));
  }

  function doRotate(deg: number) {
    if (selectedIds.length === 0) return;
    apply(rotateObjects(doc, selectedIds, deg));
  }

  function doLock() {
    if (selectedObjs.length === 0) return;
    const lock = !selectedObjs.every((o) => o.locked);
    let next = doc;
    for (const id of selectedIds) next = updateObject(next, id, { locked: lock });
    apply(next);
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === "z") {
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    } else if (mod && key === "y") {
      e.preventDefault();
      doRedo();
    } else if (mod && key === "d") {
      e.preventDefault();
      doDuplicate();
    } else if (mod && key === "a") {
      e.preventDefault();
      setSelected(doc.objects.filter((o) => !o.hidden).map((o) => o.id));
    } else if (mod && key === "g") {
      e.preventDefault();
      if (e.shiftKey) doUngroup();
      else doGroup();
    } else if (!mod && (key === "delete" || key === "backspace")) {
      e.preventDefault();
      doRemove();
    } else if (key === "escape") {
      setSelected([]);
      setTool("select");
    } else if (!mod && key.startsWith("arrow") && selectedIds.length > 0) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
      const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
      applyEdit(moveObjects(doc, selectedIds, dx, dy), "nudge");
    } else if (!mod && !e.altKey && key.length === 1 && TOOL_KEYS[key]) {
      setTool(TOOL_KEYS[key]);
    }
  }

  function exportSvg() {
    download(fileSafe(doc.name) + ".svg", new Blob([documentToSvg(doc, { background: "#FFFFFF" })], { type: "image/svg+xml" }));
  }

  function exportJson() {
    download(fileSafe(doc.name) + ".alimxl-draw.json", new Blob([JSON.stringify(doc)], { type: "application/json" }));
  }

  function exportPng() {
    const url = URL.createObjectURL(new Blob([documentToSvg(doc, { background: "#FFFFFF" })], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(2, 8000 / Math.max(doc.page.width, doc.page.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(doc.page.width * scale);
      canvas.height = Math.round(doc.page.height * scale);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) download(fileSafe(doc.name) + ".png", blob);
          else setStatus("Could not create the PNG.");
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus("Could not create the PNG.");
    };
    img.src = url;
  }

  async function close() {
    try {
      await saveDrawing(doc);
    } catch {
      // The autosave message already told the user; leaving must still work.
    }
    onClose();
  }

  function setZoomBy(factor: number) {
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (z ?? ppu) * factor)));
  }

  const hs = 10 / ppu;
  const corners = box ? cornersOf(box) : [];
  const canResize = single !== null && !single.locked && box !== null;
  const cursor = tool === "select" ? "default" : tool === "text" ? "text" : "crosshair";
  const allLocked = selectedObjs.length > 0 && selectedObjs.every((o) => o.locked);

  return (
    <div className="dr-root dr-editor" ref={rootRef} tabIndex={0} onKeyDown={onKeyDown}>
      <div className="dr-top">
        <button type="button" className="dr-link" onClick={close}>
          <ArrowLeft size={16} aria-hidden="true" /> All drawings
        </button>
        <Link href="/">Home</Link>
        <span className="dr-brand">ALIMXL Draw</span>
        <input
          className="dr-name"
          aria-label="Drawing name"
          maxLength={100}
          value={doc.name}
          onChange={(e) => applyEdit({ ...doc, name: e.target.value }, "name")}
        />
        <span className="dr-spacer" />
        <button type="button" className="dr-btn" onClick={exportSvg}>
          <Download size={15} aria-hidden="true" /> SVG
        </button>
        <button type="button" className="dr-btn" onClick={exportPng}>
          <Download size={15} aria-hidden="true" /> PNG
        </button>
        <button type="button" className="dr-btn" onClick={exportJson}>
          <Download size={15} aria-hidden="true" /> File
        </button>
      </div>

      <div className="dr-bar" role="toolbar" aria-label="Drawing tools">
        <div className="dr-group">
          {TOOL_BUTTONS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className="dr-btn dr-icon"
                aria-pressed={tool === t.id}
                aria-label={t.label}
                title={`${t.label} (${t.key})`}
                onClick={() => setTool(t.id)}
              >
                <Icon size={17} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div className="dr-group">
          <button type="button" className="dr-btn dr-icon" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo(history)} onClick={doUndo}>
            <Undo2 size={17} aria-hidden="true" />
          </button>
          <button type="button" className="dr-btn dr-icon" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo(history)} onClick={doRedo}>
            <Redo2 size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="dr-group">
          <button type="button" className="dr-btn dr-icon" aria-label="Duplicate" title="Duplicate (Ctrl+D)" disabled={selectedIds.length === 0} onClick={doDuplicate}>
            <Copy size={17} aria-hidden="true" />
          </button>
          <button type="button" className="dr-btn dr-icon" aria-label="Delete" title="Delete (Del)" disabled={selectedIds.length === 0} onClick={doRemove}>
            <Trash2 size={17} aria-hidden="true" />
          </button>
          <button type="button" className="dr-btn" aria-pressed={allLocked} disabled={selectedIds.length === 0} onClick={doLock}>
            {allLocked ? "Unlock" : "Lock"}
          </button>
          <button type="button" className="dr-btn" title="Group (Ctrl+G)" disabled={!canGroup(doc, selectedIds)} onClick={doGroup}>
            Group
          </button>
          <button type="button" className="dr-btn" title="Ungroup (Ctrl+Shift+G)" disabled={!canUngroup(doc, selectedIds)} onClick={doUngroup}>
            Ungroup
          </button>
          <button type="button" className="dr-btn" title="Rotate 90 degrees" disabled={selectedIds.length === 0} onClick={() => doRotate(90)}>
            Rotate 90°
          </button>
        </div>
        <div className="dr-group">
          <select
            className="dr-select"
            aria-label="Align"
            value=""
            disabled={selectedIds.length === 0}
            onChange={(e) => {
              if (e.target.value) doAlign(e.target.value as AlignAction);
            }}
          >
            <option value="">Align…</option>
            {ALIGN_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            className="dr-select"
            aria-label="Order"
            value=""
            disabled={selectedIds.length === 0}
            onChange={(e) => {
              if (e.target.value) doOrder(e.target.value as ArrangeAction);
            }}
          >
            <option value="">Order…</option>
            {ORDER_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="dr-group">
          <button type="button" className="dr-btn dr-icon" aria-label="Zoom out" onClick={() => setZoomBy(1 / 1.25)}>
            −
          </button>
          <button type="button" className="dr-btn" onClick={() => setZoom(null)} title="Fit to screen">
            {Math.round(ppu * 100)}%
          </button>
          <button type="button" className="dr-btn dr-icon" aria-label="Zoom in" onClick={() => setZoomBy(1.25)}>
            +
          </button>
        </div>
      </div>

      <div className="dr-main">
        <div className="dr-stage">
          <div
            className="dr-page"
            ref={pageRef}
            style={{
              width: zoom ? shownDoc.page.width * zoom : `min(100%, calc((100vh - 190px) * ${ratio}))`,
              aspectRatio: `${shownDoc.page.width} / ${shownDoc.page.height}`,
            }}
          >
            <div className="dr-art" dangerouslySetInnerHTML={{ __html: svg }} />
            <svg
              ref={overlayRef}
              className="dr-overlay"
              viewBox={`0 0 ${shownDoc.page.width} ${shownDoc.page.height}`}
              style={{ cursor }}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              {selectedObjs.map((o) => {
                const b: Bounds = getBounds(o);
                return (
                  <rect
                    key={o.id}
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    fill="none"
                    stroke="#107C41"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                );
              })}
              {canResize
                ? corners.map((c) => (
                    <rect
                      key={c.id}
                      x={c.x - hs / 2}
                      y={c.y - hs / 2}
                      width={hs}
                      height={hs}
                      fill="#fff"
                      stroke="#107C41"
                      strokeWidth={1.5}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                  ))
                : null}
              {box && selectedObjs.length > 0 && selectedObjs.every((o) => !o.locked) ? (
                <g pointerEvents="none">
                  <line x1={box.x + box.w / 2} y1={box.y} x2={box.x + box.w / 2} y2={box.y - 24 / ppu} stroke="#107C41" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                  <circle cx={box.x + box.w / 2} cy={box.y - 24 / ppu} r={6 / ppu} fill="#fff" stroke="#107C41" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                </g>
              ) : null}
            </svg>
          </div>
        </div>

        <aside className="dr-panel" aria-label="Properties">
          <h2>{selectedIds.length > 0 ? `Selected: ${selectedIds.length}` : "New shapes"}</h2>
          <div className="dr-field">
            <span>Fill</span>
            <span className="dr-row">
              <input type="color" aria-label="Fill colour" value={toHex(shown.fill, "#ffffff")} onChange={(e) => styleChange({ fill: e.target.value }, "fill")} />
              <label>
                <input type="checkbox" checked={shown.fill === "none"} onChange={(e) => styleChange({ fill: e.target.checked ? "none" : "#FFFFFF" }, "fill-none")} /> None
              </label>
            </span>
          </div>
          <div className="dr-field">
            <span>Outline</span>
            <span className="dr-row">
              <input type="color" aria-label="Outline colour" value={toHex(shown.stroke, "#1b1450")} onChange={(e) => styleChange({ stroke: e.target.value }, "stroke")} />
              <label>
                <input type="checkbox" checked={shown.stroke === "none"} onChange={(e) => styleChange({ stroke: e.target.checked ? "none" : "#1B1450" }, "stroke-none")} /> None
              </label>
            </span>
          </div>
          <label className="dr-field">
            Width
            <input type="range" min={0} max={40} step={1} value={Math.min(40, shown.strokeWidth)} onChange={(e) => styleChange({ strokeWidth: Number(e.target.value) }, "width")} />
          </label>
          <label className="dr-field">
            Line style
            <select className="dr-select" value={shown.dash} onChange={(e) => styleChange({ dash: e.target.value as DrawStyle["dash"] }, "dash")}>
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </label>
          <label className="dr-field">
            Opacity
            <input type="range" min={0.05} max={1} step={0.05} value={shown.opacity} onChange={(e) => styleChange({ opacity: Number(e.target.value) }, "opacity")} />
          </label>

          <h2>Text</h2>
          {single && single.type === "text" ? (
            <textarea
              ref={textRef}
              className="dr-textarea"
              aria-label="Text content"
              maxLength={5000}
              value={single.text ?? ""}
              onChange={(e) => setTextValue(single.id, e.target.value)}
            />
          ) : null}
          <label className="dr-field">
            Size
            <input type="number" min={6} max={400} value={Math.round(shown.fontSize)} onChange={(e) => styleChange({ fontSize: Number(e.target.value) || 24 }, "size")} />
          </label>
          <label className="dr-field">
            Font
            <select className="dr-select" value={shown.fontFamily} onChange={(e) => styleChange({ fontFamily: e.target.value as DrawStyle["fontFamily"] }, "font")}>
              {FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f === "sans" ? "Sans-serif" : f === "serif" ? "Serif" : "Monospace"}
                </option>
              ))}
            </select>
          </label>
          <div className="dr-row">
            <button type="button" className="dr-btn" aria-pressed={shown.bold} onClick={() => styleChange({ bold: !shown.bold }, "bold")}>
              Bold
            </button>
            <button type="button" className="dr-btn" aria-pressed={shown.italic} onClick={() => styleChange({ italic: !shown.italic }, "italic")}>
              Italic
            </button>
          </div>
          <label className="dr-field">
            Align
            <select className="dr-select" value={shown.align} onChange={(e) => styleChange({ align: e.target.value as DrawStyle["align"] }, "text-align")}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </label>

          <h2>Page</h2>
          <label className="dr-field">
            Size
            <select
              className="dr-select"
              value={PAGE_PRESETS.find((p) => p.width === doc.page.width && p.height === doc.page.height)?.id ?? ""}
              onChange={(e) => {
                const preset = PAGE_PRESETS.find((p) => p.id === e.target.value);
                if (preset) apply({ ...doc, page: { width: preset.width, height: preset.height } });
              }}
            >
              <option value="" disabled>
                Custom
              </option>
              {PAGE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <p className="dr-status">{status || "Changes save automatically on this device."}</p>
        </aside>
      </div>
    </div>
  );
}
