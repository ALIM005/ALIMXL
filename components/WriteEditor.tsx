"use client";

import Link from "next/link";
import {
  useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode,
} from "react";
import { useEditor, EditorContent, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle, Color, FontFamily, FontSize, LineHeight } from "@tiptap/extension-text-style";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { Extension, Node as TiptapNode } from "@tiptap/core";
import ImageExt from "@tiptap/extension-image";
import { Plugin, PluginKey, TextSelection, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import {
  ArrowLeft, Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered,
  Quote, AlignLeft, AlignCenter, AlignRight, AlignJustify, Undo2, Redo2, Table as TableIcon,
  Minus, Highlighter, Eraser, Download, Printer, FileText, FilePlus, Plus, X, Link2,
  ListChecks, Subscript as SubIcon, Superscript as SupIcon, IndentIncrease, IndentDecrease,
} from "lucide-react";
import { buildDocxBlob } from "../lib/write-docx";
import { DOMParser as PMDOMParser } from "@tiptap/pm/model";
import { SpellCheck as SpellIcon, Upload as UploadIcon } from "lucide-react";
import { FileText as DocIcon, Save as SaveIcon } from "lucide-react";
import { createPortal } from "react-dom";
import UpgradeDialog from "./UpgradeDialog";
import DrawingPicker from "./DrawingPicker";
import type { EmbedImage } from "../lib/draw-raster";
import NewDocumentMenu from "./NewDocumentMenu";
import { usePlan } from "../lib/use-plan";

const KEY = "alimxl-write-docs-v2";
const OLD_KEY = "alimxl-write-draft-v1";

type SizeKey = "A3" | "A4" | "A5" | "A6" | "B5" | "Letter" | "Legal";
const SIZES: Record<SizeKey, { w: number; h: number }> = {
  A3: { w: 297, h: 420 },
  A4: { w: 210, h: 297 },
  A5: { w: 148, h: 210 },
  A6: { w: 105, h: 148 },
  B5: { w: 176, h: 250 },
  Letter: { w: 215.9, h: 279.4 },
  Legal: { w: 215.9, h: 355.6 },
};
const SIZE_KEYS = Object.keys(SIZES) as SizeKey[];

type MarginKey = "narrow" | "normal" | "wide";
const MARGIN_KEYS: MarginKey[] = ["narrow", "normal", "wide"];
const MARGIN_SCALE: Record<MarginKey, number> = { narrow: 0.55, normal: 1, wide: 1.5 };

type PageDoc = {
  id: string; title: string; doc: JSONContent | null; size: SizeKey; landscape: boolean;
  margin?: MarginKey; header?: string; footer?: string; pageNumbers?: boolean; fitOnePage?: boolean; at: number;
};
type Store = { docs: PageDoc[]; activeId: string; seq: number };
type SaveState = "idle" | "saving" | "saved" | "full";
type RibbonTab = "home" | "insert" | "layout" | "view" | "table";

const newPage = (id: string, n: number, size: SizeKey = "A4", landscape = false): PageDoc => ({
  id, title: n === 1 ? "Untitled document" : "Untitled " + n, doc: null, size, landscape, at: 0,
});

const INITIAL: Store = { docs: [newPage("doc-1", 1)], activeId: "doc-1", seq: 1 };

function loadStore(): Store | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Store;
      if (s && Array.isArray(s.docs) && s.docs.length && s.docs.some((d) => d.id === s.activeId)) {
        return {
          ...s,
          seq: Number(s.seq) || s.docs.length,
          docs: s.docs.map((d) => ({ ...d, size: SIZES[d.size] ? d.size : "A4", landscape: !!d.landscape })),
        };
      }
    }
    const old = window.localStorage.getItem(OLD_KEY);
    if (old) {
      const d = JSON.parse(old) as { title?: string; doc?: JSONContent | null };
      const p: PageDoc = { ...newPage("doc-1", 1), title: d.title || "Untitled document", doc: d.doc ?? null };
      return { docs: [p], activeId: "doc-1", seq: 1 };
    }
  } catch {
    return null;
  }
  return null;
}

function Btn(props: {
  label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: ReactNode; text?: boolean;
}) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={props.onClick}
      className={"aw-btn" + (props.text ? " aw-txtbtn" : "") + (props.active ? " is-active" : "")}
    >
      {props.children}
    </button>
  );
}

const Sep = () => <span className="aw-sep" aria-hidden="true" />;

const VIP_COLORS = [
  "#000000", "#1F2937", "#374151", "#4B5563", "#6B7280", "#9CA3AF", "#D1D5DB", "#E5E7EB", "#F3F4F6", "#FFFFFF",
  "#04290F", "#00561B", "#00872A", "#16A34A", "#22C55E", "#4ADE80", "#86EFAC", "#0F766E", "#14B8A6", "#5EEAD4",
  "#78350F", "#92400E", "#B45309", "#D97706", "#E0A800", "#F5C518", "#FFE066", "#FDE68A", "#EA580C", "#FB923C",
  "#7F1D1D", "#B91C1C", "#DC2626", "#EF4444", "#F87171", "#BE185D", "#DB2777", "#7E22CE", "#9333EA", "#C084FC",
  "#1E3A8A", "#1D4ED8", "#1767D7", "#2563EB", "#3B82F6", "#60A5FA", "#0EA5E9", "#38BDF8", "#4338CA", "#818CF8",
];

function usePopoverClose(open: boolean, setOpen: (v: boolean) => void, ref: { current: HTMLDivElement | null }) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, ref]);
}

function ColorMenu({ editor }: { editor: Editor | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  usePopoverClose(open, setOpen, ref);

  const current = (editor?.getAttributes("textStyle").color as string | undefined) ?? "#000000";
  const isHex = /^#[0-9a-f]{6}$/i.test(current);

  const pick = (hex: string) => {
    editor?.chain().focus().setColor(hex).run();
    setOpen(false);
  };

  return (
    <div className="aw-colormenu" ref={ref}>
      <button
        type="button"
        className={"aw-btn aw-colorbtn" + (open ? " is-open" : "")}
        title="Text color"
        aria-label="Text color"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="aw-colorA">A</span>
        <span className="aw-colorbar" style={{ background: current }} />
      </button>
      {open && (
        <div className="aw-palette" role="dialog" aria-label="Text colors">
          <div className="aw-palette-head">
            <strong>VIP Colors</strong>
            <span>{current.toUpperCase()}</span>
          </div>
          <div className="aw-swatches">
            {VIP_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className={"aw-swatch" + (hex.toLowerCase() === current.toLowerCase() ? " is-current" : "")}
                style={{ background: hex }}
                title={hex}
                aria-label={"Color " + hex}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(hex)}
              />
            ))}
          </div>
          <div className="aw-palette-foot">
            <button
              type="button"
              className="aw-palette-reset"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor?.chain().focus().unsetColor().run();
                setOpen(false);
              }}
            >
              Default
            </button>
            <label className="aw-palette-custom">
              Custom
              <input
                type="color"
                value={isHex ? current : "#000000"}
                onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
                aria-label="Custom color"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

function PickMenu(props: {
  label: string; shown: string; width: number;
  items: { key: string; label: string; style?: CSSProperties }[];
  onPick: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  usePopoverClose(open, setOpen, ref);

  return (
    <div className="aw-colormenu" ref={ref}>
      <button
        type="button"
        className={"aw-pickbtn" + (open ? " is-open" : "")}
        style={{ width: props.width }}
        title={props.label}
        aria-label={props.label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="aw-pickval">{props.shown}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="aw-picklist" role="listbox" aria-label={props.label}>
          {props.items.map((it) => (
            <button
              key={it.key || "default"}
              type="button"
              role="option"
              aria-selected={false}
              className="aw-pickitem"
              style={it.style}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                props.onPick(it.key);
                setOpen(false);
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Match = { from: number; to: number };
type FindState = { q: string; cs: boolean; cur: number };
const findKey = new PluginKey<FindState>("awFind");

function findMatches(doc: PMNode, q: string, cs: boolean): Match[] {
  const out: Match[] = [];
  if (!q) return out;
  const needle = cs ? q : q.toLowerCase();
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const hay = cs ? node.text : node.text.toLowerCase();
    let i = hay.indexOf(needle);
    while (i !== -1) {
      out.push({ from: pos + i, to: pos + i + needle.length });
      i = hay.indexOf(needle, i + needle.length);
    }
  });
  return out;
}

const cellBgAttr = {
  backgroundColor: {
    default: null as string | null,
    parseHTML: (el: HTMLElement) => el.getAttribute("data-bg") || null,
    renderHTML: (attrs: Record<string, unknown>) =>
      attrs.backgroundColor
        ? { "data-bg": String(attrs.backgroundColor), style: "background-color:" + String(attrs.backgroundColor) }
        : {},
  },
};

const CellWithBg = TableCell.extend({
  addAttributes() {
    return { ...this.parent?.(), ...cellBgAttr };
  },
});

const HeaderWithBg = TableHeader.extend({
  addAttributes() {
    return { ...this.parent?.(), ...cellBgAttr };
  },
});

const CELL_COLORS: [string, string][] = [
  ["None", ""],
  ["Green", "#E6F4EA"],
  ["Gold", "#FFF3A3"],
  ["Blue", "#DBEAFE"],
  ["Red", "#FEE2E2"],
  ["Purple", "#EDE9FE"],
  ["Orange", "#FFEDD5"],
  ["Grey", "#E5E7EB"],
  ["Dark green", "#00872A"],
  ["Navy", "#1E3A8A"],
];
const DARK_CELLS = ["#00872A", "#1E3A8A"];

const PageBreak = TiptapNode.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,
  parseHTML() {
    return [{ tag: 'div[data-type="page-break"]' }];
  },
  renderHTML() {
    return ["div", { "data-type": "page-break", class: "aw-pagebreak" }];
  },
});

const FindHighlight = Extension.create({
  name: "awFind",
  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findKey,
        state: {
          init: () => ({ q: "", cs: false, cur: 0 }),
          apply(tr, prev) {
            const m = tr.getMeta(findKey) as FindState | undefined;
            return m ?? prev;
          },
        },
        props: {
          decorations(state) {
            const st = findKey.getState(state);
            if (!st || !st.q) return DecorationSet.empty;
            const ms = findMatches(state.doc, st.q, st.cs);
            return DecorationSet.create(
              state.doc,
              ms.map((m, i) =>
                Decoration.inline(m.from, m.to, { class: i === st.cur ? "aw-find-cur" : "aw-find" }),
              ),
            );
          },
        },
      }),
    ];
  },
});

const FONTS = ["Calibri", "Arial", "Times New Roman", "Georgia", "Verdana", "Tahoma", "Courier New", "Nirmala UI", "Noto Sans Bengali"];
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72];
const LINE_HEIGHTS = ["1", "1.15", "1.5", "2", "2.5", "3"];

function FontGroup({ editor }: { editor: Editor | null }) {
  const ts = (editor?.getAttributes("textStyle") ?? {}) as { fontFamily?: string; fontSize?: string; lineHeight?: string };
  const fam = (ts.fontFamily ?? "").replace(/["']/g, "").split(",")[0].trim();
  const size = (ts.fontSize ?? "").replace("pt", "");
  const styleShown = editor?.isActive("heading", { level: 1 })
    ? "Heading 1"
    : editor?.isActive("heading", { level: 2 })
      ? "Heading 2"
      : editor?.isActive("heading", { level: 3 })
        ? "Heading 3"
        : editor?.isActive("blockquote")
          ? "Quote"
          : "Normal";

  return (
    <>
      <PickMenu
        label="Style"
        shown={styleShown}
        width={104}
        items={[
          { key: "p", label: "Normal" },
          { key: "1", label: "Heading 1", style: { fontWeight: 700, fontSize: 18 } },
          { key: "2", label: "Heading 2", style: { fontWeight: 700, fontSize: 16 } },
          { key: "3", label: "Heading 3", style: { fontWeight: 700 } },
          { key: "q", label: "Quote", style: { fontStyle: "italic" } },
        ]}
        onPick={(k) => {
          const ch = editor?.chain().focus();
          if (!ch) return;
          if (k === "p") ch.setParagraph().run();
          else if (k === "q") ch.toggleBlockquote().run();
          else ch.setHeading({ level: Number(k) as 1 | 2 | 3 }).run();
        }}
      />
      <PickMenu
        label="Font"
        shown={fam || "Font"}
        width={128}
        items={[{ key: "", label: "Default" }, ...FONTS.map((f) => ({ key: f, label: f, style: { fontFamily: f } }))]}
        onPick={(k) =>
          k
            ? editor?.chain().focus().setFontFamily('"' + k + '"').run()
            : editor?.chain().focus().unsetFontFamily().run()
        }
      />
      <PickMenu
        label="Font size"
        shown={size || "12"}
        width={62}
        items={[{ key: "", label: "Default" }, ...FONT_SIZES.map((n) => ({ key: String(n), label: String(n) }))]}
        onPick={(k) =>
          k
            ? editor?.chain().focus().setFontSize(k + "pt").run()
            : editor?.chain().focus().unsetFontSize().run()
        }
      />
    </>
  );
}

const RIBBON_LABELS: Record<Exclude<RibbonTab, "table">, string> = {
  home: "Home",
  insert: "Insert",
  layout: "Layout",
  view: "View",
};

function ScrollJump() {
  const [atEnd, setAtEnd] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - window.innerHeight;
      setVisible(max > 240);
      setAtEnd(max - window.scrollY < 120);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const timer = window.setInterval(update, 1000);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.clearInterval(timer);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="aw-jump aw-no-print"
      aria-label={atEnd ? "Go to top of document" : "Go to end of document"}
      title={atEnd ? "Go to top" : "Go to end"}
      onClick={() =>
        window.scrollTo({ top: atEnd ? 0 : document.documentElement.scrollHeight, behavior: "smooth" })
      }
    >
      {atEnd ? "↑" : "↓"}
    </button>
  );
}

const ImagePro = ImageExt.extend({
  draggable: false,
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "left",
        parseHTML: (el: HTMLElement) => el.getAttribute("data-align") || "left",
        renderHTML: (attrs: Record<string, unknown>) => ({ "data-align": String(attrs.align || "left") }),
      },
      wrap: {
        default: "none",
        parseHTML: (el: HTMLElement) => el.getAttribute("data-wrap") || "none",
        renderHTML: (attrs: Record<string, unknown>) => ({ "data-wrap": String(attrs.wrap || "none") }),
      },
    };
  },
  addNodeView() {
    return ({ node: first, editor, getPos }) => {
      let node = first;
      const dom = document.createElement("div");
      dom.className = "aw-img";
      const box = document.createElement("div");
      box.className = "aw-img-box";
      const img = document.createElement("img");
      img.draggable = false;
      const size = document.createElement("span");
      size.className = "aw-img-size";
      const bar = document.createElement("div");
      bar.className = "aw-img-bar";
      box.append(img, size, bar);
      for (const c of ["nw", "ne", "sw", "se"]) {
        const h = document.createElement("span");
        h.className = "aw-h aw-h-" + c;
        h.dataset.corner = c;
        box.appendChild(h);
      }
      dom.appendChild(box);

      const posNow = () => (typeof getPos === "function" ? (getPos as () => number | undefined)() : undefined);
      const commit = (patch: Record<string, unknown>) => {
        const pos = posNow();
        if (typeof pos !== "number") return;
        editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...patch }));
      };
      const mk = (label: string, fn: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          fn();
        });
        bar.appendChild(b);
      };
      mk("Left", () => commit({ align: "left", wrap: "none" }));
      mk("Center", () => commit({ align: "center", wrap: "none" }));
      mk("Right", () => commit({ align: "right", wrap: "none" }));
      mk("Wrap L", () => commit({ align: "left", wrap: "left" }));
      mk("Wrap R", () => commit({ align: "right", wrap: "right" }));
      mk("↑", () => moveBy(-1));
      mk("↓", () => moveBy(1));
      mk("Delete", () => {
        const pos = posNow();
        if (typeof pos === "number") editor.view.dispatch(editor.view.state.tr.delete(pos, pos + node.nodeSize));
      });

      const apply = () => {
        const a = node.attrs as { src?: string; alt?: string | null; width?: number | null; align?: string | null; wrap?: string | null };
        const src = String(a.src ?? "");
        if (img.getAttribute("src") !== src) img.src = src;
        img.alt = a.alt ? String(a.alt) : "";
        img.style.width = a.width ? a.width + "px" : "";
        dom.dataset.align = a.align || "left";
        dom.dataset.wrap = a.wrap || "none";
      };
      apply();

      box.querySelectorAll<HTMLElement>(".aw-h").forEach((h) => {
        h.addEventListener("pointerdown", (ev: PointerEvent) => {
          ev.preventDefault();
          ev.stopPropagation();
          const dir = (h.dataset.corner || "se").includes("w") ? -1 : 1;
          const rect = img.getBoundingClientRect();
          const startW = rect.width || 1;
          const ratio = rect.height / startW || 0.66;
          const cs = window.getComputedStyle(editor.view.dom);
          const maxW = Math.max(
            120,
            Math.floor(editor.view.dom.clientWidth - parseFloat(cs.paddingLeft || "0") - parseFloat(cs.paddingRight || "0")),
          );
          const x0 = ev.clientX;
          let w = startW;
          dom.classList.add("is-resizing");
          const move = (e: PointerEvent) => {
            w = Math.min(maxW, Math.max(40, startW + (e.clientX - x0) * dir));
            img.style.width = w + "px";
            size.textContent = Math.round(w) + " x " + Math.round(w * ratio);
          };
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            dom.classList.remove("is-resizing");
            commit({ width: Math.round(w), height: Math.round(w * ratio) });
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        });
      });

      const tailFix = (tr: Transaction) => {
        const last = tr.doc.lastChild;
        if (last && last.type.name === "image") {
          tr.insert(tr.doc.content.size, editor.schema.nodes.paragraph.create());
        }
      };

      const moveBy = (dir: -1 | 1) => {
        const from = posNow();
        if (typeof from !== "number") return;
        const $f = editor.state.doc.resolve(from);
        const parent = $f.parent;
        const sibIdx = $f.index() + dir;
        if (sibIdx < 0 || sibIdx >= parent.childCount) return;
        const sib = parent.child(sibIdx);
        const tr = editor.state.tr;
        tr.delete(from, from + node.nodeSize);
        tr.insert(dir < 0 ? from - sib.nodeSize : from + sib.nodeSize, node);
        tailFix(tr);
        editor.view.dispatch(tr.scrollIntoView());
      };

      const dropAt = (to: number, px: number) => {
        const from = posNow();
        if (typeof from !== "number") return;
        const pr = editor.view.dom.getBoundingClientRect();
        const rel = pr.width ? (px - pr.left) / pr.width : 0.5;
        const wrapped = node.attrs.wrap === "left" || node.attrs.wrap === "right";
        const al = wrapped ? node.attrs.align : rel < 0.33 ? "left" : rel > 0.67 ? "right" : "center";
        const size = node.nodeSize;
        const tr = editor.state.tr;
        if (to === from || to === from + size) {
          tr.setNodeMarkup(from, undefined, { ...node.attrs, align: al });
        } else {
          tr.delete(from, from + size);
          tr.insert(to > from ? to - size : to, node.type.create({ ...node.attrs, align: al }));
          tailFix(tr);
        }
        editor.view.dispatch(tr.scrollIntoView());
      };

      let lastTouch = false;
      box.addEventListener("contextmenu", (e) => {
        if (lastTouch) e.preventDefault();
      });

      const startDrag = (ev: PointerEvent) => {
        const t = ev.target as HTMLElement | null;
        if (t && t.closest && t.closest(".aw-h, .aw-img-bar")) return;
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        const touch = ev.pointerType !== "mouse";
        lastTouch = touch;
        const sx = ev.clientX;
        const sy = ev.clientY;
        let x = sx;
        let y = sy;
        let live = false;
        let target: number | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;
        let raf = 0;
        let ghost: HTMLElement | null = null;
        let line: HTMLElement | null = null;

        const blockMove = (e: TouchEvent) => {
          if (e.cancelable) e.preventDefault();
        };

        const cleanup = () => {
          if (timer) clearTimeout(timer);
          if (raf) cancelAnimationFrame(raf);
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onCancel);
          window.removeEventListener("touchmove", blockMove);
          window.removeEventListener("keydown", onKey);
          if (ghost) ghost.remove();
          if (line) line.remove();
          dom.classList.remove("is-dragging");
          document.body.style.userSelect = "";
          live = false;
        };

        const place = () => {
          const hit = editor.view.posAtCoords({ left: x, top: y });
          if (!hit) return;
          const doc = editor.state.doc;
          const $p = doc.resolve(hit.pos);
          let bs = -1;
          let be = -1;
          if ($p.depth >= 1) {
            bs = $p.before(1);
            be = $p.after(1);
          } else if (hit.inside >= 0) {
            const nn = doc.nodeAt(hit.inside);
            if (nn) {
              bs = hit.inside;
              be = hit.inside + nn.nodeSize;
            }
          }
          let ins = hit.pos;
          let ly = y;
          let lr: DOMRect | null = null;
          if (bs >= 0) {
            const bd = editor.view.nodeDOM(bs) as HTMLElement | null;
            if (bd && bd.getBoundingClientRect) {
              const r = bd.getBoundingClientRect();
              const before = y < r.top + r.height / 2;
              ins = before ? bs : be;
              ly = before ? r.top : r.bottom;
              lr = r;
            }
          }
          target = ins;
          if (line) {
            const pr = editor.view.dom.getBoundingClientRect();
            line.style.display = "block";
            line.style.left = (lr ? lr.left : pr.left) + "px";
            line.style.width = (lr ? lr.width : pr.width) + "px";
            line.style.top = ly - 2 + "px";
          }
        };

        const tick = () => {
          if (!live) return;
          if (ghost) {
            ghost.style.left = x - 40 + "px";
            ghost.style.top = y - (touch ? 90 : 30) + "px";
          }
          if (y < 110) window.scrollBy(0, -16);
          else if (y > window.innerHeight - 90) window.scrollBy(0, 16);
          place();
          raf = requestAnimationFrame(tick);
        };

        const start = () => {
          live = true;
          const pos = posNow();
          if (typeof pos === "number") editor.commands.setNodeSelection(pos);
          dom.classList.add("is-dragging");
          document.body.style.userSelect = "none";
          const r = img.getBoundingClientRect();
          ghost = document.createElement("div");
          ghost.className = "aw-drag-ghost";
          const gi = document.createElement("img");
          gi.src = img.src;
          gi.draggable = false;
          gi.style.width = Math.min(160, r.width || 160) + "px";
          gi.style.height = "auto";
          ghost.appendChild(gi);
          line = document.createElement("div");
          line.className = "aw-drop-line";
          line.style.display = "none";
          document.body.append(ghost, line);
          if (touch) {
            window.addEventListener("touchmove", blockMove, { passive: false });
            if (navigator.vibrate) navigator.vibrate(15);
          }
          tick();
        };

        const onMove = (e: PointerEvent) => {
          if (e.pointerId !== ev.pointerId) return;
          x = e.clientX;
          y = e.clientY;
          if (!live) {
            const d = Math.hypot(x - sx, y - sy);
            if (touch) {
              if (d > 10) cleanup();
            } else if (d > 5) {
              start();
            }
          }
        };
        const onUp = (e: PointerEvent) => {
          if (e.pointerId !== ev.pointerId) return;
          const was = live;
          const tg = target;
          const px = e.clientX;
          cleanup();
          if (was && tg !== null) dropAt(tg, px);
        };
        const onCancel = () => cleanup();
        const onKey = (e: KeyboardEvent) => {
          if (e.key === "Escape") cleanup();
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onCancel);
        window.addEventListener("keydown", onKey);
        if (touch) {
          timer = setTimeout(() => {
            timer = null;
            start();
          }, 350);
        }
      };
      box.addEventListener("pointerdown", startDrag);

      return {
        dom,
        update: (updated) => {
          if (updated.type !== node.type) return false;
          node = updated;
          apply();
          return true;
        },
        stopEvent: (event: Event) => {
          const t = event.target as HTMLElement | null;
          return !!(t && t.closest && t.closest(".aw-h, .aw-img-bar"));
        },
        ignoreMutation: () => true,
      };
    };
  },
});

function agoText(t: number): string {
  if (!t) return "—";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return m + "m ago";
  const h = Math.round(m / 60);
  if (h < 24) return h + "h ago";
  return new Date(t).toLocaleDateString();
}

function docText(node: JSONContent | null | undefined): string {
  if (!node) return "";
  const own = typeof node.text === "string" ? node.text : "";
  const kids = Array.isArray(node.content) ? node.content.map((c) => docText(c)).join(" ") : "";
  return (own + " " + kids).replace(/\s+/g, " ").trim();
}

export default function WriteEditor() {
  const [store, setStore] = useState<Store>(() => loadStore() ?? INITIAL);
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [save, setSave] = useState<SaveState>("idle");
  const [spellOn, setSpellOn] = useState(false);
  const [spellLang, setSpellLang] = useState<"en-US" | "en-GB" | "bn-BD">("en-US");
  const { requireFeature } = usePlan();
  const [upgradeFeatureId, setUpgradeFeatureId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [pageQuery, setPageQuery] = useState("");
  const [docSort, setDocSort] = useState<"recent" | "name">("recent");
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsMode, setSaveAsMode] = useState<"save" | "docx">("save");
  const saveAsRef = useRef<HTMLInputElement | null>(null);
  const [saveAsName, setSaveAsName] = useState("");
  const [pendingDocx, setPendingDocx] = useState<string | null>(null);
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>("home");
  const [zoom, setZoom] = useState(100);
  const [findOpen, setFindOpen] = useState(false);
  const [findText, setFindText] = useState("");
  const [replText, setReplText] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [matchCount, setMatchCount] = useState(0);
  const [matchCur, setMatchCur] = useState(0);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const docTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef(store.activeId);
  const storeRef = useRef(store);
  const editorRef = useRef<Editor | null>(null);

  const active = store.docs.find((d) => d.id === store.activeId) ?? store.docs[0];

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const startContent = useMemo(() => active.doc ?? "<p></p>", [store.activeId, ready]);

  const scheduleDoc = useCallback((ed: Editor) => {
    const id = activeIdRef.current;
    if (docTimer.current) clearTimeout(docTimer.current);
    docTimer.current = setTimeout(() => {
      if (ed.isDestroyed) return;
      const json = ed.getJSON();
      setStore((s) => ({
        ...s,
        docs: s.docs.map((d) => (d.id === id ? { ...d, doc: json, at: Date.now() } : d)),
      }));
    }, 500);
  }, []);

  const editor = useEditor(
    {
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      extensions: [
        StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
        TextStyle,
        Color,
        FontFamily,
        FontSize,
        LineHeight,
        Subscript,
        Superscript,
        TaskList,
        TaskItem.configure({ nested: true }),
        Highlight.configure({ multicolor: true }),
        TextAlign.configure({ types: ["heading", "paragraph"] }),
        Table.configure({ resizable: true }),
        TableRow,
        HeaderWithBg,
        CellWithBg,
        FindHighlight,
        PageBreak,
        ImagePro.configure({ allowBase64: true }),
      ],
      content: startContent,
      editorProps: { attributes: { class: "aw-prose", spellcheck: "true" } },
      onUpdate: ({ editor: ed }) => scheduleDoc(ed),
    },
    [store.activeId, ready],
  );

  useEffect(() => { activeIdRef.current = store.activeId; }, [store.activeId]);
  useEffect(() => { storeRef.current = store; }, [store]);
  useEffect(() => { editorRef.current = editor; }, [editor]);

  useEffect(() => {
    if (!ready) return;
    const savingTimer = window.setTimeout(() => setSave("saving"), 0);
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(store));
        setSave("saved");
      } catch {
        setSave("full");
      }
    }, 400);
    return () => {
      window.clearTimeout(savingTimer);
      clearTimeout(t);
    };
  }, [store, ready]);

  useEffect(() => {
    const flush = () => {
      const ed = editorRef.current;
      const s = storeRef.current;
      if (!ready || !ed || ed.isDestroyed) return;
      try {
        const snap: Store = {
          ...s,
          docs: s.docs.map((d) => (d.id === s.activeId ? { ...d, doc: ed.getJSON() } : d)),
        };
        window.localStorage.setItem(KEY, JSON.stringify(snap));
      } catch {
        // ignore
      }
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [ready]);

  useEffect(() => () => { if (docTimer.current) clearTimeout(docTimer.current); }, []);

  const clearDocTimer = () => {
    if (docTimer.current) clearTimeout(docTimer.current);
    docTimer.current = null;
  };

  const snapshot = (s: Store): Store =>
    editor && !editor.isDestroyed
      ? { ...s, docs: s.docs.map((d) => (d.id === s.activeId ? { ...d, doc: editor.getJSON() } : d)) }
      : s;

  const patchActive = (patch: Partial<PageDoc>) =>
    setStore((s) => ({
      ...s,
      docs: s.docs.map((d) => (d.id === s.activeId ? { ...d, ...patch } : d)),
    }));

  const switchTo = (id: string) => {
    if (id === store.activeId) return;
    clearDocTimer();
    setStore((s) => ({ ...snapshot(s), activeId: id }));
  };

  const addPage = () => {
    clearDocTimer();
    setStore((s) => {
      const base = snapshot(s);
      const n = s.seq + 1;
      const cur = base.docs.find((d) => d.id === s.activeId);
      const id = "doc-" + n + "-" + Date.now().toString(36);
      const page = {
        ...newPage(id, n, cur?.size ?? "A4", cur?.landscape ?? false),
        margin: cur?.margin,
        at: Date.now(),
      };
      return { docs: [...base.docs, page], activeId: id, seq: n };
    });
  };

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("new") !== "1") return;
      window.history.replaceState(null, "", window.location.pathname);
      addPage();
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const closePage = (id: string) => {
    const d = store.docs.find((x) => x.id === id);
    if (!d) return;
    if (!window.confirm('Close "' + d.title + '"? This page will be deleted from this device.')) return;
    clearDocTimer();
    setStore((s) => {
      const base = snapshot(s);
      const docs = base.docs.filter((x) => x.id !== id);
      if (!docs.length) {
        const seq = s.seq + 1;
        const nid = "doc-" + seq + "-" + Date.now().toString(36);
        return { docs: [newPage(nid, seq)], activeId: nid, seq };
      }
      let activeId = s.activeId;
      if (activeId === id) {
        const idx = base.docs.findIndex((x) => x.id === id);
        activeId = (docs[idx] ?? docs[idx - 1]).id;
      }
      return { docs, activeId, seq: s.seq };
    });
  };

  const dim = SIZES[active.size] ?? SIZES.A4;
  const wMm = active.landscape ? dim.h : dim.w;
  const hMm = active.landscape ? dim.w : dim.h;
  const baseM = dim.w >= 200 ? [17, 19] : dim.w >= 140 ? [14, 14] : [10, 10];
  const marginKey: MarginKey = active.margin ?? "normal";
  const mk = MARGIN_SCALE[marginKey] ?? 1;
  const pv = Math.round(baseM[0] * mk * 10) / 10;
  const ph = Math.round(baseM[1] * mk * 10) / 10;

  const paperStyle = {
    "--aw-w": wMm + "mm",
    "--aw-h": hMm + "mm",
    "--aw-pv": pv + "mm",
    "--aw-ph": ph + "mm",
    "--aw-zoom": String(zoom / 100),
  } as CSSProperties;
const cssStr = (t: string) => '"' + t.replace(/[\\"\n\r]/g, " ") + '"';
  const boxStyle = "font-size:9px;color:#6b7280;";
  let marginBoxes = "";
  if (active.header) marginBoxes += "@top-center{content:" + cssStr(active.header) + ";" + boxStyle + "}";
  if (active.footer || active.pageNumbers) {
    const lead = active.footer ? cssStr(active.footer + (active.pageNumbers ? "   ·   " : "")) : "";
    const num = active.pageNumbers ? (lead ? " " : "") + '"Page " counter(page)' : "";
    marginBoxes += "@bottom-center{content:" + lead + num + ";" + boxStyle + "}";
  }
  const pageCss =
    "@page{size:" + wMm + "mm " + hMm + "mm;margin:" + pv + "mm " + ph + "mm;" + marginBoxes + "}";

  const fitOn = !!active.fitOnePage;
  const fitOuterRef = useRef<HTMLDivElement | null>(null);
  const fitInnerRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const fitAvailPx = Math.max(50, ((hMm - 2 * pv - 4) * 96) / 25.4);

  useEffect(() => {
    const inner = fitInnerRef.current;
    if (!fitOn || !editor || !inner) {
      setFitScale(1);
      return;
    }
    let raf = 0;
    const apply = (sc: number) => {
      inner.style.width = 100 / sc + "%";
      inner.style.transform = "scale(" + sc + ")";
    };
    const fits = (sc: number) => {
      apply(sc);
      return inner.offsetHeight * sc <= fitAvailPx;
    };
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let best = 1;
        if (!fits(1)) {
          let lo = 0.2;
          let hi = 1;
          best = lo;
          for (let i = 0; i < 14; i++) {
            const mid = (lo + hi) / 2;
            if (fits(mid)) { best = mid; lo = mid; } else { hi = mid; }
          }
        }
        apply(best);
        setFitScale(Math.round(best * 1000) / 1000);
      });
    };
    measure();
    editor.on("update", measure);
    window.addEventListener("beforeprint", measure);
    return () => {
      cancelAnimationFrame(raf);
      editor.off("update", measure);
      window.removeEventListener("beforeprint", measure);
    };
  }, [fitOn, editor, fitAvailPx, wMm, ph, active.id]);

  const [pageInfo, setPageInfo] = useState({ cur: 1, total: 1 });
  const pageUsablePx = Math.max(50, ((hMm - 2 * pv) * 96) / 25.4);

  useEffect(() => {
    if (!editor) return;
    const calc = () => {
      if (fitOn) {
        setPageInfo((p) => (p.cur === 1 && p.total === 1 ? p : { cur: 1, total: 1 }));
        return;
      }
      const dom = editor.view.dom as HTMLElement;
      const local = dom.offsetHeight;
      if (!local) return;
      const rect = dom.getBoundingClientRect();
      const k = rect.height / local || 1;
      const total = Math.max(1, Math.ceil((local - 2) / pageUsablePx));
      let cur = 1;
      try {
        const c = editor.view.coordsAtPos(editor.state.selection.head);
        cur = Math.min(total, Math.max(1, Math.floor((c.top - rect.top) / k / pageUsablePx) + 1));
      } catch {
        cur = 1;
      }
      setPageInfo((p) => (p.cur === cur && p.total === total ? p : { cur, total }));
    };
    calc();
    editor.on("update", calc);
    editor.on("selectionUpdate", calc);
    return () => {
      editor.off("update", calc);
      editor.off("selectionUpdate", calc);
    };
  }, [editor, fitOn, pageUsablePx, zoom]);

  const downloadDocx = async () => {
    if (!requireFeature("write-docx-export", (f) => setUpgradeFeatureId(f.id))) return;
    if (!editor || busy) return;
    setBusy(true);
    try {
      const blob = await buildDocxBlob(active.title, editor.getJSON(), {
        widthMm: dim.w,
        heightMm: dim.h,
        landscape: active.landscape,
        marginVMm: pv,
        marginHMm: ph,
        header: active.header,
        footer: active.footer,
        pageNumbers: active.pageNumbers,
      });
      const name = (active.title.trim() || "document").replace(/[\\/:*?"<>|]+/g, "-");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name + ".docx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      window.alert("Could not create the .docx file. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const setLink = () => {
    if (!editor) return;
    const prev = (editor.getAttributes("link").href as string | undefined) ?? "";
    const url = window.prompt("Link URL (leave empty to remove)", prev);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    const href = /^(https?:|mailto:|tel:)/i.test(url.trim()) ? url.trim() : "https://" + url.trim();
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };

  const applyFind = (q: string, cs: boolean, cur: number): Match[] => {
    if (!editor || editor.isDestroyed || !editor.isInitialized) return [];
    const ms = findMatches(editor.state.doc, q, cs);
    const idx = ms.length ? Math.min(Math.max(cur, 0), ms.length - 1) : 0;
    editor.view.dispatch(editor.state.tr.setMeta(findKey, { q, cs, cur: idx }));
    setMatchCount(ms.length);
    setMatchCur(idx);
    return ms;
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      applyFind(findOpen ? findText : "", matchCase, 0);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, findOpen, findText, matchCase]);

  const jumpFind = (dir: 1 | -1) => {
    if (!editor || !findText) return;
    const ms = applyFind(findText, matchCase, matchCur);
    if (!ms.length) return;
    const next = (matchCur + dir + ms.length) % ms.length;
    const m = ms[next];
    editor.view.dispatch(
      editor.state.tr
        .setMeta(findKey, { q: findText, cs: matchCase, cur: next })
        .setSelection(TextSelection.create(editor.state.doc, m.from, m.to))
        .scrollIntoView(),
    );
    setMatchCur(next);
  };

  const replaceOne = () => {
    if (!editor || !findText) return;
    const ms = findMatches(editor.state.doc, findText, matchCase);
    if (!ms.length) return;
    const m = ms[Math.min(matchCur, ms.length - 1)];
    editor.view.dispatch(editor.state.tr.insertText(replText, m.from, m.to));
    applyFind(findText, matchCase, matchCur);
  };

  const replaceAll = () => {
    if (!editor || !findText) return;
    const ms = findMatches(editor.state.doc, findText, matchCase);
    if (!ms.length) return;
    const tr = editor.state.tr;
    for (let i = ms.length - 1; i >= 0; i--) tr.insertText(replText, ms[i].from, ms[i].to);
    editor.view.dispatch(tr);
    applyFind(findText, matchCase, 0);
  };

  const getHeadings = () => {
    if (!editor) return [];
    const out: { pos: number; level: number; text: string }[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        out.push({ pos, level: node.attrs.level as number, text: node.textContent });
      }
    });
    return out;
  };

  const jumpToHeading = (pos: number) => {
    if (!editor) return;
    editor.view.dispatch(
      editor.state.tr
        .setSelection(TextSelection.create(editor.state.doc, pos + 1))
        .scrollIntoView(),
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (findOpen) findInputRef.current?.focus();
  }, [findOpen]);

  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const [drawingOpen, setDrawingOpen] = useState(false);
  const insertDrawing = (image: EmbedImage) => {
    setDrawingOpen(false);
    if (!editor) return;
    const w = Math.min(image.width, 560);
    const h = Math.round((image.height * w) / image.width);
    editor
      .chain()
      .focus()
      .insertContent([{ type: "image", attrs: { src: image.dataUrl, width: w, height: h } }, { type: "paragraph" }])
      .run();
  };

  const onPickImage = (file: File | undefined) => {
    if (!requireFeature("write-image-insert", (f) => setUpgradeFeatureId(f.id))) return;
    if (!file || !editor) return;
    if (!file.type.startsWith("image/")) {
      window.alert("Please choose an image file.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      window.alert("This image is larger than 15 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const cw = Math.max(1, Math.round(img.naturalWidth * scale));
      const ch = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }
      ctx.drawImage(img, 0, 0, cw, ch);
      const keepPng = file.type === "image/png" || file.type === "image/gif" || file.type === "image/webp";
      const src = canvas.toDataURL(keepPng ? "image/png" : "image/jpeg", 0.85);
      URL.revokeObjectURL(url);
      const w = Math.min(cw, 560);
      const h = Math.round((ch * w) / cw);
      editor
        .chain()
        .focus()
        .insertContent([{ type: "image", attrs: { src, width: w, height: h } }, { type: "paragraph" }])
        .run();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      window.alert("Could not read this image.");
    };
    img.src = url;
  };

  const setImageWidth = (w: number) => {
    if (!editor) return;
    const a = editor.getAttributes("image") as { width?: number; height?: number };
    const ratio = a.width && a.height ? a.height / a.width : 0.66;
    editor.chain().focus().updateAttributes("image", { width: w, height: Math.round(w * ratio) }).run();
  };

  const docxInputRef = useRef<HTMLInputElement | null>(null);

  const openDocx = async (file: File | undefined) => {
    if (!file || !editor) return;
    if (!/\.docx$/i.test(file.name)) {
      window.alert("Please choose a .docx file.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      window.alert("This file is larger than 20 MB.");
      return;
    }
    try {
      const { default: mammoth } = await import("mammoth/mammoth.browser");
      const buf = await file.arrayBuffer();
      const result = await mammoth.convertToHtml(
        { arrayBuffer: buf },
        {
          convertImage: mammoth.images.imgElement(async (image) => ({
            src: "data:" + image.contentType + ";base64," + (await image.read("base64")),
          })),
        },
      );
      const dom = new window.DOMParser().parseFromString(result.value, "text/html").body;
      const json = PMDOMParser.fromSchema(editor.schema).parse(dom).toJSON() as JSONContent;
      clearDocTimer();
      setStore((s) => {
        const base = snapshot(s);
        const n = s.seq + 1;
        const cur = base.docs.find((d) => d.id === s.activeId);
        const id = "doc-" + n + "-" + Date.now().toString(36);
        const page: PageDoc = {
          ...newPage(id, n, cur?.size ?? "A4", cur?.landscape ?? false),
          title: file.name.replace(/\.docx$/i, "").slice(0, 120) || "Opened document",
          doc: json,
          margin: cur?.margin,
          at: Date.now(),
        };
        return { docs: [...base.docs, page], activeId: id, seq: n };
      });
    } catch {
      window.alert("Could not open this .docx file.");
    }
  };

  const pageRows = () => {
    const q = pageQuery.trim().toLowerCase();
    return store.docs
      .map((d, i) => {
        const json = d.id === store.activeId && editor ? (editor.getJSON() as JSONContent) : d.doc;
        const body = docText(json);
        const words = body ? body.split(" ").length : 0;
        const inTitle = q ? d.title.toLowerCase().includes(q) : false;
        const bi = q ? body.toLowerCase().indexOf(q) : -1;
        let snippet = "";
        if (bi >= 0) {
          snippet =
            (bi > 25 ? "…" : "") +
            body.slice(Math.max(0, bi - 25), bi + q.length + 45) +
            (body.length > bi + q.length + 45 ? "…" : "");
        }
        return { d, i, words, snippet, hit: !q || inTitle || bi >= 0 };
      })
      .filter((r) => r.hit);
  };
  const rows = pagesOpen ? pageRows() : [];

  const sortedRows =
    docSort === "name"
      ? [...rows].sort((a, b) => a.d.title.localeCompare(b.d.title))
      : [...rows].sort((a, b) => b.d.at - a.d.at);

  const doSaveAs = (withDocx: boolean) => {
    const name = saveAsName.trim().slice(0, 120);
    if (!name) {
      window.alert("Please type a file name.");
      return;
    }
    if (withDocx && !requireFeature("write-docx-export", (f) => setUpgradeFeatureId(f.id))) return;
    setStore((s) => ({
      ...s,
      docs: s.docs.map((d) =>
        d.id === s.activeId ? { ...d, title: name, doc: editor ? (editor.getJSON() as JSONContent) : d.doc, at: Date.now() } : d,
      ),
    }));
    setSaveAsOpen(false);
    if (withDocx) setPendingDocx(name);
  };

  const openDocxDialog = () => {
    if (!requireFeature("write-docx-export", (f) => setUpgradeFeatureId(f.id))) return;
    setSaveAsName(active.title);
    setSaveAsMode("docx");
    setSaveAsOpen(true);
  };

  useEffect(() => {
    if (!saveAsOpen) return;
    const t = window.setTimeout(() => {
      saveAsRef.current?.focus();
      saveAsRef.current?.select();
    }, 60);
    return () => window.clearTimeout(t);
  }, [saveAsOpen]);

  useEffect(() => {
    if (pendingDocx !== null && active.title === pendingDocx) {
      const t = window.setTimeout(() => {
        setPendingDocx(null);
        void downloadDocx();
      }, 0);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingDocx, active.title]);

  const text = editor ? editor.getText() : "";
  const charCount = editor ? editor.getText({ blockSeparator: "" }).length : 0;

  const applySpell = (on: boolean, lang: string) => {
    if (!editor) return;
    const el = editor.view.dom as HTMLElement;
    el.setAttribute("spellcheck", on ? "true" : "false");
    el.setAttribute("lang", lang);
  };

  const toggleSpell = () => {
    const next = !spellOn;
    setSpellOn(next);
    applySpell(next, spellLang);
    editor?.commands.focus();
  };

  const changeSpellLang = (lang: "en-US" | "en-GB" | "bn-BD") => {
    setSpellLang(lang);
    applySpell(spellOn, lang);
  };
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const typingElsewhere =
    typeof document !== "undefined" &&
    !!document.activeElement &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  const dialogOpen = saveAsOpen || pagesOpen || findOpen || typingElsewhere;
  const c = dialogOpen ? editor?.chain() : editor?.chain().focus();
  const inTable = !!editor?.isActive("table");
  const tab: RibbonTab = ribbonTab === "table" && !inTable ? "home" : ribbonTab;
  const listType = editor?.isActive("taskItem") ? "taskItem" : "listItem";
  const margLabel = marginKey[0].toUpperCase() + marginKey.slice(1);

  return (
    <div className="aw-root">
      <style>{CSS + pageCss}</style>

      <header className="aw-header aw-no-print">
        <Link href="/" className="aw-back" aria-label="Go to Home page" title="Go to Home page">
          <ArrowLeft size={18} />
          <span>Home</span>
        </Link>
        <div className="aw-brand">
          <span className="aw-logo"><FileText size={20} /></span>
          <div className="aw-brand-text">
            <strong>ALIMXL Write</strong>
            <input
              className="aw-title"
              value={active.title}
              onChange={(e) => patchActive({ title: e.target.value })}
              aria-label="Document title"
              maxLength={120}
            />
          </div>
        </div>
        <input type="checkbox" id="aw-menu-chk" className="aw-menu-chk" tabIndex={-1} aria-hidden="true" />
        <label htmlFor="aw-menu-chk" className="aw-menu-btn" aria-label="Menu" title="Menu">☰</label>
        <div
          className="aw-actions"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("button")) {
              const c = document.getElementById("aw-menu-chk") as HTMLInputElement | null;
              if (c) c.checked = false;
            }
          }}
        >
          <span className="aw-status">
            {notice ? notice : save === "saving" ? "Saving…" : save === "saved" ? "Saved on this device" : save === "full" ? "Storage full — download .docx" : ""}
          </span>
          <UpgradeDialog open={upgradeFeatureId !== null} featureId={upgradeFeatureId ?? ""} onClose={() => setUpgradeFeatureId(null)} />
          <NewDocumentMenu
            mainPath="/write?new=1"
            className="aw-cta ghost"
            onNotice={(message) => {
              setNotice(message);
              window.setTimeout(() => setNotice(""), 5000);
            }}
          />
          <button type="button" className="aw-cta ghost" onClick={toggleSpell} aria-pressed={spellOn}>
            <SpellIcon size={16} /> Spell {spellOn ? "on" : "off"}
          </button>
          <select
            className="aw-cta ghost"
            aria-label="Spell check language"
            value={spellLang}
            onChange={(e) => changeSpellLang(e.target.value as "en-US" | "en-GB" | "bn-BD")}
          >
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="bn-BD">Bangla</option>
          </select>
          <button type="button" className="aw-cta ghost" onClick={() => { setPageQuery(""); setPagesOpen(true); }}>
            <DocIcon size={16} /> Documents ({store.docs.length})
          </button>
          <button type="button" className="aw-cta ghost" onClick={addPage}>
            <FilePlus size={16} /> New page
          </button>
          <button type="button" className="aw-cta ghost" onClick={() => docxInputRef.current?.click()}>
            <UploadIcon size={16} /> Open .docx
          </button>
          <input
            ref={docxInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            hidden
            onChange={(e) => {
              void openDocx(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button type="button" className="aw-cta ghost" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
          <button type="button" className="aw-cta ghost" onClick={() => { setSaveAsName(active.title); setSaveAsMode("save"); setSaveAsOpen(true); }}>
            <SaveIcon size={16} /> Save as
          </button>
          <button type="button" className="aw-cta gold" onClick={openDocxDialog} disabled={busy}>
            <Download size={16} /> {busy ? "Preparing…" : "Download .docx"}
          </button>
        </div>
      </header>

      {pagesOpen && (
        <div className="aw-docs-back aw-no-print" onClick={() => setPagesOpen(false)}>
          <div className="aw-docs" role="dialog" aria-label="Documents" onClick={(e) => e.stopPropagation()}>
            <div className="aw-docs-head">
              <div className="aw-docs-title">
                <span className="aw-docs-ico"><DocIcon size={20} /></span>
                <div>
                  <strong>Documents</strong>
                  <small>Saved offline on this device</small>
                </div>
              </div>
              <div className="aw-docs-tools">
                <input
                  className="aw-docs-q"
                  value={pageQuery}
                  onChange={(e) => setPageQuery(e.target.value)}
                  placeholder="Search documents…"
                  autoFocus
                />
                <select className="aw-docs-sort" value={docSort} onChange={(e) => setDocSort(e.target.value as "recent" | "name")} aria-label="Sort documents">
                  <option value="recent">Last edited</option>
                  <option value="name">Name</option>
                </select>
                <button type="button" className="aw-pages-x" onClick={() => setPagesOpen(false)} aria-label="Close">×</button>
              </div>
            </div>
            <ul className="aw-docs-list">
              {sortedRows.map((r) => (
                <li key={r.d.id} className={"aw-docs-row" + (r.d.id === store.activeId ? " is-active" : "")}>
                  <button
                    type="button"
                    className="aw-docs-main"
                    onClick={() => {
                      switchTo(r.d.id);
                      setPagesOpen(false);
                    }}
                  >
                    <span className="aw-docs-file"><DocIcon size={22} /></span>
                    <span className="aw-docs-info">
                      <span className="aw-docs-name">{r.d.title}</span>
                      <span className="aw-docs-sub">ALIMXL Write document · {r.words} words</span>
                      {r.snippet ? <span className="aw-docs-snip">{r.snippet}</span> : null}
                    </span>
                    <span className="aw-docs-when">Last edited: {agoText(r.d.at)}</span>
                    <span className="aw-docs-go">›</span>
                  </button>
                  <button type="button" className="aw-pages-del" onClick={() => closePage(r.d.id)} aria-label={"Delete " + r.d.title} title="Delete document">×</button>
                </li>
              ))}
              {sortedRows.length === 0 ? <li className="aw-docs-none">No document matches.</li> : null}
            </ul>
          </div>
        </div>
      )}
      {saveAsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="aw-docs-back aw-no-print"
              onMouseDown={() => setSaveAsOpen(false)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Escape") setSaveAsOpen(false);
              }}
            >
              <form
                className="aw-saveas"
                role="dialog"
                aria-label="Save as"
                onMouseDown={(e) => e.stopPropagation()}
                onSubmit={(e) => {
                  e.preventDefault();
                  doSaveAs(saveAsMode === "docx");
                }}
              >
                <strong>{saveAsMode === "docx" ? "Download .docx" : "Save as"}</strong>
                <label className="aw-saveas-l" htmlFor="aw-saveas-name">File name</label>
                <input
                  ref={saveAsRef}
                  id="aw-saveas-name"
                  className="aw-docs-q"
                  type="text"
                  value={saveAsName}
                  onChange={(e) => setSaveAsName(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <div className="aw-saveas-actions">
                  {saveAsMode === "save" ? (
                    <button type="submit" className="aw-sa-btn primary">Save in ALIMXL</button>
                  ) : null}
                  <button
                    type={saveAsMode === "docx" ? "submit" : "button"}
                    className={"aw-sa-btn" + (saveAsMode === "docx" ? " primary" : "")}
                    onClick={saveAsMode === "save" ? () => doSaveAs(true) : undefined}
                  >
                    {saveAsMode === "docx" ? "Download .docx" : "Save in ALIMXL + download .docx"}
                  </button>
                  <button type="button" className="aw-sa-btn" onClick={() => setSaveAsOpen(false)}>Cancel</button>
                </div>
                <small>Saved offline on this device. The .docx file uses this name.</small>
              </form>
            </div>,
            document.body,
          )
        : null}
      <div className="aw-tabs aw-no-print">
        <div className="aw-tablist" role="tablist" aria-label="Pages">
          {store.docs.map((d, i) => (
            <div
              key={d.id}
              className={"aw-tab" + (d.id === store.activeId ? " is-active" : "")}
              role="tab"
              aria-selected={d.id === store.activeId}
            >
              <button type="button" className="aw-tab-main" onClick={() => switchTo(d.id)} title={d.title}>
                <span className="aw-tab-n">{i + 1}</span>
                <span className="aw-tab-t">{d.title || "Untitled"}</span>
              </button>
              <button
                type="button"
                className="aw-tab-x"
                aria-label={"Close " + d.title}
                title="Close page"
                onClick={() => closePage(d.id)}
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="aw-tab-add" onClick={addPage} title="New page" aria-label="New page">
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="aw-ribbon aw-no-print">
        <div className="aw-rtabs" role="tablist" aria-label="Ribbon">
          {(Object.keys(RIBBON_LABELS) as Exclude<RibbonTab, "table">[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={"aw-rtab" + (tab === t ? " is-active" : "")}
              onClick={() => setRibbonTab(t)}
            >
              {RIBBON_LABELS[t]}
            </button>
          ))}
          {inTable && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "table"}
              className={"aw-rtab aw-rtab-table" + (tab === "table" ? " is-active" : "")}
              onClick={() => setRibbonTab("table")}
            >
              Table
            </button>
          )}
        </div>

        <div className="aw-rbody" role="toolbar" aria-label="Formatting">
          {tab === "home" && (
            <>
              <Btn label="Undo" disabled={!editor?.can().undo()} onClick={() => c?.undo().run()}><Undo2 size={17} /></Btn>
              <Btn label="Redo" disabled={!editor?.can().redo()} onClick={() => c?.redo().run()}><Redo2 size={17} /></Btn>
              <Sep />
              <FontGroup editor={editor} />
              <Sep />
              <Btn label="Bold" active={editor?.isActive("bold")} onClick={() => c?.toggleBold().run()}><Bold size={17} /></Btn>
              <Btn label="Italic" active={editor?.isActive("italic")} onClick={() => c?.toggleItalic().run()}><Italic size={17} /></Btn>
              <Btn label="Underline" active={editor?.isActive("underline")} onClick={() => c?.toggleUnderline().run()}><UnderlineIcon size={17} /></Btn>
              <Btn label="Strikethrough" active={editor?.isActive("strike")} onClick={() => c?.toggleStrike().run()}><Strikethrough size={17} /></Btn>
              <Btn label="Subscript" active={editor?.isActive("subscript")} onClick={() => c?.toggleSubscript().run()}><SubIcon size={17} /></Btn>
              <Btn label="Superscript" active={editor?.isActive("superscript")} onClick={() => c?.toggleSuperscript().run()}><SupIcon size={17} /></Btn>
              <Sep />
              <Btn label="Highlight" active={editor?.isActive("highlight")} onClick={() => c?.toggleHighlight({ color: "#fff3a3" }).run()}><Highlighter size={17} /></Btn>
              <ColorMenu editor={editor} />
              <Btn label="Clear formatting" onClick={() => c?.unsetAllMarks().clearNodes().run()}><Eraser size={17} /></Btn>
              <Sep />
              <Btn label="Align left" active={editor?.isActive({ textAlign: "left" })} onClick={() => c?.setTextAlign("left").run()}><AlignLeft size={17} /></Btn>
              <Btn label="Align center" active={editor?.isActive({ textAlign: "center" })} onClick={() => c?.setTextAlign("center").run()}><AlignCenter size={17} /></Btn>
              <Btn label="Align right" active={editor?.isActive({ textAlign: "right" })} onClick={() => c?.setTextAlign("right").run()}><AlignRight size={17} /></Btn>
              <Btn label="Justify" active={editor?.isActive({ textAlign: "justify" })} onClick={() => c?.setTextAlign("justify").run()}><AlignJustify size={17} /></Btn>
              <PickMenu
                label="Line spacing"
                shown={(editor?.getAttributes("textStyle").lineHeight as string | undefined) ? "↕ " + editor?.getAttributes("textStyle").lineHeight : "↕"}
                width={66}
                items={[{ key: "", label: "Default" }, ...LINE_HEIGHTS.map((v) => ({ key: v, label: v }))]}
                onPick={(k) =>
                  k
                    ? editor?.chain().focus().setLineHeight(k).run()
                    : editor?.chain().focus().unsetLineHeight().run()
                }
              />
              <Sep />
              <Btn label="Bulleted list" active={editor?.isActive("bulletList")} onClick={() => c?.toggleBulletList().run()}><List size={17} /></Btn>
              <Btn label="Numbered list" active={editor?.isActive("orderedList")} onClick={() => c?.toggleOrderedList().run()}><ListOrdered size={17} /></Btn>
              <Btn label="Task list" active={editor?.isActive("taskList")} onClick={() => c?.toggleTaskList().run()}><ListChecks size={17} /></Btn>
              <Btn label="Quote" active={editor?.isActive("blockquote")} onClick={() => c?.toggleBlockquote().run()}><Quote size={17} /></Btn>
              <Btn label="Increase indent" disabled={!editor?.can().sinkListItem(listType)} onClick={() => c?.sinkListItem(listType).run()}><IndentIncrease size={17} /></Btn>
              <Btn label="Decrease indent" disabled={!editor?.can().liftListItem(listType)} onClick={() => c?.liftListItem(listType).run()}><IndentDecrease size={17} /></Btn>
            </>
          )}

          {tab === "insert" && (
            <>
              <Btn label="Insert table (3×3)" onClick={() => c?.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
                <TableIcon size={17} />
              </Btn>
              <Btn label="Link" active={editor?.isActive("link")} onClick={setLink}><Link2 size={17} /></Btn>
              <Btn label="Divider line" onClick={() => c?.setHorizontalRule().run()}><Minus size={17} /></Btn>
              <Btn text label="Page break" onClick={() => c?.insertContent([{ type: "pageBreak" }, { type: "paragraph" }]).run()}>Page break</Btn>
              <Btn text label="Insert today's date" onClick={() => c?.insertContent(new Date().toLocaleDateString()).run()}>Date</Btn>
              <Btn text label="Insert image" onClick={() => imageInputRef.current?.click()}>Image</Btn>
              <Btn text label="Insert drawing" onClick={() => { if (requireFeature("write-image-insert", (f) => setUpgradeFeatureId(f.id))) setDrawingOpen(true); }}>Drawing</Btn>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  onPickImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {drawingOpen ? <DrawingPicker onPick={insertDrawing} onClose={() => setDrawingOpen(false)} /> : null}
              {editor?.isActive("image") && (
                <>
                  <Sep />
                  <span className="aw-rlabel">Image size</span>
                  {([["S", 240], ["M", 400], ["L", 560]] as const).map(([lbl, w]) => (
                    <Btn key={lbl} text label={"Image width " + w + "px"} onClick={() => setImageWidth(w)}>{lbl}</Btn>
                  ))}
                  <Btn text label="Delete image" onClick={() => c?.deleteSelection().run()}>Delete</Btn>
                </>
              )}
            </>
          )}

          {tab === "layout" && (
            <>
              <span className="aw-rlabel">Size</span>
              <PickMenu
                label="Page size"
                shown={active.size}
                width={86}
                items={SIZE_KEYS.map((k) => ({ key: k, label: k + "  (" + SIZES[k].w + " × " + SIZES[k].h + " mm)" }))}
                onPick={(k) => patchActive({ size: k as SizeKey })}
              />
              <Sep />
              <span className="aw-rlabel">Orientation</span>
              <div className="aw-seg" role="group" aria-label="Orientation">
                <button type="button" className={!active.landscape ? "is-active" : ""} onClick={() => patchActive({ landscape: false })}>Portrait</button>
                <button type="button" className={active.landscape ? "is-active" : ""} onClick={() => patchActive({ landscape: true })}>Landscape</button>
              </div>
              <Sep />
              <span className="aw-rlabel">Margins</span>
              <PickMenu
                label="Margins"
                shown={margLabel}
                width={92}
                items={MARGIN_KEYS.map((m) => ({ key: m, label: m[0].toUpperCase() + m.slice(1) }))}
                onPick={(k) => patchActive({ margin: k as MarginKey })}
              />
              <Sep />
              <span className="aw-rlabel">Header</span>
              <input
                className="aw-rinput"
                placeholder="Header text"
                maxLength={80}
                value={active.header ?? ""}
                onChange={(e) => patchActive({ header: e.target.value })}
                aria-label="Header text"
              />
              <span className="aw-rlabel">Footer</span>
              <input
                className="aw-rinput"
                placeholder="Footer text"
                maxLength={80}
                value={active.footer ?? ""}
                onChange={(e) => patchActive({ footer: e.target.value })}
                aria-label="Footer text"
              />
              <label className="aw-check">
                <input
                  type="checkbox"
                  checked={!!active.pageNumbers}
                  onChange={(e) => patchActive({ pageNumbers: e.target.checked })}
                />
                Page numbers
              </label>
              <label className="aw-check" title="Shrink the text automatically so everything fits on a single page when printing">
                <input
                  type="checkbox"
                  checked={fitOn}
                  onChange={(e) => patchActive({ fitOnePage: e.target.checked })}
                />
                Fit to one page
              </label>
            </>
          )}

          {tab === "view" && (
            <>
              <Btn text label="Find & Replace (Ctrl+F)" active={findOpen} onClick={() => setFindOpen((o) => !o)}>Find &amp; Replace</Btn>
              <Btn text label="Outline" active={outlineOpen} onClick={() => setOutlineOpen((o) => !o)}>Outline</Btn>
              <Sep />
              <Btn text label="Zoom out" onClick={() => setZoom((z) => Math.max(50, z - 10))}>Zoom −</Btn>
              <Btn text label="Zoom in" onClick={() => setZoom((z) => Math.min(200, z + 10))}>Zoom +</Btn>
              <Btn text label="Reset zoom" onClick={() => setZoom(100)}>100%</Btn>
              <span className="aw-hint">{zoom}% · Find: Ctrl+F</span>
            </>
          )}

          {tab === "table" && (
            <>
              <Btn text label="Add row above" onClick={() => c?.addRowBefore().run()}>Row ↑</Btn>
              <Btn text label="Add row below" onClick={() => c?.addRowAfter().run()}>Row ↓</Btn>
              <Btn text label="Delete row" onClick={() => c?.deleteRow().run()}>Del row</Btn>
              <Sep />
              <Btn text label="Add column left" onClick={() => c?.addColumnBefore().run()}>Col ←</Btn>
              <Btn text label="Add column right" onClick={() => c?.addColumnAfter().run()}>Col →</Btn>
              <Btn text label="Delete column" onClick={() => c?.deleteColumn().run()}>Del col</Btn>
              <Sep />
              <Btn text label="Merge cells" disabled={!editor?.can().mergeCells()} onClick={() => c?.mergeCells().run()}>Merge</Btn>
              <Btn text label="Split cell" disabled={!editor?.can().splitCell()} onClick={() => c?.splitCell().run()}>Split</Btn>
              <Btn text label="Toggle header row" onClick={() => c?.toggleHeaderRow().run()}>Header</Btn>
              <PickMenu
                label="Cell color"
                shown="Cell color"
                width={110}
                items={CELL_COLORS.map(([name, hex]) => ({
                  key: hex,
                  label: name,
                  style: hex ? { background: hex, color: DARK_CELLS.includes(hex) ? "#ffffff" : "#10231a" } : undefined,
                }))}
                onPick={(k) => editor?.chain().focus().setCellAttribute("backgroundColor", k || null).run()}
              />
              <Sep />
              <Btn text label="Delete table" onClick={() => c?.deleteTable().run()}>Delete table</Btn>
            </>
          )}
        </div>
      </div>

      {findOpen && (
        <div
          className="aw-findbox aw-no-print"
          role="dialog"
          aria-label="Find and replace"
          onKeyDown={(e) => {
            if (e.key === "Escape") setFindOpen(false);
          }}
        >
          <div className="aw-findrow">
            <input
              ref={findInputRef}
              className="aw-rinput"
              placeholder="Find"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  jumpFind(e.shiftKey ? -1 : 1);
                }
              }}
              aria-label="Find"
            />
            <span className="aw-findcount">
              {findText ? (matchCount ? matchCur + 1 + " / " + matchCount : "0 results") : ""}
            </span>
            <button type="button" className="aw-btn" title="Previous (Shift+Enter)" onClick={() => jumpFind(-1)}>↑</button>
            <button type="button" className="aw-btn" title="Next (Enter)" onClick={() => jumpFind(1)}>↓</button>
            <button type="button" className="aw-btn" title="Close" aria-label="Close" onClick={() => setFindOpen(false)}><X size={16} /></button>
          </div>
          <div className="aw-findrow">
            <input
              className="aw-rinput"
              placeholder="Replace with"
              value={replText}
              onChange={(e) => setReplText(e.target.value)}
              aria-label="Replace with"
            />
            <button type="button" className="aw-fbtn" onClick={replaceOne}>Replace</button>
            <button type="button" className="aw-fbtn" onClick={replaceAll}>All</button>
          </div>
          <label className="aw-check">
            <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} />
            Match case
          </label>
        </div>
      )}

      {outlineOpen && (
        <div className="aw-outline aw-no-print" role="dialog" aria-label="Document outline">
          <div className="aw-outline-head">
            <span>Outline</span>
            <button type="button" className="aw-btn" title="Close" aria-label="Close" onClick={() => setOutlineOpen(false)}><X size={16} /></button>
          </div>
          <div className="aw-outline-body">
            {getHeadings().length === 0 ? (
              <p className="aw-outline-empty">No headings yet. Use Heading 1/2/3 to create sections.</p>
            ) : (
              getHeadings().map((h, i) => (
                <button
                  key={i}
                  type="button"
                  className="aw-outline-item"
                  style={{ paddingLeft: 8 + (h.level - 1) * 14 }}
                  onClick={() => jumpToHeading(h.pos)}
                >
                  H{h.level} · {h.text || "(empty)"}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <main className="aw-stage">
        <article className="aw-paper" style={paperStyle}>
          {active.header ? <div className="aw-hf aw-hf-head">{active.header}</div> : null}
          {fitOn ? (
            <div
              ref={fitOuterRef}
              className="aw-fit-outer"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget || e.target === fitInnerRef.current) {
                  e.preventDefault();
                  editor?.commands.focus("end");
                }
              }}
            >
              <div
                ref={fitInnerRef}
                className="aw-fit-inner"
                style={{ width: 100 / fitScale + "%", transform: "scale(" + fitScale + ")" }}
              >
                <EditorContent editor={editor} />
              </div>
              {fitScale < 1 ? (
                <span className="aw-fit-badge aw-no-print">Fit to one page: {Math.round(fitScale * 100)}%</span>
              ) : null}
            </div>
          ) : (
            <EditorContent editor={editor} />
          )}
          {active.footer || active.pageNumbers ? (
            <div className="aw-hf aw-hf-foot">
              {[active.footer, active.pageNumbers ? "Page #" : ""].filter(Boolean).join("   ·   ")}
            </div>
          ) : null}
        </article>
      </main>

      <ScrollJump />

      <footer className="aw-footer aw-no-print">
        <span>{words} words</span>
        <span>{charCount} characters</span>
        <span>
          Page {pageInfo.cur} of {pageInfo.total} · {active.size} · {active.landscape ? "Landscape" : "Portrait"}
        </span>
        <span className="aw-jumpbar">
          <button type="button" aria-label="Go to top of document" title="Go to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑ Top</button>
          <button type="button" aria-label="Go to end of document" title="Go to end" onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" })}>↓ End</button>
        </span>
        <span className="aw-footer-note">Drafts are kept on this device only</span>
        <span className="aw-zoom">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(50, z - 10))}>−</button>
          <input
            type="range"
            min={50}
            max={200}
            step={10}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
          />
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
          <button type="button" aria-label="Reset zoom" onClick={() => setZoom(100)}>{zoom}%</button>
        </span>
      </footer>
    </div>
  );
}

const CSS = `
.aw-root{min-height:100vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#e9f4ec 0%,#f6faf7 220px);color:#10231a;font-family:system-ui,-apple-system,"Segoe UI","Noto Sans Bengali",sans-serif}
.aw-header{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:10px 20px;background:linear-gradient(135deg,#04290f 0%,#00561b 55%,#00872a 100%);border-bottom:3px solid #f5c518;color:#fff}
.aw-back{display:inline-flex;align-items:center;gap:6px;color:#fff;text-decoration:none;font-size:14px;padding:8px 12px;border-radius:999px;background:rgba(255,255,255,.12)}
.aw-back:hover{background:rgba(255,255,255,.22)}
.aw-brand{display:flex;align-items:center;gap:12px;flex:1;min-width:240px}
.aw-logo{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#ffe066,#e0a800);color:#04290f;box-shadow:0 2px 10px rgba(0,0,0,.3)}
.aw-brand-text{display:flex;flex-direction:column;min-width:0;flex:1}
.aw-brand-text strong{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#f5c518}
.aw-title{background:transparent;border:0;border-bottom:1px dashed rgba(255,255,255,.35);color:#fff;font-size:18px;font-weight:600;padding:2px 0;outline:none;width:100%;max-width:460px}
.aw-title:focus{border-bottom-color:#f5c518}
.aw-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aw-status{font-size:12px;color:#c8e6cf;min-width:120px;text-align:right}
.aw-jump{position:fixed;right:28px;bottom:170px;z-index:40;width:46px;height:46px;border-radius:50%;border:2px solid #f5c518;background:#0b4f24;color:#fff;font-size:22px;font-weight:700;line-height:1;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35)}
.aw-jump:hover{background:#08763a}
.aw-jumpbar{display:inline-flex;gap:6px}
.aw-jumpbar button{border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;cursor:pointer}
.aw-jumpbar button:hover{background:rgba(255,255,255,.15)}
.aw-outline{position:fixed;right:16px;top:120px;width:260px;max-height:60vh;overflow:auto;background:#fff;border:1px solid #d7e8dc;border-radius:12px;box-shadow:0 8px 24px rgba(0,60,20,.15);z-index:30;padding:8px}
.aw-outline-head{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:13px;margin-bottom:6px}
.aw-outline-body{display:flex;flex-direction:column;gap:2px}
.aw-outline-item{text-align:left;border:0;background:transparent;padding:6px 8px;border-radius:6px;cursor:pointer;font-size:13px}
.aw-outline-item:hover{background:#eef7f0}
.aw-outline-empty{font-size:12px;color:#666;margin:0}
@media(max-width:760px){.aw-outline{left:8px;right:8px;top:auto;bottom:70px;width:auto;max-height:40vh}}
@media print{.aw-jump{display:none!important}}
.aw-cta{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;border:1px solid transparent}
.aw-cta.ghost{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.3)}
.aw-cta.ghost:hover{background:rgba(255,255,255,.2)}
select.aw-cta{appearance:auto;cursor:pointer;color:#fff}
select.aw-cta option{color:#10231a;background:#fff}
.aw-pages-back{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:70;display:flex;justify-content:flex-end}
.aw-pages{width:min(380px,92vw);height:100%;background:#fff;color:#10231a;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:-8px 0 30px rgba(0,0,0,.25)}
.aw-pages-head{display:flex;justify-content:space-between;align-items:center;font-size:16px}
.aw-pages-x,.aw-pages-del{border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer;color:#5b6b60;padding:4px 10px;border-radius:8px}
.aw-pages-x:hover,.aw-pages-del:hover{background:#eef5ef}
.aw-pages-q{border:1px solid #cfd8d1;border-radius:10px;padding:9px 12px;font-size:14px;outline:none}
.aw-pages-q:focus{border-color:#00872a}
.aw-pages-list{list-style:none;margin:0;padding:0;overflow:auto;display:flex;flex-direction:column;gap:6px}
.aw-pages-item{display:flex;align-items:stretch;border:1px solid #e1e8e3;border-radius:12px}
.aw-pages-item.is-active{border-color:#00872a;background:#f1faf3}
.aw-pages-main{flex:1;text-align:left;border:0;background:transparent;cursor:pointer;padding:10px 12px;display:grid;grid-template-columns:auto 1fr;gap:2px 10px;color:inherit}
.aw-pages-n{grid-row:1 / span 3;align-self:center;background:#ffd23f;color:#1d2b00;border-radius:999px;min-width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px}
.aw-pages-t{font-weight:700;font-size:14px}
.aw-pages-m{font-size:12px;color:#5b6b60}
.aw-pages-s{font-size:12px;color:#335b3f;background:#fff7cc;border-radius:6px;padding:2px 6px}
.aw-pages-none{padding:14px;color:#5b6b60;font-size:14px}
.aw-docs-back{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:70;display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px}
.aw-docs{width:min(980px,100%);max-height:86vh;background:#fff;color:#10231a;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.35);display:flex;flex-direction:column;overflow:hidden}
.aw-docs-head{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #e6ece8;background:linear-gradient(135deg,#f3fbf5,#fff)}
.aw-docs-title{display:flex;gap:12px;align-items:center}
.aw-docs-title small{display:block;color:#5b6b60;font-size:12px}
.aw-docs-ico{width:38px;height:38px;border-radius:12px;background:#ffd23f;color:#1d2b00;display:inline-flex;align-items:center;justify-content:center}
.aw-docs-tools{display:flex;gap:8px;align-items:center}
.aw-docs-q{border:1px solid #cfd8d1;border-radius:10px;padding:9px 12px;font-size:14px;outline:none;min-width:200px}
.aw-docs-q:focus{border-color:#00872a}
.aw-docs-sort{border:1px solid #cfd8d1;border-radius:10px;padding:9px 10px;font-size:14px;background:#fff;color:#10231a}
.aw-docs-list{list-style:none;margin:0;padding:6px 12px 12px;overflow:auto}
.aw-docs-row{display:flex;align-items:center;border-bottom:1px solid #eef2ef}
.aw-docs-row.is-active{background:#f1faf3;border-radius:12px}
.aw-docs-main{flex:1;display:flex;align-items:center;gap:14px;text-align:left;border:0;background:transparent;cursor:pointer;padding:14px 10px;color:inherit}
.aw-docs-main:hover{background:#f6fbf7;border-radius:12px}
.aw-docs-file{width:44px;height:44px;border-radius:12px;background:#e6f4ea;color:#00872a;display:inline-flex;align-items:center;justify-content:center;flex:none}
.aw-docs-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.aw-docs-name{font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-docs-sub{font-size:12px;color:#5b6b60}
.aw-docs-snip{font-size:12px;color:#335b3f;background:#fff7cc;border-radius:6px;padding:2px 6px;align-self:flex-start}
.aw-docs-when{font-size:12px;color:#5b6b60;white-space:nowrap}
.aw-docs-go{font-size:20px;color:#8a9a8f;padding:0 6px}
.aw-docs-none{padding:24px;text-align:center;color:#5b6b60}
.aw-saveas{width:min(460px,100%);background:#fff;color:#10231a;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 60px rgba(0,0,0,.35);margin-top:14vh}
.aw-saveas small{color:#5b6b60;font-size:12px}
.aw-saveas-l{font-size:13px;font-weight:600}
.aw-saveas-actions{display:flex;flex-wrap:wrap;gap:8px}
.aw-sa-btn{border:1px solid #cfd8d1;background:#fff;border-radius:999px;padding:9px 14px;font-size:14px;font-weight:600;cursor:pointer;color:#10231a}
.aw-sa-btn.primary{background:linear-gradient(135deg,#ffe066,#e0a800);border-color:transparent;color:#1d2b00}
.aw-cta{font-size:13.5px!important;padding:8px 12px!important;gap:6px!important;white-space:nowrap!important;min-height:0!important;height:auto!important;line-height:1.2!important}
.aw-cta svg{width:15px!important;height:15px!important}
.aw-header{gap:10px;padding:8px 14px}
.aw-brand{min-width:170px;gap:10px}
.aw-logo{width:34px;height:34px;border-radius:10px}
.aw-logo svg{width:18px;height:18px}
.aw-title{font-size:16px;max-width:300px}
.aw-actions{gap:6px}
.aw-status{min-width:0;white-space:nowrap}
.aw-cta{padding:7px 10px!important}
.aw-img{position:relative;display:block;margin:6px 0;line-height:0}
.aw-img[data-align="left"]{text-align:left}
.aw-img[data-align="center"]{text-align:center}
.aw-img[data-align="right"]{text-align:right}
.aw-img-box{position:relative;display:inline-block;max-width:100%;cursor:grab}
.aw-img-box img{display:block;max-width:100%;height:auto}
.aw-img.ProseMirror-selectednode .aw-img-box{outline:2px solid #00872a;outline-offset:1px}
.aw-h{display:none;position:absolute;width:12px;height:12px;background:#fff;border:2px solid #00872a;border-radius:3px;z-index:3}
.aw-img.ProseMirror-selectednode .aw-h{display:block}
.aw-h-nw{left:-7px;top:-7px;cursor:nwse-resize}
.aw-h-ne{right:-7px;top:-7px;cursor:nesw-resize}
.aw-h-sw{left:-7px;bottom:-7px;cursor:nesw-resize}
.aw-h-se{right:-7px;bottom:-7px;cursor:nwse-resize}
.aw-img-bar{display:none;position:absolute;left:50%;top:-40px;transform:translateX(-50%);gap:2px;background:#fff;border:1px solid #cfd8d1;border-radius:999px;padding:3px 6px;box-shadow:0 4px 14px rgba(0,0,0,.2);z-index:4;line-height:1;white-space:nowrap}
.aw-img.ProseMirror-selectednode .aw-img-bar{display:flex}
.aw-img-bar button{border:0;background:transparent;font-size:12px;font-weight:600;padding:6px 9px;border-radius:999px;cursor:pointer;color:#10231a}
.aw-img-bar button:hover{background:#e6f4ea}
.aw-img-box{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.aw-img.is-dragging{opacity:.35}
.aw-drag-ghost{position:fixed;z-index:200;pointer-events:none;opacity:.85;box-shadow:0 8px 24px rgba(0,0,0,.35);border-radius:6px;overflow:hidden;line-height:0}
.aw-drop-line{position:fixed;z-index:199;height:4px;background:#00872a;border-radius:2px;pointer-events:none;box-shadow:0 0 0 2px rgba(0,135,42,.25)}
.aw-img[data-wrap="left"]{float:left;margin:6px 14px 6px 0;max-width:60%}
.aw-img[data-wrap="right"]{float:right;margin:6px 0 6px 14px;max-width:60%}
.aw-prose::after{content:"";display:block;clear:both}
.aw-img-size{display:none;position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.65);color:#fff;font-size:11px;padding:2px 6px;border-radius:6px;line-height:1.3}
.aw-img.is-resizing .aw-img-size{display:block}
@media print{.aw-h,.aw-img-bar,.aw-img-size{display:none!important}.aw-img-box{outline:0!important}}
.aw-cta.gold{background:linear-gradient(135deg,#ffe066,#e0a800);color:#1d2b00;box-shadow:0 2px 10px rgba(224,168,0,.45)}
.aw-cta.gold:hover{filter:brightness(1.05)}
.aw-cta:disabled{opacity:.6;cursor:wait}
.aw-tabs{display:flex;align-items:center;width:min(1180px,calc(100% - 24px));margin:10px auto 0}
.aw-tablist{display:flex;align-items:center;gap:6px;overflow-x:auto;padding:4px 2px;max-width:100%}
.aw-tab{display:flex;align-items:center;background:#fff;border:1px solid #d7e8dc;border-radius:12px;white-space:nowrap}
.aw-tab.is-active{background:linear-gradient(135deg,#00561b,#00872a);border-color:#00561b;box-shadow:0 3px 12px rgba(0,87,27,.35)}
.aw-tab-main{display:flex;align-items:center;gap:8px;padding:7px 4px 7px 10px;border:0;background:transparent;cursor:pointer;color:#17402a;font-size:13px;font-weight:600;max-width:180px}
.aw-tab.is-active .aw-tab-main{color:#fff}
.aw-tab-n{display:grid;place-items:center;min-width:20px;height:20px;border-radius:6px;background:#e6f4ea;color:#00561b;font-size:11px;font-weight:800}
.aw-tab.is-active .aw-tab-n{background:#f5c518;color:#1d2b00}
.aw-tab-t{overflow:hidden;text-overflow:ellipsis}
.aw-tab-x{display:grid;place-items:center;width:22px;height:22px;margin-right:6px;border:0;border-radius:6px;background:transparent;color:#6b7f72;cursor:pointer}
.aw-tab-x:hover{background:rgba(220,38,38,.15);color:#b91c1c}
.aw-tab.is-active .aw-tab-x{color:#c8e6cf}
.aw-tab-add{display:grid;place-items:center;flex:0 0 auto;width:34px;height:34px;border-radius:12px;border:1px dashed #00872a;background:#f3faf5;color:#00561b;cursor:pointer}
.aw-tab-add:hover{background:#e0f2e6}
.aw-ribbon{position:sticky;top:0;z-index:20;margin:8px auto 0;width:min(1180px,calc(100% - 24px));background:#fff;border:1px solid #d7e8dc;border-radius:16px;box-shadow:0 6px 24px rgba(0,60,20,.12)}
.aw-rtabs{display:flex;align-items:flex-end;gap:2px;padding:6px 10px 0;border-bottom:1px solid #e3efe7}
.aw-rtab{padding:7px 16px;border:0;border-radius:10px 10px 0 0;background:transparent;font-size:13px;font-weight:700;color:#4d6a58;cursor:pointer;border-bottom:3px solid transparent}
.aw-rtab:hover{background:#f0f8f2}
.aw-rtab.is-active{color:#00561b;border-bottom-color:#00872a;background:#f3faf5}
.aw-rtab-table{color:#8a6a00}
.aw-rtab-table.is-active{color:#6b5200;border-bottom-color:#f5c518;background:#fff8dc}
.aw-rbody{display:flex;align-items:center;gap:2px;flex-wrap:wrap;padding:6px 10px;min-height:48px}
.aw-rlabel{font-size:12px;font-weight:700;color:#4d6a58;margin:0 6px 0 2px}
.aw-hint{margin-left:12px;font-size:12px;color:#6b8374}
.aw-btn{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;border:0;background:transparent;color:#17402a;cursor:pointer}
.aw-btn.aw-txtbtn{width:auto;padding:0 10px;font-size:13px;font-weight:600}
.aw-btn:hover:not(:disabled){background:#e9f4ec}
.aw-btn.is-active{background:#00872a;color:#fff}
.aw-btn:disabled{opacity:.35;cursor:default}
.aw-sep{width:1px;height:22px;background:#d7e8dc;margin:0 6px}
.aw-colormenu{position:relative}
.aw-colorbtn{grid-template-rows:auto auto;align-content:center;gap:0}
.aw-colorA{font-weight:800;font-size:15px;line-height:1}
.aw-colorbar{display:block;width:16px;height:4px;border-radius:2px;margin-top:2px;border:1px solid rgba(0,0,0,.15)}
.aw-colorbtn.is-open{background:#e9f4ec}
.aw-palette{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);z-index:50;width:318px;max-width:calc(100vw - 24px);padding:12px;background:#fff;border:1px solid #d7e8dc;border-top:3px solid #f5c518;border-radius:14px;box-shadow:0 14px 40px rgba(0,60,20,.25)}
.aw-palette-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;color:#17402a}
.aw-palette-head strong{letter-spacing:.12em;text-transform:uppercase;color:#00561b}
.aw-swatches{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}
.aw-swatch{aspect-ratio:1;border-radius:8px;border:1px solid rgba(0,0,0,.18);cursor:pointer;padding:0;transition:transform .12s}
.aw-swatch:hover{transform:scale(1.2);box-shadow:0 2px 8px rgba(0,0,0,.3)}
.aw-swatch.is-current{outline:2px solid #00872a;outline-offset:2px}
.aw-palette-foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
.aw-palette-reset{border:1px solid #d7e8dc;background:#f6faf7;border-radius:999px;padding:6px 12px;font-size:12px;cursor:pointer;color:#17402a}
.aw-palette-custom{display:flex;align-items:center;gap:8px;font-size:12px;color:#17402a}
.aw-palette-custom input{width:28px;height:24px;border:0;padding:0;background:none;cursor:pointer}
.aw-pickbtn{display:inline-flex;align-items:center;justify-content:space-between;gap:4px;height:34px;padding:0 8px;border-radius:9px;border:1px solid #d7e8dc;background:#fff;font-size:13px;color:#17402a;cursor:pointer}
.aw-pickbtn:hover,.aw-pickbtn.is-open{background:#e9f4ec;border-color:#00872a}
.aw-pickval{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-picklist{position:absolute;top:calc(100% + 6px);left:0;z-index:50;min-width:100%;max-height:280px;overflow:auto;padding:6px;background:#fff;border:1px solid #d7e8dc;border-top:3px solid #f5c518;border-radius:12px;box-shadow:0 14px 40px rgba(0,60,20,.25)}
.aw-pickitem{display:block;width:100%;padding:7px 12px;border:0;border-radius:8px;background:transparent;text-align:left;font-size:14px;color:#10231a;cursor:pointer;white-space:nowrap}
.aw-pickitem:hover{background:#e6f4ea}
.aw-rinput{height:34px;padding:0 10px;border:1px solid #d7e8dc;border-radius:9px;font-size:13px;color:#10231a;background:#fff;min-width:140px}
.aw-rinput:focus{outline:2px solid rgba(0,135,42,.25);border-color:#00872a}
.aw-check{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#17402a;cursor:pointer;margin-left:6px}
.aw-prose .aw-find{background:#fff3a3;border-radius:2px}
.aw-prose .aw-find-cur{background:#f5a623;border-radius:2px}
.aw-findbox{position:fixed;top:132px;right:24px;z-index:45;width:340px;max-width:calc(100vw - 24px);padding:12px;display:flex;flex-direction:column;gap:8px;background:#fff;border:1px solid #d7e8dc;border-top:3px solid #f5c518;border-radius:14px;box-shadow:0 14px 40px rgba(0,60,20,.25)}
.aw-findrow{display:flex;align-items:center;gap:6px}
.aw-findrow .aw-rinput{flex:1;min-width:0}
.aw-findcount{font-size:12px;color:#5b7566;min-width:56px;text-align:center;white-space:nowrap}
.aw-fbtn{padding:7px 12px;border-radius:9px;border:1px solid #d7e8dc;background:#f6faf7;font-size:13px;cursor:pointer;color:#17402a}
.aw-fbtn:hover{background:#e6f4ea}
.aw-paper{zoom:var(--aw-zoom,1)}
.aw-pagebreak{position:relative;height:0;border-top:2px dashed #9bbfa7;margin:1.6em 0}
.aw-pagebreak:after{content:"Page break";position:absolute;top:-9px;left:50%;transform:translateX(-50%);background:#fff;padding:0 8px;font-size:11px;color:#6b8374}
.aw-pagebreak.ProseMirror-selectednode{border-top-color:#00872a}
.aw-zoom{display:inline-flex;align-items:center;gap:6px;margin-left:12px}
.aw-zoom button{border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:6px;min-width:24px;height:22px;padding:0 6px;cursor:pointer}
.aw-zoom input{width:110px;accent-color:#f5c518}
.aw-hf{font-size:12px;color:#6b7280;text-align:center}
.aw-hf-head{border-bottom:1px dashed #d7e8dc;padding-bottom:6px;margin-bottom:14px}
.aw-hf-foot{border-top:1px dashed #d7e8dc;padding-top:6px;margin-top:18px}
.aw-prose img{max-width:100%;height:auto;border-radius:4px;display:block;margin:.6em 0}
.aw-prose img.ProseMirror-selectednode{outline:2px solid #00872a;outline-offset:2px}
.aw-seg{display:inline-flex;border:1px solid #d7e8dc;border-radius:10px;overflow:hidden;background:#fff}
.aw-seg button{padding:7px 12px;border:0;background:transparent;font-size:13px;cursor:pointer;color:#17402a}
.aw-seg button.is-active{background:#00872a;color:#fff}
.aw-stage{flex:1;padding:22px 12px 40px;display:flex;overflow-x:auto}
.aw-paper{flex:0 1 auto;margin:0 auto;width:var(--aw-w,210mm);max-width:100%;min-height:var(--aw-h,297mm);background:#fff;padding:var(--aw-pv,17mm) var(--aw-ph,19mm);border-radius:6px;border:1px solid #dfece3;box-shadow:0 10px 40px rgba(0,60,20,.15)}
.aw-prose{outline:none;min-height:calc(var(--aw-h,297mm) - 2 * var(--aw-pv,17mm));font-size:16px;line-height:1.7;color:#111}
.aw-prose p{margin:0 0 .7em}
.aw-prose h1{font-size:2em;font-weight:700;margin:.9em 0 .4em;line-height:1.25}
.aw-prose h2{font-size:1.5em;font-weight:700;margin:.8em 0 .4em;line-height:1.3}
.aw-prose h3{font-size:1.2em;font-weight:700;margin:.8em 0 .3em}
.aw-prose ul{list-style:disc;padding-left:1.6em;margin:0 0 .8em}
.aw-prose ol{list-style:decimal;padding-left:1.6em;margin:0 0 .8em}
.aw-prose li p{margin:0}
.aw-prose a{color:#1d4ed8;text-decoration:underline;cursor:pointer}
.aw-prose sub{font-size:.75em;vertical-align:sub}
.aw-prose sup{font-size:.75em;vertical-align:super}
.aw-prose ul[data-type="taskList"]{list-style:none;padding-left:.2em}
.aw-prose ul[data-type="taskList"] li{display:flex;align-items:flex-start;gap:8px}
.aw-prose ul[data-type="taskList"] li>label{margin-top:.45em;user-select:none}
.aw-prose ul[data-type="taskList"] li>div{flex:1}
.aw-prose ul[data-type="taskList"] li[data-checked="true"]>div{text-decoration:line-through;color:#6b7f72}
.aw-prose blockquote{border-left:4px solid #00872a;margin:.8em 0;padding:.2em 1em;color:#33493c;background:#f3faf5}
.aw-prose pre{background:#f3f4f6;border-radius:8px;padding:12px 14px;font-family:Consolas,monospace;font-size:14px;overflow:auto}
.aw-prose hr{border:0;border-top:2px solid #cfe3d5;margin:1.2em 0}
.aw-prose mark{border-radius:3px;padding:0 2px}
.aw-prose table{border-collapse:collapse;width:100%;margin:1em 0;table-layout:fixed}
.aw-prose td,.aw-prose th{border:1px solid #b9d3c1;padding:6px 10px;vertical-align:top;position:relative}
.aw-prose th{background:#e6f4ea;font-weight:700;text-align:left}
.aw-prose .selectedCell:after{content:"";position:absolute;inset:0;background:rgba(0,135,42,.15);pointer-events:none}
.aw-prose .column-resize-handle{position:absolute;right:-2px;top:0;bottom:0;width:4px;background:#00872a;pointer-events:none}
.aw-footer{position:sticky;bottom:0;display:flex;gap:18px;flex-wrap:wrap;align-items:center;padding:8px 20px;background:#04290f;color:#c8e6cf;font-size:12px;border-top:2px solid #f5c518}
.aw-footer-note{margin-left:auto;color:#f5c518}
@media (max-width:700px){.aw-paper{padding:20px 16px!important;min-height:600px!important}.aw-status{display:none}}
.aw-menu-chk,.aw-menu-btn{display:none}
@media (max-width:700px){
.aw-header{flex-wrap:wrap;gap:8px;padding:8px 10px}
.aw-back{padding:6px 10px!important;font-size:14px;flex:0 0 auto}
.aw-logo{display:none}
.aw-brand{flex:1 1 0;min-width:0;gap:8px}
.aw-brand-text{min-width:0;flex:1}
.aw-brand-text strong{display:none}
.aw-title{width:100%;min-width:0;font-size:15px}
.aw-menu-btn{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:42px;height:38px;border:1px solid rgba(255,255,255,.35);border-radius:10px;color:#fff;font-size:22px;line-height:1;cursor:pointer;user-select:none}
.aw-actions{display:none;flex:0 0 100%;flex-direction:column;align-items:stretch;gap:6px;padding:8px;background:rgba(0,0,0,.28);border-radius:12px;max-height:62vh;overflow-y:auto}
.aw-menu-chk:checked ~ .aw-actions{display:flex}
.aw-actions .aw-cta{width:100%;justify-content:flex-start}
.aw-tabs{width:calc(100% - 16px);overflow-x:auto;margin-top:6px}
.aw-ribbon{width:calc(100% - 16px);margin-top:6px;border-radius:12px}
.aw-rbody{flex-wrap:nowrap;overflow-x:auto;padding:4px 6px;min-height:44px;-webkit-overflow-scrolling:touch}
.aw-rbody>*{flex:0 0 auto}
.aw-picklist{position:fixed!important;left:8px;right:8px;top:auto!important;bottom:8px;width:auto;min-width:0;max-height:50vh;z-index:200}
.aw-stage{padding:8px 6px 24px}
.aw-footer{flex-wrap:wrap;gap:4px 12px;padding:6px 10px;font-size:12px}
.aw-footer>span:nth-child(2){display:none}
.aw-footer-note,.aw-jumpbar{display:none!important}
.aw-jump{right:14px;bottom:84px;width:42px;height:42px}
}
.aw-fit-outer{position:relative;overflow:hidden;cursor:text;height:calc(var(--aw-h,297mm) - 2 * var(--aw-pv,17mm) - 4mm)}
.aw-fit-inner{transform-origin:top left}
.aw-fit-inner .aw-prose{min-height:0}
.aw-fit-inner .aw-pagebreak{display:none}
.aw-fit-badge{position:absolute;right:4px;bottom:2px;background:#f5c518;color:#04290f;font-size:11px;padding:2px 8px;border-radius:10px}
@media print{
  .aw-no-print{display:none!important}
  .aw-fit-outer{overflow:hidden;break-inside:avoid;break-after:avoid;height:calc(var(--aw-h,297mm) - 2 * var(--aw-pv,17mm) - 4mm)!important}
  .aw-fit-badge{display:none!important}
  .aw-root{background:#fff}
  .aw-stage{padding:0;overflow:visible}
  .aw-paper{width:auto;max-width:none;min-height:0!important;padding:0!important;border:0;box-shadow:none;border-radius:0;margin:0}
  .aw-prose{min-height:0}
  .aw-paper{zoom:1!important}
  .aw-hf{display:none!important}
  .aw-pagebreak{break-after:page;border:0;margin:0;height:0}
  .aw-pagebreak:after{display:none}
}
`;
