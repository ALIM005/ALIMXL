"use client";
// ALIMXL Creative editor shell. Everything visible here is DRIVEN BY REGISTRIES in lib/creative/ui:
//   commands-spec.mjs (what can be done), menus.mjs (menu bar), tool-registry.mjs (toolbox), panels.mjs (right panels).
// To add a feature: add its command/tool there, write the engine function + test in lib/creative, then bind a handler below.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { activeLayer, addLayer, addObject, commit, createHistory, deleteObjects, duplicateObjects, hitTest, moveObjects, redo, removeLayer, reorder, setLayer, undo, updateObject } from "../lib/creative/creative-ops.mjs";
import { createObject, createPrintDocument, normalizeDocument, uid } from "../lib/creative/creative-model.mjs";
import { alignDeltas, candidatesFor, selectionBounds, snapBox } from "../lib/creative/creative-snap.mjs";
import { createView, fitBox, panBy, toWorld, zoomAt } from "../lib/creative/creative-view.mjs";
import { closeHit, pathToD, penPoint } from "../lib/creative/creative-path.mjs";
import { PRINT_TEMPLATES, artboardFromTemplate } from "../lib/creative/creative-templates.mjs";
import { artboardToSvg } from "../lib/creative/creative-svg.mjs";
import { COMMANDS, commandById } from "../lib/creative/ui/commands-spec.mjs";
import { MENUS } from "../lib/creative/ui/menus.mjs";
import { PANELS } from "../lib/creative/ui/panels.mjs";
import { TOOLS, toolByKey } from "../lib/creative/ui/tool-registry.mjs";
import { buildShortcutMap, normalizeShortcut, shortcutOf } from "../lib/creative/ui/shortcuts.mjs";
import { DEFAULT_SWATCHES, cmykLabel } from "../lib/creative/core/color.mjs";
import { FLOORS, floorProgress } from "../lib/creative/core/features.mjs";
import { CREATIVE_CSS } from "./creative-css";
import CreativeRulers from "./CreativeRulers";
import CreativeNewDialog from "./CreativeNewDialog";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SUITE: [string, string][] = [["Write", "/write"], ["Present", "/present"], ["Draw", "/draw"], ["Spreadsheet", "/"], ["Photo Studio", "/photo-studio"]];
const FONTS = ["Noto Sans Bengali", "Noto Sans", "Arial", "Times New Roman"];
const SHORTCUTS = buildShortcutMap(COMMANDS as any);
const PX_PER_MM = 96 / 25.4;

type MenuItem = { key: string; label: string; shortcut?: string; disabled?: boolean; checked?: boolean; run?: () => void } | "-";

function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cr-menu" onMouseLeave={() => setOpen(false)}>
      <button onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className="cr-drop">{items.map((it, i) => it === "-" ? <hr key={`s${i}`} /> : (
        <button key={it.key} disabled={it.disabled} onClick={() => { setOpen(false); it.run?.(); }}>
          <span>{it.checked === undefined ? "" : it.checked ? "✓ " : "   "}{it.label}</span>
          <span className="cr-key">{it.disabled ? "soon" : it.shortcut}</span>
        </button>
      ))}</div>}
    </div>
  );
}

function Panel({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="cr-panel">
      <h3 onClick={onToggle}><span>{title}</span><span>{open ? "−" : "+"}</span></h3>
      {open && <div className="cr-body">{children}</div>}
    </section>
  );
}

export default function CreativeEditor({ initial }: { initial: any }) {
  const router = useRouter();
  const [hist, setHist] = useState<any>(() => createHistory({ ...initial, activeLayerId: initial.activeLayerId ?? initial.layers[0].id }));
  const [view, setView] = useState<any>(createView);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [fitted, setFitted] = useState(false);
  const [tool, setTool] = useState("select");
  const [sel, setSel] = useState<string[]>([]);
  const [guides, setGuides] = useState<{ axis: string; at: number }[]>([]);
  const [draft, setDraft] = useState<any>(null);
  const [pen, setPen] = useState<any[]>([]);
  const [snap, setSnap] = useState({ objects: true, grid: false, guides: true });
  const [rulers, setRulers] = useState(true);
  const [showBleed, setShowBleed] = useState(true);
  const [style, setStyle] = useState({ fill: "#2563eb", stroke: "#111827", strokeWidth: 0.5 });
  const [panelOpen, setPanelOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(PANELS.map((p: any) => [p.id, p.open])));
  const [panelShown, setPanelShown] = useState<Record<string, boolean>>(() => Object.fromEntries(PANELS.map((p: any) => [p.id, true])));
  const [modal, setModal] = useState<"shortcuts" | "about" | null>(null);
  const [newOpen, setNewOpen] = useState(true);
  const saved = useRef<any>(null);
  const drag = useRef<any>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const clip = useRef<any[]>([]);
  const doc: any = hist.present;
  const ab = doc.artboards[0];
  const all: any[] = doc.layers.flatMap((l: any) => l.objects);
  const picked = sel.length === 1 ? all.find((o) => o.id === sel[0]) : null;
  const sw = 1 / view.scale;

  const apply = (next: any) => setHist((h: any) => commit(h, next));
  const patch = (p: any) => { if (picked) apply(updateObject(doc, picked.id, p)); };
  const world = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    return toWorld(view, e.clientX - r.left, e.clientY - r.top);
  };
  const fit = (w = size.w, h = size.h) => {
    if (w < 50 || h < 50) return;
    setView(fitBox(view, { x: ab.x - ab.bleed, y: ab.y - ab.bleed, w: ab.w + ab.bleed * 2, h: ab.h + ab.bleed * 2 }, w, h, 40));
  };

  // Measure the canvas and fit the artboard when the editor opens (and when the window changes size before first fit).
  useEffect(() => {
    const el = stageRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!fitted && size.w > 50 && size.h > 50) { fit(size.w, size.h); setFitted(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, fitted]);

  function download(name: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: name }).click(); URL.revokeObjectURL(url);
  }
  async function exportPng() {
    try {
      const svg = artboardToSvg(doc, ab, { bleed: false });
      const w = Math.min(8000, Math.round((ab.w / 25.4) * 300)), h = Math.max(1, Math.round((w * ab.h) / ab.w));
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      const img = new Image();
      await new Promise((res, rej) => { img.onload = () => res(null); img.onerror = rej; img.src = url; });
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d"); if (!g) return;
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      c.toBlob((b) => { if (b) download(`${doc.name}.png`, b); }, "image/png");
    } catch { alert("PNG তৈরি করা যায়নি"); }
  }
  const selected = () => all.filter((o) => sel.includes(o.id));
  const zoomCenter = (f: number) => setView((v: any) => zoomAt(v, size.w / 2, size.h / 2, f));
  const order = (dir: string) => { let d = doc; for (const id of sel) d = reorder(d, id, dir); apply(d); };
  const copy = () => { clip.current = JSON.parse(JSON.stringify(selected())); };
  const del = () => { if (sel.length) { apply(deleteObjects(doc, sel)); setSel([]); } };
  const paste = () => {
    let d = doc; const ids: string[] = [];
    for (const o of clip.current) { const c = { ...JSON.parse(JSON.stringify(o)), id: uid() }; ids.push(c.id); d = addObject(d, c); }
    apply(moveObjects(d, ids, 5, 5)); setSel(ids);
  };

  // Command id -> handler. A command with no handler stays greyed out even if marked ready.
  const handlers: Record<string, () => void> = {
    "file.new": () => setNewOpen((o) => !o),
    "file.save": () => { saved.current = doc; download(`${doc.name}.alimxl-creative.json`, new Blob([JSON.stringify(doc)], { type: "application/json" })); },
    "file.exportSvg": () => download(`${doc.name}.svg`, new Blob([artboardToSvg(doc, ab, { bleed: true, cropMarks: true })], { type: "image/svg+xml" })),
    "file.exportPng": () => { void exportPng(); },
    "edit.undo": () => setHist((h: any) => undo(h)), "edit.redo": () => setHist((h: any) => redo(h)), "edit.redo2": () => setHist((h: any) => redo(h)),
    "edit.cut": () => { copy(); del(); }, "edit.copy": copy, "edit.paste": paste,
    "edit.duplicate": () => apply(duplicateObjects(doc, sel)), "edit.delete": del,
    "edit.selectAll": () => setSel(doc.layers.filter((l: any) => l.visible && !l.locked).flatMap((l: any) => l.objects.map((o: any) => o.id))),
    "edit.deselect": () => { setSel([]); setPen([]); setNewOpen(false); },
    "object.front": () => order("front"), "object.forward": () => order("up"), "object.backward": () => order("down"), "object.back": () => order("back"),
    "type.insert": () => setTool("type"),
    "view.zoomIn": () => zoomCenter(1.25), "view.zoomOut": () => zoomCenter(0.8), "view.fit": () => fit(),
    "view.actual": () => setView((v: any) => zoomAt(v, size.w / 2, size.h / 2, PX_PER_MM / v.scale)),
    "view.rulers": () => setRulers(!rulers), "view.bleed": () => setShowBleed(!showBleed),
    "view.snapObjects": () => setSnap({ ...snap, objects: !snap.objects }), "view.snapGrid": () => setSnap({ ...snap, grid: !snap.grid }), "view.snapGuides": () => setSnap({ ...snap, guides: !snap.guides }),
    "help.shortcuts": () => setModal("shortcuts"), "help.about": () => setModal("about"),
  };
  const checks: Record<string, boolean> = { "view.rulers": rulers, "view.bleed": showBleed, "view.snapObjects": snap.objects, "view.snapGrid": snap.grid, "view.snapGuides": snap.guides };

  const menus = (MENUS as unknown as any[]).map((m) => {
    const items: MenuItem[] = m.id === "window"
      ? (PANELS as unknown as any[]).map((p) => ({ key: p.id, label: p.title, checked: panelShown[p.id], disabled: p.status !== "ready", run: () => setPanelShown({ ...panelShown, [p.id]: !panelShown[p.id] }) }))
      : m.items.map((id: string, i: number): MenuItem => {
        if (id === "-") return "-";
        const c: any = commandById(id);
        return { key: `${id}${i}`, label: c.label, shortcut: c.shortcut, checked: id in checks ? checks[id] : undefined, disabled: !handlers[id] || c.status === "planned", run: handlers[id] };
      });
    return <Menu key={m.id} label={m.label} items={items} />;
  });

  function down(e: React.PointerEvent) {
    const p = world(e);
    if (e.button === 1 || tool === "hand" || e.altKey) { drag.current = { kind: "pan", x: e.clientX, y: e.clientY }; return; }
    if (tool === "zoom") { setView((v: any) => zoomAt(v, e.clientX - svgRef.current!.getBoundingClientRect().left, e.clientY - svgRef.current!.getBoundingClientRect().top, e.shiftKey ? 0.7 : 1.5)); return; }
    if (tool === "pen") { if (closeHit(pen, p.x, p.y, 3 / view.scale)) finishPen(true); else setPen([...pen, penPoint(p.x, p.y)]); return; }
    if (tool === "type") {
      const t = createObject("text", { x: p.x, y: p.y, w: 60, h: 12, text: "বাংলা লেখা", fontSize: 10 });
      apply(addObject(doc, t)); setSel([t.id]); setTool("select"); return;
    }
    if (tool === "select") {
      const id = hitTest(doc, p.x, p.y, 1 / view.scale);
      const next = id ? (e.shiftKey ? [...sel, id] : sel.includes(id) ? sel : [id]) : e.shiftKey ? sel : [];
      setSel(next);
      if (id) drag.current = { kind: "move", last: p, ids: next, before: doc };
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
      const objs = all.filter((x) => d.ids.includes(x.id)); if (!objs.length) return;
      const dx = p.x - d.last.x, dy = p.y - d.last.y, box = selectionBounds(objs);
      const none = { xs: [] as number[], ys: [] as number[] };
      const cands = snap.objects ? candidatesFor(doc, ab, d.ids) : snap.guides ? candidatesFor({ layers: [] }, ab, []) : none;
      const s = snapBox({ ...box, x: box.x + dx, y: box.y + dy }, cands, 4 / view.scale, snap.grid ? 5 : 0);
      setHist((h: any) => ({ ...h, present: moveObjects(h.present, d.ids, dx + s.dx, dy + s.dy) }));
      d.last = { x: p.x + s.dx, y: p.y + s.dy }; setGuides(s.guides);
    }
  }
  function up() {
    const d = drag.current; drag.current = null; setGuides([]);
    if (d?.kind === "draw" && draft && draft.w > 0.5 && draft.h > 0.5 && (tool === "rect" || tool === "ellipse")) {
      const o = createObject(tool === "ellipse" ? "ellipse" : "rect", { ...draft, ...style });
      apply(addObject(doc, o)); setSel([o.id]);
    }
    if (d?.kind === "move") setHist((h: any) => (h.present === d.before ? h : { past: [...h.past, d.before].slice(-100), present: h.present, future: [] }));
    setDraft(null);
  }
  function finishPen(closed: boolean) {
    if (pen.length > 1) {
      const xs = pen.map((n) => n.x), ys = pen.map((n) => n.y), x = Math.min(...xs), y = Math.min(...ys);
      const o = createObject("path", { nodes: pen, closed, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, fill: closed ? style.fill : null, stroke: style.stroke, strokeWidth: style.strokeWidth });
      apply(addObject(doc, o)); setSel([o.id]);
    }
    setPen([]); setTool("select");
  }
  function wheel(e: React.WheelEvent) {
    const r = svgRef.current!.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) setView((v: any) => zoomAt(v, e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.1 : 1 / 1.1));
    else setView((v: any) => panBy(v, -e.deltaX, -e.deltaY));
  }
  function key(e: React.KeyboardEvent) {
    const t = (e.target as HTMLElement).tagName;
    if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
    const sc = shortcutOf(e as any);
    const id = SHORTCUTS.get(normalizeShortcut(sc));
    if (id && handlers[id]) { e.preventDefault(); handlers[id](); return; }
    if (e.key === "Enter" && tool === "pen") { finishPen(false); return; }
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const tl: any = toolByKey(e.key);
      if (tl && tl.status === "ready") setTool(tl.id);
    }
  }
  const align = (mode: string) => {
    const objs = selected(); if (!objs.length) return;
    const to = objs.length > 1 ? selectionBounds(objs) : ab;
    let next = doc; for (const d of alignDeltas(objs, mode, to)) next = moveObjects(next, [d.id], d.dx, d.dy);
    apply(next);
  };
  const confirmDiscard = () => !(hist.past.length > 0 && saved.current !== doc) || window.confirm("অসংরক্ষিত পরিবর্তন মুছে যাবে। চালিয়ে যাবেন?");
  const newFromTemplate = (id: string) => {
    if (!confirmDiscard()) return;
    const a = artboardFromTemplate(id); if (!a) return;
    setHist(createHistory(createPrintDocument({ name: a.name, artboard: a }))); setSel([]); setFitted(false); setNewOpen(false);
  };
  const openFileDoc = async (file: File) => {
    if (!confirmDiscard()) return;
    try {
      const d: any = normalizeDocument(JSON.parse(await file.text()));
      setHist(createHistory({ ...d, activeLayerId: d.activeLayerId ?? d.layers[0].id })); setSel([]); setFitted(false); setNewOpen(false);
    } catch { alert("ফাইলটি খোলা যায়নি"); }
  };
  const setStyleAndPicked = (p: any) => { setStyle({ ...style, ...p }); if (picked) patch(p); };
  const num = (v: number) => Math.round(v * 100) / 100;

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

  const shown = (id: string) => panelShown[id] !== false;
  const toggle = (id: string) => setPanelOpen({ ...panelOpen, [id]: !panelOpen[id] });
  return (
    <div className="cr-root" tabIndex={0} onKeyDown={key}>
      <style>{CREATIVE_CSS}</style>
      <div className="cr-bar">
        <span className="cr-brand">ALIMXL Creative</span>
        <button className={`cr-btn cr-new${newOpen ? " on" : ""}`} title="New Document (Ctrl+N)" onClick={() => setNewOpen((o) => !o)}>+ New</button>
        {menus}
        <span className="cr-spacer" />
        <span style={{ opacity: 0.7, marginRight: 4 }}>ALIMXL Suite</span>
        {SUITE.map(([n, h]) => <button key={n} className="cr-mod" onClick={() => router.push(h)}>{n}</button>)}
        <span className="cr-mod cur">Creative</span>
      </div>
      <div className="cr-tabs"><span className="cr-tab">ALIMXL Creative | {doc.name} (Vector &amp; Print Studio)</span></div>
      <div className="cr-ctx">
        <b>{picked ? picked.type : sel.length > 1 ? `${sel.length} objects` : "No selection"}</b>
        <label>Fill <input type="color" value={picked?.fill ?? style.fill} onChange={(e) => setStyleAndPicked({ fill: e.target.value })} /></label>
        <label>Stroke <input type="color" value={picked?.stroke ?? style.stroke} onChange={(e) => setStyleAndPicked({ stroke: e.target.value })} /></label>
        <label>Width <input type="number" min={0} step={0.1} value={picked?.strokeWidth ?? style.strokeWidth} onChange={(e) => setStyleAndPicked({ strokeWidth: +e.target.value })} /></label>
        {picked && <label>Opacity <input type="number" min={0} max={100} value={Math.round(picked.opacity * 100)} onChange={(e) => patch({ opacity: +e.target.value / 100 })} /></label>}
        <label><input type="checkbox" checked={snap.grid} onChange={handlers["view.snapGrid"]} /> Snap to Grid</label>
        <label><input type="checkbox" checked={snap.guides} onChange={handlers["view.snapGuides"]} /> Snap to Guides</label>
        <label><input type="checkbox" checked={snap.objects} onChange={handlers["view.snapObjects"]} /> Snap to Objects</label>
        <label>Print Mode <select value={doc.printMode ?? "CMYK"} onChange={(e) => apply({ ...doc, printMode: e.target.value })}><option>CMYK</option><option>RGB</option></select></label>
        <label>Units <select value="mm" disabled><option>mm</option></select></label>
      </div>
      <div className="cr-main">
        <div className="cr-tools">
          {(TOOLS as unknown as any[]).map((t) => (
            <button key={t.id} title={`${t.label} (${t.key})${t.status === "ready" ? "" : " - soon"}`} disabled={t.status !== "ready"} className={`cr-btn${tool === t.id ? " on" : ""}`} onClick={() => setTool(t.id)}>{t.icon}</button>
          ))}
          <div className="cr-fillstroke" title="Fill / Stroke">
            <input type="color" style={{ left: 2, top: 2 }} value={style.stroke} onChange={(e) => setStyleAndPicked({ stroke: e.target.value })} />
            <input type="color" style={{ left: 14, top: 14 }} value={style.fill} onChange={(e) => setStyleAndPicked({ fill: e.target.value })} />
          </div>
        </div>
        <div className="cr-canvas">
          {rulers && <CreativeRulers view={view} width={size.w} height={size.h} />}
          <div className="cr-stage" ref={stageRef} style={rulers ? undefined : { left: 0, top: 0 }}>
            <svg ref={svgRef} className="cr-svg" onPointerDown={down} onPointerMove={move} onPointerUp={up} onDoubleClick={() => tool === "pen" && finishPen(false)} onWheel={wheel} style={{ cursor: tool === "hand" ? "grab" : tool === "select" ? "default" : "crosshair" }}>
              <g transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}>
                {showBleed && <rect x={ab.x - ab.bleed} y={ab.y - ab.bleed} width={ab.w + ab.bleed * 2} height={ab.h + ab.bleed * 2} fill="#ef4444" opacity={0.18} />}
                <rect x={ab.x} y={ab.y} width={ab.w} height={ab.h} fill="#ffffff" />
                {rendered}
                {showBleed && <rect x={ab.x + ab.safe} y={ab.y + ab.safe} width={ab.w - ab.safe * 2} height={ab.h - ab.safe * 2} fill="none" stroke="#22c55e" strokeWidth={sw} strokeDasharray={`${4 * sw} ${3 * sw}`} />}
                {selected().map((o) => <rect key={o.id} x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke="#38bdf8" strokeWidth={1.5 * sw} />)}
                {draft && <rect x={draft.x} y={draft.y} width={draft.w} height={draft.h} fill="none" stroke="#38bdf8" strokeWidth={sw} />}
                {pen.length > 0 && <path d={pathToD(pen)} fill="none" stroke="#38bdf8" strokeWidth={sw} />}
                {guides.map((g, i) => g.axis === "x"
                  ? <line key={i} x1={g.at} x2={g.at} y1={-1e5} y2={1e5} stroke="#ec4899" strokeWidth={sw} />
                  : <line key={i} y1={g.at} y2={g.at} x1={-1e5} x2={1e5} stroke="#ec4899" strokeWidth={sw} />)}
              </g>
            </svg>
          </div>
        </div>
        <div className="cr-side">
          {shown("layers") && <Panel title="Layers" open={panelOpen.layers} onToggle={() => toggle("layers")}>
            <div>
              <button className="cr-btn" onClick={() => apply(addLayer(doc))}>+ New</button>
              <button className="cr-btn" onClick={() => apply(removeLayer(doc, activeLayer(doc).id))}>Delete</button>
            </div>
            {[...doc.layers].reverse().map((l: any) => (
              <div key={l.id} className={`cr-layer${l.id === activeLayer(doc).id ? " act" : ""}`} onClick={() => apply({ ...doc, activeLayerId: l.id })}
                onDoubleClick={() => { const n = window.prompt("Layer name", l.name); if (n) apply(setLayer(doc, l.id, { name: n.slice(0, 80) })); }}>
                <button className="cr-btn" title="Show/hide" onClick={(e) => { e.stopPropagation(); apply(setLayer(doc, l.id, { visible: !l.visible })); }}>{l.visible ? "👁" : "–"}</button>
                <button className="cr-btn" title="Lock" onClick={(e) => { e.stopPropagation(); apply(setLayer(doc, l.id, { locked: !l.locked })); }}>{l.locked ? "🔒" : "🔓"}</button>
                <span>{l.name} ({l.objects.length})</span>
              </div>
            ))}
          </Panel>}
          {shown("properties") && <Panel title="Properties & Transform" open={panelOpen.properties} onToggle={() => toggle("properties")}>
            {picked ? <div className="cr-grid2">
              {(["x", "y", "w", "h"] as const).map((k) => <label key={k}>{k.toUpperCase()} <input type="number" step={0.1} value={num(picked[k])} onChange={(e) => patch({ [k]: +e.target.value })} /></label>)}
              <label>Rot <input type="number" value={picked.rotation} onChange={(e) => patch({ rotation: +e.target.value })} /></label>
              <span>{cmykLabel(picked.fill ?? "#ffffff")}</span>
            </div> : <span>Select an object</span>}
          </Panel>}
          {shown("align") && <Panel title="Pathfinder & Align" open={panelOpen.align} onToggle={() => toggle("align")}>
            <div className="cr-grid3">
              {([["left", "Left"], ["hcenter", "Center H"], ["right", "Right"], ["top", "Top"], ["vcenter", "Center V"], ["bottom", "Bottom"]] as const).map(([m, t]) => (
                <button key={m} className="cr-btn" disabled={!sel.length} onClick={() => align(m)}>{t}</button>
              ))}
            </div>
            <div className="cr-grid2">{["pf.unite", "pf.minusFront", "pf.intersect", "pf.exclude"].map((id) => <button key={id} className="cr-btn" disabled title="Planned">{(commandById(id) as any).label}</button>)}</div>
          </Panel>}
          {shown("swatches") && <Panel title="Color & Swatches" open={panelOpen.swatches} onToggle={() => toggle("swatches")}>
            <div className="cr-sw">{DEFAULT_SWATCHES.map((s: any) => <button key={s.hex} title={`${s.name} ${cmykLabel(s.hex)}`} style={{ background: s.hex }} onClick={() => setStyleAndPicked({ fill: s.hex })} />)}</div>
            <span>Fill: {cmykLabel(picked?.fill ?? style.fill)} ({doc.printMode})</span>
          </Panel>}
          {shown("templates") && <Panel title="ALIMXL Templates" open={panelOpen.templates} onToggle={() => toggle("templates")}>
            <div className="cr-tpl">{PRINT_TEMPLATES.map((t: any) => <button key={t.id} onClick={() => newFromTemplate(t.id)}>{t.label.split(" / ")[0]}<br /><small>{t.w}x{t.h}</small></button>)}</div>
          </Panel>}
          {shown("typography") && <Panel title="Fonts / Typography" open={panelOpen.typography} onToggle={() => toggle("typography")}>
            {picked?.type === "text" ? <>
              <label>Text <input value={picked.text} onChange={(e) => patch({ text: e.target.value })} /></label>
              <label>Font <select value={picked.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></label>
              <label>Size (mm) <input type="number" min={1} step={0.5} value={picked.fontSize} onChange={(e) => patch({ fontSize: +e.target.value })} /></label>
              <label>Weight <select value={picked.fontWeight} onChange={(e) => patch({ fontWeight: +e.target.value })}><option value={400}>Regular</option><option value={700}>Bold</option></select></label>
              <label>Align <select value={picked.align} onChange={(e) => patch({ align: e.target.value })}><option>left</option><option>center</option><option>right</option></select></label>
            </> : <span>Select a text object (T tool: click canvas)</span>}
          </Panel>}
        </div>
      </div>
      <div className="cr-status">
        <span>Zoom {Math.round((view.scale / PX_PER_MM) * 100)}%</span><span>Unit: mm</span>
        <span>Artboard {ab.w} x {ab.h} mm</span><span>Bleed {ab.bleed} mm</span><span>{doc.printMode}</span><span>Objects {all.length}</span>
        <span>Tool: {tool}</span><span className="cr-spacer" /><button className="cr-btn" onClick={() => fit()}>Fit</button>
      </div>
      {newOpen && <>
        <div className="cr-backdrop" onClick={() => setNewOpen(false)} />
        <CreativeNewDialog onClose={() => setNewOpen(false)} onPick={newFromTemplate} onOpenFile={(f) => { void openFileDoc(f); }} />
      </>}
      {modal && <div className="cr-modal" onClick={() => setModal(null)}><div onClick={(e) => e.stopPropagation()}>
        {modal === "shortcuts" ? <>
          <h3>Keyboard Shortcuts</h3>
          <table><tbody>
            {(COMMANDS as unknown as any[]).filter((c) => c.shortcut).map((c) => <tr key={c.id}><td style={{ paddingRight: 24 }}>{c.label}</td><td>{c.shortcut}</td></tr>)}
            {(TOOLS as unknown as any[]).filter((t) => t.status === "ready").map((t) => <tr key={t.id}><td>Tool: {t.label}</td><td>{t.key}</td></tr>)}
          </tbody></table>
        </> : <>
          <h3>ALIMXL Creative - building plan</h3>
          {floorProgress().map((f: any) => <p key={f.floor}>Floor {f.floor} - {(FLOORS as any)[f.floor]}: {f.percent}% ({f.done} done, {f.partial} partial, {f.planned} planned)</p>)}
        </>}
        <button className="cr-btn" onClick={() => setModal(null)}>Close</button>
      </div></div>}
    </div>
  );
}
