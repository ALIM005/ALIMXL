"use client";
// ALIMXL Creative editor. Layout follows the approved design: menu bar + suite links, document tab,
// context bar, left tools, SVG canvas, right panels (Layers, Properties, Align, Templates, Typography), status bar.
// Engine logic lives in lib/creative/*; this file only wires events.
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { activeLayer, addLayer, addObject, commit, createHistory, deleteObjects, duplicateObjects, hitTest, moveObjects, redo, removeLayer, reorder, setLayer, undo, updateObject } from "../lib/creative/creative-ops.mjs";
import { createDocument, createObject } from "../lib/creative/creative-model.mjs";
import { alignDeltas, candidatesFor, selectionBounds, snapBox } from "../lib/creative/creative-snap.mjs";
import { createView, fitBox, panBy, toWorld, zoomAt } from "../lib/creative/creative-view.mjs";
import { closeHit, pathToD, penPoint } from "../lib/creative/creative-path.mjs";
import { PRINT_TEMPLATES, artboardFromTemplate } from "../lib/creative/creative-templates.mjs";
import { artboardToSvg } from "../lib/creative/creative-svg.mjs";
import { CREATIVE_CSS } from "./creative-css";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Tool = "select" | "rect" | "ellipse" | "pen" | "text" | "hand";
const TOOLS: { id: Tool; icon: string; tip: string }[] = [
  { id: "select", icon: "↖", tip: "Selection (V)" }, { id: "pen", icon: "✒", tip: "Pen (P)" },
  { id: "rect", icon: "▭", tip: "Rectangle (R)" }, { id: "ellipse", icon: "◯", tip: "Ellipse (E)" },
  { id: "text", icon: "T", tip: "Type (T)" }, { id: "hand", icon: "✋", tip: "Hand (H)" },
];
const SUITE: [string, string][] = [["Write", "/write"], ["Present", "/present"], ["Draw", "/draw"], ["Spreadsheet", "/"], ["Photo Studio", "/photo-studio"]];
const FONTS = ["Noto Sans Bengali", "Noto Sans", "Arial", "Times New Roman"];

function Menu({ label, items }: { label: string; items: [string, (() => void) | null, string?][] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cr-menu" onMouseLeave={() => setOpen(false)}>
      <button onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className="cr-drop">{items.map(([t, fn, k]) => (
        <button key={t} disabled={!fn} onClick={() => { setOpen(false); fn?.(); }}><span>{t}</span><span>{k}</span></button>
      ))}</div>}
    </div>
  );
}

export default function CreativeEditor({ initial, onClose }: { initial: any; onClose: () => void }) {
  const router = useRouter();
  const [hist, setHist] = useState(() => createHistory({ ...initial, activeLayerId: initial.activeLayerId ?? initial.layers[0].id }));
  const [view, setView] = useState(createView);
  const [tool, setTool] = useState<Tool>("select");
  const [sel, setSel] = useState<string[]>([]);
  const [guides, setGuides] = useState<{ axis: string; at: number }[]>([]);
  const [draft, setDraft] = useState<any>(null);
  const [pen, setPen] = useState<any[]>([]);
  const [snapOn, setSnapOn] = useState(true);
  const drag = useRef<any>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const doc: any = hist.present;
  const ab = doc.artboards[0];
  const all: any[] = doc.layers.flatMap((l: any) => l.objects);
  const picked = sel.length === 1 ? all.find((o) => o.id === sel[0]) : null;

  const apply = (next: any) => setHist((h: any) => commit(h, next));
  const world = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    return toWorld(view, e.clientX - r.left, e.clientY - r.top);
  };
  const fit = () => { const r = svgRef.current?.getBoundingClientRect(); if (r) setView(fitBox(view, ab, r.width, r.height)); };
  const patch = (p: any) => picked && apply(updateObject(doc, picked.id, p));

  function down(e: React.PointerEvent) {
    const p = world(e);
    if (e.button === 1 || tool === "hand" || e.altKey) { drag.current = { kind: "pan", x: e.clientX, y: e.clientY }; return; }
    if (tool === "pen") { if (closeHit(pen, p.x, p.y, 3 / view.scale)) finishPen(true); else setPen([...pen, penPoint(p.x, p.y)]); return; }
    if (tool === "text") {
      const t = createObject("text", { x: p.x, y: p.y, w: 60, h: 12, text: "বাংলা লেখা", fontSize: 10 });
      apply(addObject(doc, t)); setSel([t.id]); setTool("select"); return;
    }
    if (tool === "select") {
      const id = hitTest(doc, p.x, p.y, 1 / view.scale);
      setSel(id ? (e.shiftKey ? [...sel, id] : [id]) : []);
      if (id) drag.current = { kind: "move", last: p, ids: [id], before: doc };
      return;
    }
    drag.current = { kind: "draw", a: p };
  }
  function move(e: React.PointerEvent) {
    const d = drag.current; if (!d) return;
    if (d.kind === "pan") { setView((v: any) => panBy(v, e.clientX - d.x, e.clientY - d.y)); d.x = e.clientX; d.y = e.clientY; return; }
    const p = world(e);
    if (d.kind === "draw") setDraft({ x: Math.min(d.a.x, p.x), y: Math.min(d.a.y, p.y), w: Math.abs(p.x - d.a.x), h: Math.abs(p.y - d.a.y) });
    if (d.kind === "move") {
      const o = all.find((x) => x.id === d.ids[0]); if (!o) return;
      const dx = p.x - d.last.x, dy = p.y - d.last.y;
      const s = snapOn ? snapBox({ ...o, x: o.x + dx, y: o.y + dy }, candidatesFor(doc, ab, d.ids), 4 / view.scale) : { dx: 0, dy: 0, guides: [] };
      setHist((h: any) => ({ ...h, present: moveObjects(h.present, d.ids, dx + s.dx, dy + s.dy) }));
      d.last = { x: p.x + s.dx, y: p.y + s.dy }; setGuides(s.guides);
    }
  }
  function up() {
    const d = drag.current; drag.current = null; setGuides([]);
    if (d?.kind === "draw" && draft && draft.w > 0.5 && draft.h > 0.5) {
      const o = createObject(tool === "ellipse" ? "ellipse" : "rect", { ...draft, fill: "#2563eb", stroke: null });
      apply(addObject(doc, o)); setSel([o.id]);
    }
    if (d?.kind === "move") setHist((h: any) => (h.present === d.before ? h : { past: [...h.past, d.before].slice(-100), present: h.present, future: [] }));
    setDraft(null);
  }
  function finishPen(closed: boolean) {
    if (pen.length > 1) {
      const xs = pen.map((n) => n.x), ys = pen.map((n) => n.y), x = Math.min(...xs), y = Math.min(...ys);
      const o = createObject("path", { nodes: pen, closed, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, fill: closed ? "#f59e0b" : null, stroke: "#111827", strokeWidth: 0.5 });
      apply(addObject(doc, o)); setSel([o.id]);
    }
    setPen([]); setTool("select");
  }
  function wheel(e: React.WheelEvent) {
    const r = svgRef.current!.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) setView((v: any) => zoomAt(v, e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.1 : 1 / 1.1));
    else setView((v: any) => panBy(v, -e.deltaX, -e.deltaY));
  }
  const doUndo = () => setHist((h: any) => undo(h));
  const doRedo = () => setHist((h: any) => redo(h));
  const doDelete = () => { if (sel.length) { apply(deleteObjects(doc, sel)); setSel([]); } };
  function key(e: React.KeyboardEvent) {
    if ((e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "SELECT") return;
    const c = e.ctrlKey || e.metaKey;
    if (c && e.key === "z") { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if (c && e.key === "y") doRedo();
    else if (c && e.key === "d") { e.preventDefault(); apply(duplicateObjects(doc, sel)); }
    else if (e.key === "Delete") doDelete();
    else if (e.key === "Enter" && tool === "pen") finishPen(false);
    else if (!c) { const m: Record<string, Tool> = { v: "select", r: "rect", e: "ellipse", p: "pen", t: "text", h: "hand" }; if (m[e.key]) setTool(m[e.key]); }
  }
  function download(name: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: name }).click(); URL.revokeObjectURL(url);
  }
  const exportSvg = () => download(`${doc.name}.svg`, new Blob([artboardToSvg(doc, ab, { bleed: true, cropMarks: true })], { type: "image/svg+xml" }));
  const saveFile = () => download(`${doc.name}.alimxl-creative.json`, new Blob([JSON.stringify(doc)], { type: "application/json" }));
  const align = (mode: string) => {
    const objs = all.filter((o) => sel.includes(o.id)); if (!objs.length) return;
    const to = objs.length > 1 ? selectionBounds(objs) : ab;
    let next = doc; for (const d of alignDeltas(objs, mode, to)) next = moveObjects(next, [d.id], d.dx, d.dy);
    apply(next);
  };
  const newFromTemplate = (id: string) => { const a = artboardFromTemplate(id); if (a) { setHist(createHistory(createDocument({ name: a.name, artboard: a }))); setSel([]); } };

  const rendered = useMemo(() => doc.layers.filter((l: any) => l.visible).map((l: any) => (
    <g key={l.id}>{l.objects.map((o: any) => {
      const common = { fill: o.fill ?? "none", stroke: o.stroke ?? "none", strokeWidth: o.strokeWidth, opacity: o.opacity };
      const rot = o.rotation ? `rotate(${o.rotation} ${o.x + o.w / 2} ${o.y + o.h / 2})` : undefined;
      if (o.type === "rect") return <rect key={o.id} {...common} x={o.x} y={o.y} width={o.w} height={o.h} transform={rot} />;
      if (o.type === "ellipse") return <ellipse key={o.id} {...common} cx={o.x + o.w / 2} cy={o.y + o.h / 2} rx={o.w / 2} ry={o.h / 2} transform={rot} />;
      if (o.type === "path") return <path key={o.id} {...common} d={pathToD(o.nodes, o.closed)} transform={rot} />;
      const ax = o.align === "center" ? o.x + o.w / 2 : o.align === "right" ? o.x + o.w : o.x;
      return <text key={o.id} x={ax} y={o.y + o.fontSize} fontSize={o.fontSize} fontFamily={o.fontFamily} fontWeight={o.fontWeight} fill={o.fill} opacity={o.opacity} textAnchor={o.align === "center" ? "middle" : o.align === "right" ? "end" : "start"} transform={rot}>{o.text}</text>;
    })}</g>
  )), [doc]);

  const num = (v: number) => Math.round(v * 100) / 100;
  const sw = 1 / view.scale;
  return (
    <div className="cr-root" tabIndex={0} onKeyDown={key}>
      <style>{CREATIVE_CSS}</style>
      <div className="cr-bar">
        <span className="cr-brand">ALIMXL Creative</span>
        <Menu label="File" items={[["New / Home", onClose], ["Save", saveFile], ["Export SVG (bleed + crop marks)", exportSvg], ["Export PDF", null, "soon"]]} />
        <Menu label="Edit" items={[["Undo", doUndo, "Ctrl+Z"], ["Redo", doRedo, "Ctrl+Y"], ["Duplicate", () => apply(duplicateObjects(doc, sel)), "Ctrl+D"], ["Delete", doDelete, "Del"]]} />
        <Menu label="Object" items={[["Bring to Front", () => sel[0] && apply(reorder(doc, sel[0], "front"))], ["Send to Back", () => sel[0] && apply(reorder(doc, sel[0], "back"))], ["Group", null, "soon"]]} />
        <Menu label="Type" items={[["Insert Text", () => setTool("text"), "T"]]} />
        <Menu label="View" items={[["Fit Artboard", fit], ["Zoom In", () => setView((v: any) => zoomAt(v, 400, 300, 1.25))], ["Zoom Out", () => setView((v: any) => zoomAt(v, 400, 300, 0.8))], [snapOn ? "Snapping: On" : "Snapping: Off", () => setSnapOn(!snapOn)]]} />
        <Menu label="Window" items={[["Fit Artboard", fit]]} />
        <Menu label="Help" items={[["Shortcuts: V R E P T H, Ctrl+Z/Y/D, Del, Alt+drag = pan, Ctrl+wheel = zoom", null]]} />
        <span className="cr-spacer" />
        <Menu label="ALIMXL Suite" items={[["Home", () => router.push("/")], ...SUITE.map(([n, h]) => [n, () => router.push(h)] as [string, () => void])]} />
        {SUITE.map(([n, h]) => <button key={n} className="cr-mod" onClick={() => router.push(h)}>{n}</button>)}
        <span className="cr-mod cur">Creative</span>
      </div>
      <div className="cr-tabs"><span className="cr-tab">{doc.name} (Vector &amp; Print Studio)</span></div>
      <div className="cr-ctx">
        <span>{picked ? picked.type : "No selection"}</span>
        {picked && <>
          <label>Fill <input type="color" value={picked.fill ?? "#ffffff"} onChange={(e) => patch({ fill: e.target.value })} /></label>
          <label>Stroke <input type="color" value={picked.stroke ?? "#000000"} onChange={(e) => patch({ stroke: e.target.value })} /></label>
          <label>Width <input type="number" min={0} step={0.1} value={picked.strokeWidth} onChange={(e) => patch({ strokeWidth: +e.target.value })} /></label>
          <label>Opacity <input type="number" min={0} max={100} value={Math.round(picked.opacity * 100)} onChange={(e) => patch({ opacity: +e.target.value / 100 })} /></label>
        </>}
        <label><input type="checkbox" checked={snapOn} onChange={(e) => setSnapOn(e.target.checked)} /> Snap to objects / guides</label>
      </div>
      <div className="cr-main">
        <div className="cr-tools">
          {TOOLS.map((t) => <button key={t.id} title={t.tip} className={`cr-btn${tool === t.id ? " on" : ""}`} onClick={() => setTool(t.id)}>{t.icon}</button>)}
        </div>
        <div className="cr-canvas">
          <svg ref={svgRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onWheel={wheel}>
            <g transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}>
              <rect x={ab.x - ab.bleed} y={ab.y - ab.bleed} width={ab.w + ab.bleed * 2} height={ab.h + ab.bleed * 2} fill="#ef4444" opacity={0.18} />
              <rect x={ab.x} y={ab.y} width={ab.w} height={ab.h} fill="#ffffff" />
              {rendered}
              <rect x={ab.x + ab.safe} y={ab.y + ab.safe} width={ab.w - ab.safe * 2} height={ab.h - ab.safe * 2} fill="none" stroke="#22c55e" strokeWidth={sw} strokeDasharray={`${4 * sw} ${3 * sw}`} />
              {all.filter((o) => sel.includes(o.id)).map((o) => <rect key={o.id} x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke="#38bdf8" strokeWidth={1.5 * sw} />)}
              {draft && <rect x={draft.x} y={draft.y} width={draft.w} height={draft.h} fill="none" stroke="#38bdf8" strokeWidth={sw} />}
              {pen.length > 0 && <path d={pathToD(pen)} fill="none" stroke="#38bdf8" strokeWidth={sw} />}
              {guides.map((g, i) => g.axis === "x"
                ? <line key={i} x1={g.at} x2={g.at} y1={-1e4} y2={1e4} stroke="#ec4899" strokeWidth={sw} />
                : <line key={i} y1={g.at} y2={g.at} x1={-1e4} x2={1e4} stroke="#ec4899" strokeWidth={sw} />)}
            </g>
          </svg>
        </div>
        <div className="cr-side">
          <section className="cr-panel"><h3>Layers</h3><div className="cr-body">
            <div>
              <button className="cr-btn" onClick={() => apply(addLayer(doc))}>+ New</button>
              <button className="cr-btn" onClick={() => apply(removeLayer(doc, activeLayer(doc).id))}>Delete</button>
            </div>
            {[...doc.layers].reverse().map((l: any) => (
              <div key={l.id} className={`cr-layer${l.id === activeLayer(doc).id ? " act" : ""}`} onClick={() => apply({ ...doc, activeLayerId: l.id })}>
                <button className="cr-btn" onClick={(e) => { e.stopPropagation(); apply(setLayer(doc, l.id, { visible: !l.visible })); }}>{l.visible ? "👁" : "–"}</button>
                <button className="cr-btn" onClick={(e) => { e.stopPropagation(); apply(setLayer(doc, l.id, { locked: !l.locked })); }}>{l.locked ? "🔒" : "🔓"}</button>
                <span>{l.name} ({l.objects.length})</span>
              </div>
            ))}
          </div></section>
          <section className="cr-panel"><h3>Properties &amp; Transform</h3><div className="cr-body">
            {picked ? <div className="cr-grid2">
              {(["x", "y", "w", "h"] as const).map((k) => (
                <label key={k}>{k.toUpperCase()} <input type="number" step={0.1} value={num(picked[k])} onChange={(e) => patch({ [k]: +e.target.value })} /></label>
              ))}
              <label>Rot <input type="number" value={picked.rotation} onChange={(e) => patch({ rotation: +e.target.value })} /></label>
            </div> : <span>Select an object</span>}
          </div></section>
          <section className="cr-panel"><h3>Pathfinder &amp; Align</h3><div className="cr-body">
            <div className="cr-grid2">
              {([["left", "Left"], ["hcenter", "Center H"], ["right", "Right"], ["top", "Top"], ["vcenter", "Center V"], ["bottom", "Bottom"]] as const).map(([m, t]) => (
                <button key={m} className="cr-btn" disabled={!sel.length} onClick={() => align(m)}>{t}</button>
              ))}
            </div>
            <div className="cr-grid2">{["Unite", "Minus Front", "Intersect", "Exclude"].map((t) => <button key={t} className="cr-btn" disabled title="Planned">{t}</button>)}</div>
          </div></section>
          <section className="cr-panel"><h3>ALIMXL Templates</h3><div className="cr-body"><div className="cr-tpl">
            {PRINT_TEMPLATES.map((t: any) => <button key={t.id} onClick={() => newFromTemplate(t.id)}>{t.label}<br /><small>{t.w} x {t.h} mm</small></button>)}
          </div></div></section>
          <section className="cr-panel"><h3>Fonts / Typography</h3><div className="cr-body">
            {picked?.type === "text" ? <>
              <label>Text <input value={picked.text} onChange={(e) => patch({ text: e.target.value })} /></label>
              <label>Font <select value={picked.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></label>
              <label>Size (mm) <input type="number" min={1} step={0.5} value={picked.fontSize} onChange={(e) => patch({ fontSize: +e.target.value })} /></label>
              <label>Weight <select value={picked.fontWeight} onChange={(e) => patch({ fontWeight: +e.target.value })}><option value={400}>Regular</option><option value={700}>Bold</option></select></label>
              <label>Align <select value={picked.align} onChange={(e) => patch({ align: e.target.value })}><option>left</option><option>center</option><option>right</option></select></label>
            </> : <span>Select a text object (T tool: click canvas)</span>}
          </div></section>
        </div>
      </div>
      <div className="cr-status">
        <span>{Math.round(view.scale / 3.78 * 100)}%</span><span>Unit: mm</span>
        <span>Artboard {ab.w} x {ab.h} mm</span><span>Bleed {ab.bleed} mm</span><span>Objects {all.length}</span><span>Tool: {tool}</span>
        <span className="cr-spacer" /><button className="cr-btn" onClick={fit}>Fit</button>
      </div>
    </div>
  );
}
