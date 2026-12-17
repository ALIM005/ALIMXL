"use client";

import AppHeader from "./AppHeader";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold as BoldIcon, Italic as ItalicIcon, Underline as UnderlineIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Copy, Download, Image as ImageIcon, Play, Plus, Printer, Redo2, Trash2, Undo2, SlidersHorizontal, Layers, Compass, Pencil, Shapes as ShapesIcon, Paintbrush, Images, FilePlus2 as NewDocIcon, FileText as DocTextIcon, FileSpreadsheet as DocSheetIcon, Presentation as DocSlidesIcon, PenTool as DocDrawIcon, Database as DocDbIcon, Globe as DocHtmlIcon } from "lucide-react";
import {
  MAX_SLIDES,
  SLIDE_WIDTH,
  THEMES,
  addElement,
  addSlide,
  createImageElement,
  createShapeElement,
  deleteElement,
  deleteSlide,
  duplicateSlide,
  getTheme,
  moveSlide,
  renameDeck,
  makeId,
  sanitizeDeck,
  updateElement,
  updateSlide,
  setTransition,
  setAllTransitions,
  normalizeTransition,
  addAnimation,
  updateAnimation,
  removeAnimation,
  moveAnimation,
  playableAnimations,
  setAllBackgrounds,
} from "../lib/present-model.mjs";
import type { Transition, AnimationEffect, AnimationSpeed } from "../lib/present-model.mjs";
import type { Deck, ShapeKind, Slide, SlideElement, SlideLayout, Theme } from "../lib/present-model.mjs";
import { useRouter } from "next/navigation";
import { listDecks, saveDeck } from "../lib/present-store";
import type { StoredDeck } from "../lib/present-store";
import { exportPptx } from "../lib/present-export";
import { fileToPicture } from "../lib/present-image";
import { GALLERY_LAYOUTS, getLayoutDef } from "../lib/present-layouts.mjs";
import { DEFAULT_PANEL, DOCK_PANELS, nextPanel, normalizePanel, readyPanels } from "../lib/present-dock.mjs";
import { DRAWING_STYLES, STYLE_FILTERS, STYLE_PRESETS, buildRows, captureDrawingStyle, captureTextPreset, cleanCustomStyles, drawingMatches, drawingPatch, presetPatch, presetPreview, textMatches, MAX_CUSTOM_STYLES } from "../lib/present-style-presets.mjs";
import type { StyleItem } from "../lib/present-style-presets.mjs";
import { GALLERY_GROUPS, GALLERY_ITEMS, MAX_CUSTOM_THEMES, MAX_THEME_ITEMS, captureGalleryItem, cleanCustomThemes, filterGallery, galleryGeometry } from "../lib/present-gallery.mjs";
import type { CustomTheme, GalleryItem } from "../lib/present-gallery.mjs";
import { alignElement, cloneElement, reorderElement } from "../lib/present-arrange.mjs";
import type { AlignAction, ArrangeAction } from "../lib/present-arrange.mjs";
import { TRANSITIONS, defaultVariant, runTransition, speedSeconds, transitionPreviewStyle } from "../lib/present-transitions.mjs";
import { SOUNDS, playSound, startSound } from "../lib/present-sound.mjs";
import { GAP_OPTIONS, INDENT_OPTIONS, LINE_OPTIONS, SPACING_OPTIONS, clearRolePatch, extraCss, justifyFor, pxToCqw } from "../lib/present-text-extra.mjs";
import { BACKGROUND_KINDS, backgroundKind, slideBackgroundStyle } from "../lib/present-slide-bg.mjs";
import { elementFx, elementTransform, shapeTextColor } from "../lib/present-fx.mjs";
import { footerLabels, setFooter, setMasterStyle } from "../lib/present-master-view.mjs";
import { applyMasterDesign } from "../lib/present-master-apply.mjs";
import type { FooterText } from "../lib/present-master-view.mjs";
import { MasterCanvas } from "./PresentMasterView";
import { Palette } from "lucide-react";
import { Sparkles } from "lucide-react";
import { masterBackgroundStyle } from "../lib/present-masters.mjs";
import { MASTERS } from "../lib/present-model.mjs";
import { filterElements, filterSlides } from "../lib/present-navigator.mjs";
import { SHAPES, getShape, SHAPE_CATEGORIES } from "../lib/present-shapes.mjs";
import { hasLowContrast } from "../lib/present-properties.mjs";
import { PALETTE, normalizeHex, pushRecent } from "../lib/present-colors.mjs";
import { SLIDE_FORMATS, getSlideSize, setSlideFormat } from "../lib/present-model.mjs";
import { TEXT_FONTS, resolveTextStyle, setSlideTextStyle, setAllTextStyles, sizePercent, pctSizeId } from "../lib/present-style.mjs";
import type { TextStylePatch, TextStyleKey } from "../lib/present-style.mjs";
import { MIN_FRAME, resetSlideFrames, setSlideFrame } from "../lib/present-frames.mjs";
import type { Frame, FrameRole, Frames } from "../lib/present-frames.mjs";
import type { SlideSize } from "../lib/present-model.mjs";

type HistoryState = { past: Deck[]; present: Deck; future: Deck[]; key: string; at: number };
type DragState = {
  id: string;
  mode: "move" | "nw" | "ne" | "sw" | "se";
  px: number;
  py: number;
  ox: number;
  oy: number;
  ow: number;
  oh: number;
  scale: number;
};
const HANDLES = [
  { mode: "nw", pos: { left: "-0.9cqw", top: "-0.9cqw" }, cursor: "nwse-resize" },
  { mode: "ne", pos: { right: "-0.9cqw", top: "-0.9cqw" }, cursor: "nesw-resize" },
  { mode: "sw", pos: { left: "-0.9cqw", bottom: "-0.9cqw" }, cursor: "nesw-resize" },
  { mode: "se", pos: { right: "-0.9cqw", bottom: "-0.9cqw" }, cursor: "nwse-resize" },
] as const;
type SlideMenuTarget = { kind: "element"; id: string } | { kind: "frame"; role: FrameRole; frames: Frames } | { kind: "slide" };
type MenuChild = { id: string; label: string; onClick: () => void };
type MenuEntry = "sep" | { id: string; label: string; hint?: string; disabled?: boolean; onClick?: () => void; children?: MenuChild[] };
type CtxDialog =
  | { type: "pos"; target: "element"; id: string; x: string; y: string; w: string; h: string }
  | { type: "pos"; target: "frame"; role: FrameRole; frames: Frames; x: string; y: string; w: string; h: string }
  | { type: "line"; id: string; color: string; width: string; none: boolean }
  | { type: "area"; id: string; color: string };
type FrameMode = "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
type FrameDrag = { role: FrameRole; mode: FrameMode; px: number; py: number; o: Frame; w: number; h: number };
const FRAME_STRIPS = [
  { mode: "move", pos: { left: 0, top: 0, width: "100%", height: "1.2cqw" } },
  { mode: "move", pos: { left: 0, bottom: 0, width: "100%", height: "1.2cqw" } },
  { mode: "move", pos: { left: 0, top: 0, width: "1.2cqw", height: "100%" } },
  { mode: "move", pos: { right: 0, top: 0, width: "1.2cqw", height: "100%" } },
] as const;
const FRAME_HANDLES = [
  { mode: "nw", pos: { left: "0%", top: "0%" }, cursor: "nwse-resize" },
  { mode: "n", pos: { left: "50%", top: "0%" }, cursor: "ns-resize" },
  { mode: "ne", pos: { left: "100%", top: "0%" }, cursor: "nesw-resize" },
  { mode: "e", pos: { left: "100%", top: "50%" }, cursor: "ew-resize" },
  { mode: "se", pos: { left: "100%", top: "100%" }, cursor: "nwse-resize" },
  { mode: "s", pos: { left: "50%", top: "100%" }, cursor: "ns-resize" },
  { mode: "sw", pos: { left: "0%", top: "100%" }, cursor: "nesw-resize" },
  { mode: "w", pos: { left: "0%", top: "50%" }, cursor: "ew-resize" },
] as const;
type Action =
  | { type: "edit"; update: (deck: Deck) => Deck; key: string; now: number }
  | { type: "undo" }
  | { type: "redo" };

function initState(deck: Deck): HistoryState {
  return { past: [], present: deck, future: [], key: "", at: 0 };
}

function reducer(state: HistoryState, action: Action): HistoryState {
  switch (action.type) {
    case "edit": {
      const next = action.update(state.present);
      if (next === state.present) return state;
      const merge =
        action.key !== "" && state.key === action.key && action.now - state.at < 1000 && state.past.length > 0;
      return {
        past: merge ? state.past : [...state.past, state.present].slice(-100),
        present: next,
        future: [],
        key: action.key,
        at: action.now,
      };
    }
    case "undo": {
      if (state.past.length === 0) return state;
      return {
        past: state.past.slice(0, -1),
        present: state.past[state.past.length - 1],
        future: [state.present, ...state.future],
        key: "",
        at: 0,
      };
    }
    case "redo": {
      if (state.future.length === 0) return state;
      return {
        past: [...state.past, state.present],
        present: state.future[0],
        future: state.future.slice(1),
        key: "",
        at: 0,
      };
    }
    default:
      return state;
  }
}

const CSS = `
.ap-root{display:flex;flex-direction:column;height:100vh;background:#E9F4EC;color:#0F1F17;font-family:system-ui,-apple-system,"Segoe UI",Inter,sans-serif}
.ap-title{display:flex;align-items:center;gap:14px;padding:0 16px;height:48px;background:#04290F;color:#fff;flex:none}
.ap-title a{display:flex;align-items:center;gap:6px;color:#E9F4EC;text-decoration:none;font-size:14px}
.ap-title a:hover{color:#F2B705}
.ap-nav{display:flex;align-items:center;gap:6px;background:transparent;border:1px solid rgba(255,255,255,.3);border-radius:6px;color:#E9F4EC;font-size:13px;padding:4px 10px;cursor:pointer}
.ap-nav:hover{color:#F2B705;border-color:#F2B705}
.ap-brand{font-weight:800;color:#F2B705;letter-spacing:.2px}
.ap-name{background:transparent;border:1px solid transparent;border-radius:6px;color:#fff;font-size:15px;padding:5px 8px;min-width:120px;width:min(360px,40vw)}
.ap-name:hover,.ap-name:focus{border-color:rgba(255,255,255,.35);background:rgba(255,255,255,.08);outline:none}
.ap-ribbon{display:flex;align-items:stretch;gap:4px;padding:6px 12px;background:#fff;border-bottom:1px solid #cfe3d5;flex:none;overflow-x:auto}
.ap-group{display:flex;flex-direction:column;justify-content:space-between;padding:0 10px;border-right:1px solid #dcebe0}
.ap-group:last-child{border-right:none}
.ap-row{display:flex;gap:2px;align-items:center;flex:1}
.ap-cap{font-size:11px;color:#5a7364;text-align:center;margin-top:2px}
.ap-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:58px;padding:6px 6px;border:1px solid transparent;border-radius:8px;background:transparent;color:#0F1F17;font-size:12px;cursor:pointer}
.ap-btn:hover:not(:disabled){background:#E9F4EC;border-color:#cfe3d5}
.ap-btn:disabled{opacity:.4;cursor:default}
.ap-menu-item{display:flex;align-items:center;gap:10px;width:100%;padding:7px 12px;border:0;border-radius:6px;background:transparent;color:#0F1F17;font-size:13px;text-align:left;cursor:pointer}
.ap-menu-item:hover{background:#E9F4EC}
.ap-btn.primary{background:#107C41;color:#fff}
.ap-btn.primary:hover:not(:disabled){background:#0b6334;border-color:#0b6334}
.ap-ribbon{background:linear-gradient(180deg,#fff 0%,#F6F3FF 100%);border-bottom:2px solid #F2A31B;padding:4px 12px}
.ap-group{position:relative;justify-content:center}
.ap-cap{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ap-btn{background:linear-gradient(160deg,#33268A 0%,#1B1450 100%);border:1px solid rgba(255,199,44,.55);color:#FFD24A;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 2px 6px rgba(27,20,80,.35);transition:transform .12s ease,box-shadow .12s ease,background .12s ease}
.ap-btn span{color:#F4EEFF}
.ap-btn:hover:not(:disabled),.ap-btn[aria-expanded="true"]{background:linear-gradient(135deg,#FF7A2B 0%,#FFC72C 100%);border-color:#FFE08A;color:#1B1450;transform:translateY(-1px);box-shadow:0 4px 12px rgba(242,106,33,.45)}
.ap-btn:hover:not(:disabled) span,.ap-btn[aria-expanded="true"] span{color:#1B1450}
.ap-btn:active:not(:disabled){transform:translateY(0)}
.ap-btn:focus-visible{outline:2px solid #FFC72C;outline-offset:2px}
.ap-btn:disabled{opacity:.45;filter:saturate(.5);box-shadow:none}
.ap-btn.primary{background:linear-gradient(135deg,#F26A21 0%,#FFC72C 100%);border-color:#FFE08A;color:#1B1450;box-shadow:0 3px 10px rgba(242,106,33,.45)}
.ap-btn.primary span{color:#1B1450;font-weight:600}
.ap-btn.primary:hover:not(:disabled){background:linear-gradient(135deg,#FF7A2B 0%,#FFD84D 100%);border-color:#fff}
.ap-menu-item{color:#1B1450}
.ap-menu-item:disabled{opacity:.5;cursor:default}
.ap-fd-back{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;background:rgba(21,15,66,.5)}
.ap-fd{width:min(460px,92vw);max-height:80vh;display:flex;flex-direction:column;background:#fff;border-radius:14px;border:2px solid #F2A31B;box-shadow:0 20px 50px rgba(21,15,66,.45);color:#1B1450}
.ap-fd-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 10px 16px;background:linear-gradient(135deg,#33268A,#1B1450);color:#FFD24A;border-radius:11px 11px 0 0}
.ap-fd-x{border:0;background:transparent;color:#FFD24A;font-size:16px;cursor:pointer;padding:4px 8px;border-radius:6px}
.ap-fd-x:hover{background:rgba(255,199,44,.25)}
.ap-fd-body{padding:14px 16px;overflow:auto}
.ap-fd-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.ap-fd-dl{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0;font-size:14px}
.ap-fd-dl dt{color:#5a4e9a;font-weight:600}
.ap-fd-dl dd{margin:0;word-break:break-word}
.ap-find{display:flex;flex-direction:column;gap:10px}
.ap-find label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;color:#5a4e9a}
.ap-find input[type="text"]{padding:7px 10px;border:1px solid #bdb4ea;border-radius:8px;font-size:14px;color:#1B1450}
.ap-find .ap-find-case{flex-direction:row;align-items:center;gap:8px;font-weight:500}
.ap-find-count{margin:0;font-size:13px;color:#5a4e9a}
.ap-find-row{display:flex;align-items:center;gap:6px}
.ap-find-row .ap-menu-item{flex:1;flex-direction:column;align-items:flex-start;gap:1px;min-width:0}
.ap-find-where{font-size:12px;font-weight:700;color:#F26A21}
.ap-find-snip{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.ap-find-go{border:1px solid rgba(255,199,44,.6);border-radius:8px;padding:6px 12px;background:linear-gradient(160deg,#33268A,#1B1450);color:#FFD24A;font-size:13px;cursor:pointer}
.ap-find-go:hover:not(:disabled){background:linear-gradient(135deg,#FF7A2B,#FFC72C);color:#1B1450}
.ap-find-go:disabled{opacity:.45;cursor:default}
.ap-sp-h{margin:10px 2px 4px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5a4e9a}
.ap-sp-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.ap-sp-tab{padding:4px 10px;border:1px solid #cdc6f0;border-radius:999px;background:#fff;color:#1B1450;font-size:12px;cursor:pointer}
.ap-sp-tab:hover{background:rgba(255,199,44,.25)}
.ap-sp-tab[aria-selected="true"]{background:linear-gradient(135deg,#F26A21,#FFC72C);border-color:#FFE08A;font-weight:700}
.ap-sp-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:6px;border:1px solid #e2defa;border-radius:10px;background:#faf9ff}
.ap-sp-btn{display:grid;place-items:center;height:40px;border:1px solid transparent;border-radius:8px;background:transparent;cursor:pointer}
.ap-sp-btn:hover{background:linear-gradient(135deg,rgba(242,106,33,.25),rgba(255,199,44,.4));border-color:rgba(242,106,33,.5)}
.ap-sp-row{display:flex;flex-wrap:wrap;gap:4px}
.ap-sp-chip{padding:5px 10px;border:1px solid #cdc6f0;border-radius:8px;background:#fff;color:#1B1450;font-size:12px;cursor:pointer}
.ap-sp-chip:hover:not(:disabled){background:linear-gradient(135deg,#FF7A2B,#FFC72C);border-color:#FFE08A}
.ap-sp-chip:disabled{opacity:.45;cursor:default}
.ap-menu-item:hover{background:linear-gradient(90deg,rgba(242,106,33,.18),rgba(255,199,44,.32))}
@media (prefers-reduced-motion:reduce){.ap-btn{transition:none}.ap-btn:hover:not(:disabled){transform:none}}
.ap-select{height:32px;border:1px solid #cfe3d5;border-radius:8px;background:#fff;padding:0 8px;font-size:13px;color:#0F1F17}
.ap-swatch{width:30px;height:30px;border-radius:8px;border:1px solid rgba(0,0,0,.2);cursor:pointer;padding:0}
.ap-swatch[aria-pressed="true"],.ap-swatch[aria-checked="true"]{box-shadow:0 0 0 2px #fff,0 0 0 4px #F2B705}
.ap-main{display:flex;flex:1;min-height:0}
.ap-thumbs{width:208px;flex:none;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:12px;background:#dcebe0}
.ap-thumb{display:flex;gap:8px;align-items:flex-start;border:none;background:transparent;padding:0;cursor:pointer;text-align:left}
.ap-thumb-n{width:18px;flex:none;font-size:12px;color:#40594a;text-align:right;padding-top:2px}
.ap-thumb-box{flex:1;border-radius:6px;overflow:hidden;box-shadow:0 0 0 2px transparent;transition:box-shadow .12s}
.ap-thumb:hover .ap-thumb-box{box-shadow:0 0 0 2px #9fc4ad}
.ap-thumb[aria-current="true"] .ap-thumb-box{box-shadow:0 0 0 3px #F2B705}
.ap-stage{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:16px;gap:12px;overflow-y:auto}
.ap-canvas{width:100%;max-width:calc((100vh - 370px) * var(--ap-ratio,1.7778));min-width:280px;border-radius:10px;overflow:hidden;box-shadow:0 10px 30px rgba(4,41,15,.22)}
.ap-notes{width:100%;max-width:calc((100vh - 370px) * var(--ap-ratio,1.7778));min-width:280px}
.ap-notes label{display:block;font-size:12px;color:#40594a;margin-bottom:4px}
.ap-notes textarea{width:100%;height:76px;resize:vertical;border:1px solid #cfe3d5;border-radius:8px;padding:8px 10px;font:inherit;font-size:14px;background:#fff;color:#0F1F17}
.ap-status{display:flex;justify-content:space-between;gap:12px;padding:5px 14px;background:#107C41;color:#fff;font-size:12px;flex:none}
.ap-slide{container-type:inline-size;aspect-ratio:16/9;position:relative;overflow:hidden;width:100%;display:flex;flex-direction:column}
.ap-field{display:block;width:100%;background:transparent;border:none;padding:0;margin:0;color:inherit;font-family:inherit;resize:none;overflow:hidden;field-sizing:content;border-radius:.6cqw}
.ap-field:focus{outline:.25cqw dashed rgba(127,127,127,.7);outline-offset:.5cqw}
.ap-field::placeholder{color:currentColor;opacity:.4}
.ap-click{cursor:text;border-radius:.6cqw}
.ap-click:hover{outline:.25cqw dashed rgba(127,127,127,.5);outline-offset:.5cqw}
.ap-field.ap-fill{field-sizing:fixed;overflow:auto}
.ap-frame{outline:.15cqw dashed rgba(127,127,127,.4);outline-offset:.5cqw}
.ap-frame[data-active="true"],.ap-frame[data-active="true"]:focus{outline:.25cqw solid #1A73E8;outline-offset:.5cqw}
.ap-show{position:fixed;inset:0;z-index:1000;background:#000;display:grid;place-items:center;cursor:pointer}
.ap-fade{animation:apFade .25s ease}
.ap-print{display:none}
@page{size:13.333in 7.5in;margin:0}
@media print{
  html,body{height:auto!important;overflow:visible!important;background:#fff!important}
  body *{visibility:hidden}
  .ap-root{display:block!important;height:auto!important;background:none!important}
  .ap-root>*:not(.ap-print){display:none!important}
  .ap-print{display:block!important;position:static;width:13.333in}
  .ap-print,.ap-print *{visibility:visible;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .ap-page{width:13.333in;height:7.5in;overflow:hidden;break-after:page;page-break-after:always}
  .ap-page:last-child{break-after:auto;page-break-after:auto}
}
@keyframes apFade{from{opacity:.0}to{opacity:1}}
.ap-dock{position:relative;flex:none;display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden;background:#dcebe0;border-left:1px solid #cfe3d5;padding-bottom:16px}
.ap-dock-grip{position:absolute;left:-3px;top:0;bottom:0;width:7px;cursor:col-resize;z-index:2;touch-action:none}
.ap-dock-grip:hover,.ap-dock-grip:focus-visible{background:rgba(16,124,65,.35);outline:none}
.ap-dock-head{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;font-size:12px;color:#40594a}
.ap-dock-btn{display:grid;place-items:center;width:26px;height:26px;border:1px solid transparent;border-radius:6px;background:transparent;color:#40594a;cursor:pointer}
.ap-dock-btn:hover{background:#cfe3d5}
.ap-dock-tab{flex:none;width:22px;display:grid;place-items:start center;padding-top:12px;border:none;border-left:1px solid #cfe3d5;background:#dcebe0;color:#40594a;cursor:pointer}
.ap-dock-tab:hover{background:#cfe3d5}
.ap-dock-tab{background:linear-gradient(180deg,#2A1E78 0%,#150F42 100%);border-left:2px solid #F2A31B;color:#FFD24A}
.ap-dock-tab:hover{background:linear-gradient(135deg,#FF7A2B 0%,#FFC72C 100%);color:#1B1450}
.ap-dock-btn{color:#2A1E78}
.ap-dock-btn:hover{background:linear-gradient(135deg,#FF7A2B 0%,#FFC72C 100%);color:#1B1450}
.ap-dock{flex-direction:row;overflow:hidden;padding-bottom:0}
.ap-dock-main{flex:1;min-width:0;display:flex;flex-direction:column;overflow-y:auto;padding-bottom:16px}
.ap-rail{flex:none;width:40px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 0;background:#cfe3d5;border-left:1px solid #bcd7c4}
.ap-rail-btn{display:grid;place-items:center;width:32px;height:32px;border:1px solid transparent;border-radius:6px;background:transparent;color:#40594a;cursor:pointer}
.ap-rail-btn:hover{background:#dcebe0}
.ap-rail-btn[aria-selected="true"]{background:#fff;border-color:#107C41;color:#107C41}
.ap-rail-btn:focus-visible{outline:2px solid #107C41;outline-offset:1px}
.ap-rail{background:linear-gradient(180deg,#2A1E78 0%,#150F42 100%);border-left:2px solid #F2A31B}
.ap-rail-btn{color:#FFD24A;border-radius:8px;transition:background .12s ease,box-shadow .12s ease}
.ap-rail-btn:hover{background:rgba(255,199,44,.2);border-color:rgba(255,199,44,.55)}
.ap-rail-btn[aria-selected="true"]{background:linear-gradient(135deg,#FF7A2B 0%,#FFC72C 100%);border-color:#FFE08A;color:#1B1450;box-shadow:0 0 10px rgba(242,106,33,.55)}
.ap-rail-btn:focus-visible{outline:2px solid #FFC72C;outline-offset:1px}
.ap-nav-search,.ap-nav-input{width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #9fc4ad;border-radius:6px;font:inherit;font-size:13px;background:#fff;color:#16301f}
.ap-nav-h{margin:10px 0 4px;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#5a7364}
.ap-nav-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.ap-nav-row{display:flex;align-items:center;gap:2px}
.ap-nav-item{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:5px 6px;border:1px solid transparent;border-radius:6px;background:transparent;color:#16301f;font-size:13px;text-align:left;cursor:pointer}
.ap-nav-item:hover{background:#cfe3d5}
.ap-nav-item[aria-current="true"]{background:#fff;border-color:#F2B705}
.ap-nav-n{flex:none;width:18px;text-align:right;color:#5a7364;font-size:12px}
.ap-nav-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap-nav-edit{flex:none;display:grid;place-items:center;width:24px;height:24px;border:none;border-radius:6px;background:transparent;color:#40594a;cursor:pointer}
.ap-nav-edit:hover{background:#cfe3d5}
.ap-mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-bottom:10px}
.ap-mcard{position:relative;aspect-ratio:16/9;border:2px solid transparent;border-radius:6px;padding:6px 8px;cursor:pointer;text-align:left;overflow:hidden;box-shadow:0 0 0 1px #cfe3d5}
.ap-mcard[aria-pressed=true]{border-color:#1A73E8}
.ap-mcard-t{display:block;font-size:10px;font-weight:700;line-height:1.1;margin-bottom:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ap-mcard-b{display:block;height:3px;width:70%;border-radius:2px;opacity:.7;margin-bottom:3px}
.ap-mcard-b2{width:50%}
.ap-shcat{margin:0 0 6px}
.ap-shcat>summary{cursor:pointer;font-size:12px;font-weight:600;color:#40594a;padding:6px 2px}
.ap-shgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.ap-shbtn{display:grid;place-items:center;aspect-ratio:1;border:1px solid #bcd7c4;border-radius:6px;background:#fff;cursor:pointer;padding:4px}
.ap-shbtn:hover{background:#cfe3d5;border-color:#107C41}
.ap-shbtn:focus-visible{outline:2px solid #107C41;outline-offset:1px}
.ap-num{width:58px;box-sizing:border-box;padding:4px 6px;border:1px solid #9fc4ad;border-radius:6px;font:inherit;font-size:13px;background:#fff;color:#16301f;text-align:right}
.ap-prop-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin-bottom:8px}
.ap-prop-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.ap-mini{padding:5px 8px;border:1px solid #9fc4ad;border-radius:6px;background:#fff;color:#16301f;font-size:12px;cursor:pointer}
.ap-mini:hover:not(:disabled){background:#cfe3d5}
.ap-mini:disabled{opacity:.5;cursor:default}
.ap-prop-col{flex-direction:column;align-items:stretch;gap:4px;margin-bottom:8px}
.ap-prop-col>span{align-self:flex-start;text-align:left}
.ap-prop{min-width:0}
.ap-cf{display:inline-flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;max-width:100%;min-width:0;border:1px solid #9fc4ad;border-radius:999px;background:#fff;color:#16301f;font:inherit;font-size:11px;font-family:ui-monospace,Consolas,monospace;cursor:pointer}
.ap-cf:hover{border-color:#107C41}
.ap-cf-chip{flex:none;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.ap-cf-compact{padding:2px;gap:0}
.ap-cf-compact .ap-cf-chip{width:20px;height:20px}
.ap-seg-sep{width:1px;align-self:stretch;margin:3px 4px;background:#cfe3d5}
.ap-cp{position:fixed;z-index:1000;width:268px;box-sizing:border-box;padding:12px;border-radius:14px;background:linear-gradient(180deg,#fff,#f1f9f4);border:1px solid #cfe3d5;box-shadow:0 18px 48px rgba(4,41,15,.35),0 2px 6px rgba(4,41,15,.2);overflow:auto;color:#16301f;font-size:12px}
.ap-cp-top{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.ap-cp-prev{width:36px;height:36px;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2);flex:none}
.ap-cp-hex{flex:1;min-width:0;padding:7px 8px;border:1px solid #9fc4ad;border-radius:8px;font:600 13px ui-monospace,Consolas,monospace;letter-spacing:.04em;text-transform:uppercase;color:#16301f;background:#fff}
.ap-cp-h{margin:10px 0 6px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#4d6b58}
.ap-cp-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:3px}
.ap-cp-row{display:flex;flex-wrap:wrap;gap:5px}
.ap-sw{width:100%;aspect-ratio:1;min-width:0;padding:0;border:0;border-radius:5px;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);transition:transform .08s}
.ap-cp-row .ap-sw{width:26px;height:26px;aspect-ratio:auto;border-radius:8px}
.ap-sw:hover{transform:scale(1.25);position:relative;z-index:1}
.ap-sw.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #107C41}
.ap-sw:focus-visible{outline:2px solid #107C41;outline-offset:2px}
.ap-cp-actions{display:flex;gap:6px;margin-top:12px}
.ap-cp-native{position:absolute;width:0;height:0;opacity:0;pointer-events:none;border:0;padding:0}
.ap-sel{width:100%;min-width:0;max-width:100%;text-overflow:ellipsis;padding:5px 8px;border:1px solid #9fc4ad;border-radius:8px;background:#fff;color:#16301f;font:inherit;font-size:12px;cursor:pointer}
.ap-dsec{border-top:1px solid #cfe3d5}
.ap-dsec-h{display:flex;align-items:center;gap:6px;width:100%;padding:9px 10px;border:none;background:transparent;font:inherit;font-size:13px;font-weight:600;color:#40594a;cursor:pointer;text-align:left}
.ap-dsec-h:hover{background:#cfe3d5}
.ap-dsec-b{padding:4px 12px 12px}
.ap-hint{margin:0;font-size:12px;color:#5a7364}
.ap-prop{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}
.ap-seg{display:inline-flex;gap:2px}
.ap-segbtn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;padding:0;border:1px solid #9fc4ad;border-radius:6px;background:#fff;color:#16301f;cursor:pointer}
.ap-segbtn:hover{background:#cfe3d5}
.ap-segbtn[aria-pressed="true"]{background:#107C41;border-color:#107C41;color:#fff}
.ap-segmini{width:24px;height:24px;border-color:#cdc6f0;color:#33268A}
.ap-segmini:hover:not(:disabled){background:rgba(255,199,44,.3)}
.ap-segmini[aria-pressed="true"]{background:linear-gradient(135deg,#F26A21,#FFC72C);border-color:#FFE08A;color:#1B1450}
.ap-segmini:disabled{opacity:.4;cursor:default}
.ap-split{display:flex;align-items:stretch}
.ap-split .ap-split-main{border-top-right-radius:0;border-bottom-right-radius:0}
.ap-split .ap-split-arrow{min-width:0;width:22px;padding:0;border-top-left-radius:0;border-bottom-left-radius:0;border-left:1px solid rgba(255,255,255,.3)}
.ap-newmenu{position:fixed;z-index:80;min-width:240px;padding:6px 0;background:#fff;border:1px solid #D2D0CE;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.2)}
.ap-newmenu .ap-menu-item{border-radius:0;padding:6px 14px}
.ap-newmenu hr{margin:5px 0;border:0;border-top:1px solid #E1DFDD}
.ap-qa{display:flex;flex-direction:column;gap:3px;width:84px;margin-left:2px}
.ap-qa-row{display:grid;gap:3px}
.ap-qa-row.r3{grid-template-columns:repeat(3,1fr)}
.ap-qa-row.r2{grid-template-columns:repeat(2,1fr)}
.ap-qa .ap-segmini{width:auto;height:22px;border-radius:7px}
.ap-stage{container-type:size;align-items:stretch}
.ap-canvas,.ap-notes{flex:none;width:calc(max(280px,min(100cqw,(100cqh - 96px) * var(--ap-ratio,1.7778) * var(--ap-boost,1))) * var(--ap-zoom,1));max-width:none;min-width:0;margin-inline:auto}
.ap-zoom{order:3;display:flex;align-items:center;gap:6px;flex:none;font-size:12px;color:#fff}
.ap-zoom span{min-width:42px;text-align:center}
.ap-zoom-fit{height:22px;padding:0 10px;border:1px solid rgba(255,255,255,.5);border-radius:6px;background:transparent;color:#fff;font:inherit;font-size:12px;cursor:pointer}
.ap-zoom-fit:hover{background:rgba(255,255,255,.2)}
@media (max-width:800px){.ap-stage{container-type:inline-size}.ap-canvas,.ap-notes{width:calc(100cqw * var(--ap-zoom,1))}}
.ap-edge{flex:none;width:16px;display:grid;place-items:center;padding:0;border:none;border-left:1px solid #cfe3d5;border-right:1px solid #cfe3d5;background:#dcebe0;color:#40594a;cursor:pointer}
.ap-edge:hover{background:#cfe3d5}
.ap-status .ap-dock-btn{width:22px;height:22px;color:#fff}
.ap-status .ap-dock-btn:hover{background:rgba(255,255,255,.2)}
.ap-zoom input[type=range]{width:110px;accent-color:#F2B705}
.ap-zoom span{min-width:40px;text-align:center}
.ap-status>span:last-of-type{margin-left:auto;margin-right:16px}
.ap-notes textarea{height:48px}
@media (max-width:800px){.ap-edge{width:auto;height:22px;border:none;border-top:1px solid #cfe3d5;border-bottom:1px solid #cfe3d5}.ap-zoom input[type=range]{width:70px}}
@media (max-width:800px){
.ap-root{height:auto;min-height:100dvh}
.ap-title{gap:8px;padding:0 8px;overflow-x:auto;white-space:nowrap}
.ap-title>*{flex:none}
.ap-name{width:150px;min-width:100px}
.ap-ribbon{padding:4px 6px}
.ap-cap{display:none}
.ap-btn{min-width:46px;padding:4px}
.ap-group{padding:0 6px}
.ap-main{flex:none}
.ap-stage{flex:none;overflow:visible;padding:10px}
.ap-dock{max-height:none;overflow-y:visible}
.ap-status{position:sticky;bottom:0;z-index:5;flex-wrap:wrap;gap:2px 12px;padding:4px 10px}
.ap-status>span{white-space:nowrap}
.ap-status>span:last-of-type{margin:0}
.ap-zoom{margin-left:auto}
}
.ap-lgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.ap-layouts-body{background:#fff;border:1px solid #b8c9be;padding:6px}
.ap-lbtn{padding:1px;border:3px solid transparent;border-radius:0;background:#fff;cursor:pointer}
.ap-lbtn:hover{border-color:#9ec3e8}
.ap-lbtn[aria-pressed="true"]{border-color:#0A66C2}
@media (max-width:800px){.ap-dock{width:auto!important;max-height:240px;border-left:none;border-top:1px solid #cfe3d5}.ap-dock-grip{display:none}.ap-dock-tab{width:auto;height:28px;border-left:none;border-top:1px solid #cfe3d5;padding-top:0;place-items:center}}
@media (max-width:800px){
  .ap-main{flex-direction:column}
  .ap-thumbs{width:auto;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:8px 12px}
  .ap-thumb{width:140px;flex:none}
  .ap-canvas,.ap-notes{max-width:100%}
}
`;

function ShapeGlyph({ kind, fill, stroke, strokeWidth, preview = false }: { kind?: ShapeKind; fill?: string; stroke?: string; strokeWidth?: number; preview?: boolean }) {
  const def = getShape(kind);
  const unit = ((strokeWidth ?? 4) / SLIDE_WIDTH) * 100;
  const width = `${unit.toFixed(3)}cqw`;
  const rule = def.evenodd ? "evenodd" : "nonzero";
  if (def.line) {
    const x1 = def.heads === "start" || def.heads === "both" ? 8 : 0;
    const x2 = def.heads === "end" || def.heads === "both" ? 92 : 100;
    const dash = preview
      ? def.dash === "dash" ? "14 9" : def.dash === "dot" ? "3 9" : undefined
      : def.dash === "dash" ? `${(unit * 3).toFixed(3)}cqw ${(unit * 2).toFixed(3)}cqw` : def.dash === "dot" ? `${unit.toFixed(3)}cqw ${(unit * 1.6).toFixed(3)}cqw` : undefined;
    return (
      <>
        {preview ? (
          <line x1={x1} y1="50" x2={x2} y2="50" stroke={fill} strokeWidth={6} strokeDasharray={dash} />
        ) : (
          <line x1={x1} y1="50" x2={x2} y2="50" stroke={fill} vectorEffect="non-scaling-stroke" style={{ strokeWidth: width, strokeDasharray: dash }} />
        )}
        {def.heads ? <path d={def.path} fill={fill} /> : null}
      </>
    );
  }
  if (stroke && !preview) {
    return <path d={def.path} fillRule={rule} fill={fill} stroke={stroke} vectorEffect="non-scaling-stroke" style={{ strokeWidth: width }} />;
  }
  return <path d={def.path} fillRule={rule} fill={fill} />;
}

const MASTER_GROUPS = ["Default", "Designs", "Presentation designs"];

function MasterCard({ m, current, onPick }: { m: Theme; current: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      className="ap-mcard"
      aria-pressed={current}
      aria-label={`Apply master: ${m.name}`}
      title={m.name}
      onClick={onPick}
      style={masterBackgroundStyle(m, { w: 1280, h: 720 }, undefined, "title")}
    >
      <span className="ap-mcard-t" style={{ color: m.title }}>
        {m.name}
      </span>
      <span className="ap-mcard-b" style={{ background: m.text }} />
      <span className="ap-mcard-b ap-mcard-b2" style={{ background: m.sub ?? m.text }} />
    </button>
  );
}

const DEFAULT_SIZE: SlideSize = getSlideSize(null);

export function SlideView({
  size = DEFAULT_SIZE,
  slide,
  theme,
  editable = false,
  onTitle,
  onBody,
  onMore,
  selectedId = null,
  activeFrame = null,
  onFrame,
  onSelect,
  onElementChange,
  onFrames,
  onContext,
  footer,
  onElementText,
}: {
  size?: SlideSize;
  slide: Slide;
  theme: Theme;
  editable?: boolean;
  onTitle?: (value: string) => void;
  onBody?: (lines: string[]) => void;
  onMore?: (index: number, lines: string[]) => void;
  selectedId?: string | null;
  activeFrame?: "title" | "body" | null;
  onFrame?: (frame: "title" | "body" | null, rects?: Frames) => void;
  onSelect?: (id: string | null) => void;
  onElementChange?: (id: string, patch: { x?: number; y?: number; w?: number; h?: number }, key: string) => void;
  onFrames?: (patch: Frames, key: string) => void;
  onContext?: (target: SlideMenuTarget, x: number, y: number) => void;
  footer?: FooterText;
  onElementText?: (id: string, text: string) => void;
}) {
  const [editingBody, setEditingBody] = useState(false);
  const [editingText, setEditingText] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  const fdrag = useRef<FrameDrag | null>(null);
  const [measured, setMeasured] = useState<Frames>({});
  const pct = (v: number) => `${v * 100}%`;
  const measureFrames = (): Frames => {
    const root = rootRef.current;
    const out: Frames = {};
    if (!root) return out;
    const rr = root.getBoundingClientRect();
    if (rr.width === 0 || rr.height === 0) return out;
    for (const role of ["title", "body"] as const) {
      const el = root.querySelector<HTMLElement>(`[data-frame="${role}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      out[role] = { x: (r.left - rr.left) / rr.width, y: (r.top - rr.top) / rr.height, w: r.width / rr.width, h: r.height / rr.height };
    }
    return out;
  };
  const activate = (role: FrameRole) => {
    const rects = measureFrames();
    if (editable) setMeasured(rects);
    onFrame?.(role, rects);
  };
  const frameOf = (role: FrameRole): Frame | null => slide.frames?.[role] ?? measured[role] ?? null;
  const frameKey = `frame:${slide.id}`;
  const beginFrameDrag = (e: ReactPointerEvent<HTMLElement>, role: FrameRole, mode: FrameMode) => {
    if (!editable) return;
    e.stopPropagation();
    e.preventDefault();
    const root = rootRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect();
    if (rr.width === 0 || rr.height === 0) return;
    const fresh = measureFrames();
    const base = slide.frames?.[role] ?? fresh[role] ?? measured[role];
    if (!base) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fdrag.current = { role, mode, px: e.clientX, py: e.clientY, o: base, w: rr.width, h: rr.height };
    if (!slide.frames) onFrames?.({ ...fresh, [role]: base }, frameKey);
  };
  const moveFrameDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const d = fdrag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) / d.w;
    const dy = (e.clientY - d.py) / d.h;
    let { x, y, w, h } = d.o;
    if (d.mode === "move") {
      x = Math.min(1 - w, Math.max(0, x + dx));
      y = Math.min(1 - h, Math.max(0, y + dy));
    } else {
      if (d.mode.includes("e")) w += dx;
      if (d.mode.includes("w")) {
        x += dx;
        w -= dx;
      }
      if (d.mode.includes("s")) h += dy;
      if (d.mode.includes("n")) {
        y += dy;
        h -= dy;
      }
      if (w < MIN_FRAME) {
        if (d.mode.includes("w")) x -= MIN_FRAME - w;
        w = MIN_FRAME;
      }
      if (h < MIN_FRAME) {
        if (d.mode.includes("n")) y -= MIN_FRAME - h;
        h = MIN_FRAME;
      }
    }
    onFrames?.({ [d.role]: { x, y, w, h } }, frameKey);
  };
  const endFrameDrag = () => {
    fdrag.current = null;
  };
  const absStyle = (f: Frame | undefined): CSSProperties =>
    f
      ? { position: "absolute", left: pct(f.x), top: pct(f.y), width: pct(f.w), height: pct(f.h), margin: 0, maxWidth: "none", minHeight: 0, flex: "none", boxSizing: "border-box", overflow: "hidden" }
      : {};
  const overlayRole = editable ? activeFrame : null;
  const overlayRect = overlayRole ? frameOf(overlayRole) : null;
  const frameOverlay = overlayRole && overlayRect ? (
    <div
      key="frame-overlay"
      onPointerDown={(e) => e.stopPropagation()}
      style={{ position: "absolute", left: pct(overlayRect.x), top: pct(overlayRect.y), width: pct(overlayRect.w), height: pct(overlayRect.h), boxSizing: "border-box", border: "0.25cqw solid #1A73E8", pointerEvents: "none", zIndex: 5 }}
    >
      {FRAME_STRIPS.map((st, k) => (
        <span
          key={k}
          aria-hidden
          onPointerDown={(e) => beginFrameDrag(e, overlayRole, st.mode)}
          onPointerMove={moveFrameDrag}
          onPointerUp={endFrameDrag}
          onPointerCancel={endFrameDrag}
          style={{ position: "absolute", ...st.pos, pointerEvents: "auto", cursor: "move", touchAction: "none" }}
        />
      ))}
      {FRAME_HANDLES.map((h) => (
        <span
          key={h.mode}
          aria-hidden
          onPointerDown={(e) => beginFrameDrag(e, overlayRole, h.mode)}
          onPointerMove={moveFrameDrag}
          onPointerUp={endFrameDrag}
          onPointerCancel={endFrameDrag}
          style={{ position: "absolute", ...h.pos, transform: "translate(-50%, -50%)", width: "1.8cqw", height: "1.8cqw", background: "#fff", border: "0.2cqw solid #1A73E8", borderRadius: "0.3cqw", cursor: h.cursor, pointerEvents: "auto", touchAction: "none" }}
        />
      ))}
    </div>
  ) : null;
  const isTitle = slide.layout === "title";
  const isSection = slide.layout === "section";
  const lines = slide.body.filter((line) => line.trim() !== "");
  const rs = resolveTextStyle(slide, theme);
  const heroTitle = isTitle && !!theme.hero;
  const titleSize = ((isTitle ? (heroTitle ? 5 : 6.4) : isSection ? 6 : 3.8) * rs.titleScale).toFixed(2) + "cqw";
  const bodySize = (2.6 * rs.bodyScale).toFixed(2) + "cqw";
  const align: CSSProperties["textAlign"] = isTitle && !heroTitle ? "center" : "left";

  const frame: CSSProperties = {
    color: rs.textColor,
    padding: heroTitle ? "9cqw 6cqw" : isTitle || isSection ? "9cqw" : "5cqw 6cqw",
    justifyContent: isTitle ? "center" : isSection ? "flex-end" : "flex-start",
    alignItems: heroTitle ? "flex-start" : isTitle ? "center" : "stretch",
  };
  const titleStyle: CSSProperties = {
    fontSize: titleSize,
    ...(rs.titleFont ? { fontFamily: rs.titleFont } : {}),
    fontWeight: rs.titleBold === false ? 400 : 800,
    ...(rs.titleItalic ? { fontStyle: "italic" } : {}),
    ...(rs.titleUnderline ? { textDecoration: "underline" } : {}),
    lineHeight: 1.15,
    color: rs.titleColor,
    textAlign: rs.titleAlign ?? (heroTitle || isSection ? "left" : "center"),
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    minHeight: `calc(${titleSize} * 1.15)`,
    ...(heroTitle ? { maxWidth: "46%" } : {}),
  };
  const fillBody = !isTitle && !isSection;
  const bodyStyle: CSSProperties = {
    fontSize: bodySize,
    ...(rs.bodyFont ? { fontFamily: rs.bodyFont } : {}),
    lineHeight: 1.4,
    color: rs.textColor,
    ...(rs.bodyBold ? { fontWeight: 700 } : {}),
    ...(rs.bodyItalic ? { fontStyle: "italic" } : {}),
    ...(rs.bodyUnderline ? { textDecoration: "underline" } : {}),
    textAlign: rs.bodyAlign ?? (lines.length === 0 && !isSection && !heroTitle ? "center" : align),
    minHeight: `calc(${bodySize} * 1.4)`,
    ...(fillBody
      ? { flex: "1 1 0", minHeight: 0, display: "flex", flexDirection: "column", justifyContent: lines.length === 0 ? "center" : "flex-start" }
      : {}),
    ...(heroTitle ? { maxWidth: "46%" } : {}),
  };
  const bar: CSSProperties = {
    width: isTitle ? "12cqw" : "8cqw",
    height: "0.7cqw",
    borderRadius: "1cqw",
    background: theme.accent,
    margin: heroTitle ? "2.4cqw 0" : isTitle ? "2.4cqw auto" : "1.4cqw 0 2.6cqw",
    flex: "none",
    ...(!isTitle && !isSection ? { display: "none" } : {}),
  };
  const emptyHint = "Click to add Text";
  const singleFrames = ["title", "content", "section"].includes(slide.layout) ? slide.frames ?? null : null;
  const titleStyleF: CSSProperties = { ...titleStyle, ...extraCss(rs.ext.title, rs.titleUnderline === true), ...absStyle(singleFrames?.title) };
  const bodyStyleF: CSSProperties = {
    ...bodyStyle,
    ...extraCss(rs.ext.body, rs.bodyUnderline === true),
    ...(fillBody && rs.ext.body.valign ? { justifyContent: justifyFor(rs.ext.body.valign) } : {}),
    ...absStyle(singleFrames?.body),
  };

  const midBody = fillBody && !!rs.ext.body.valign;
  const bodyField =
    editable && editingBody ? (
      <textarea
        className={midBody ? "ap-field" : fillBody ? "ap-field ap-fill" : "ap-field"}
        autoFocus
        rows={midBody ? 1 : 3}
        value={slide.body.join("\n")}
        aria-label="Slide text, one bullet per line"
        data-frame={midBody ? undefined : "body"}
        onChange={(e) => onBody?.(e.target.value.split("\n"))}
        onBlur={() => setEditingBody(false)}
        onFocus={(e) => {
          const end = e.currentTarget.value.length;
          e.currentTarget.setSelectionRange(end, end);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        style={midBody ? { ...bodyStyle, ...extraCss(rs.ext.body, rs.bodyUnderline === true), flex: "none", minHeight: 0, display: "block", width: "100%" } : bodyStyleF}
      />
    ) : null;

  const bodyContent =
    lines.length === 0 ? (
      editable ? <span style={{ opacity: 0.4 }}>{emptyHint}</span> : null
    ) : isTitle ? (
      lines.map((line, i) => (
        <div key={i} style={{ whiteSpace: "pre-wrap" }}>
          {line}
        </div>
      ))
    ) : (
      <ul style={{ margin: 0, padding: 0, listStyle: "none", ...(rs.ext.body.indent !== null ? { paddingLeft: pxToCqw(rs.ext.body.indent) } : {}) }}>
        {lines.map((line, i) => (
          <li key={i} style={{ display: "flex", justifyContent: flexJustify(bodyStyle.textAlign), gap: "1.4cqw", marginBottom: rs.ext.body.gap !== null ? pxToCqw(rs.ext.body.gap) : "1cqw" }}>
            {rs.ext.body.list === "none" ? null : rs.ext.body.list === "number" ? (
              <span style={{ flex: "none", minWidth: "2cqw", textAlign: "right", color: theme.accent, fontWeight: 700 }}>{i + 1}.</span>
            ) : (
              <span
                style={{
                  flex: "none",
                  width: "1cqw",
                  height: "1cqw",
                  marginTop: "0.95cqw",
                  borderRadius: "0.25cqw",
                  background: theme.accent,
                }}
              />
            )}
            <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{line}</span>
          </li>
        ))}
      </ul>
    );

  const footerBar =
    footer && (footer.date || footer.text || footer.number) ? (
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "4%", right: "4%", bottom: "1.6cqw", display: "flex", gap: "2cqw", fontSize: "1.5cqw", lineHeight: 1.2, color: rs.textColor, opacity: 0.7, pointerEvents: "none", zIndex: 1 }}
      >
        <span style={{ flex: 1, textAlign: "left" }}>{footer.date}</span>
        <span style={{ flex: 2, textAlign: "center" }}>{footer.text}</span>
        <span style={{ flex: 1, textAlign: "right" }}>{footer.number}</span>
      </div>
    ) : null;
  const beginDrag = (e: ReactPointerEvent<HTMLElement>, el: SlideElement, mode: DragState["mode"]) => {
    if (!editable || e.button === 2) return;
    e.stopPropagation();
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    onSelect?.(el.id);
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: el.id,
      mode,
      px: e.clientX,
      py: e.clientY,
      ox: el.x,
      oy: el.y,
      ow: el.w,
      oh: el.h,
      scale: SLIDE_WIDTH / rect.width,
    };
  };
  const moveDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) * d.scale;
    const dy = (e.clientY - d.py) * d.scale;
    const key = `drag:${d.id}`;
    if (d.mode === "move") {
      onElementChange?.(d.id, { x: d.ox + dx, y: d.oy + dy }, key);
      return;
    }
    const ratio = d.oh / d.ow;
    const grow = d.mode === "se" || d.mode === "ne" ? dx : -dx;
    const w = Math.max(40, Math.min(d.ow + grow, SLIDE_WIDTH, size.h / ratio));
    const h = w * ratio;
    const x = d.mode === "nw" || d.mode === "sw" ? d.ox + (d.ow - w) : d.ox;
    const y = d.mode === "nw" || d.mode === "ne" ? d.oy + (d.oh - h) : d.oy;
    onElementChange?.(d.id, { x, y, w, h }, key);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const shapeText = (el: SlideElement) => {
    if (el.type !== "shape" || el.kind === "line") return null;
    const editing = editable && editingText === el.id;
    if (!editing && !el.text) return null;
    const font: CSSProperties = {
      fontSize: (2.4 * ((el.textSize ?? 100) / 100)).toFixed(2) + "cqw",
      lineHeight: 1.25,
      color: shapeTextColor(el),
      fontWeight: el.textBold ? 700 : 400,
      fontStyle: el.textItalic ? "italic" : "normal",
      textAlign: el.textAlign ?? "center",
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
      ...(rs.bodyFont ? { fontFamily: rs.bodyFont } : {}),
    };
    const counter = [el.flipH ? "scaleX(-1)" : "", el.flipV ? "scaleY(-1)" : ""].filter(Boolean).join(" ");
    const grow = (t: HTMLTextAreaElement) => {
      t.style.height = "auto";
      t.style.height = t.scrollHeight + "px";
    };
    return (
      <div
        style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "5%", boxSizing: "border-box", overflow: "hidden", pointerEvents: editing ? "auto" : "none", transform: counter || undefined }}
      >
        {editing ? (
          <textarea
            autoFocus
            rows={1}
            aria-label="Shape text"
            value={el.text ?? ""}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") e.currentTarget.blur();
            }}
            onFocus={(e) => {
              grow(e.currentTarget);
              const end = e.currentTarget.value.length;
              e.currentTarget.setSelectionRange(end, end);
            }}
            onChange={(e) => {
              onElementText?.(el.id, e.target.value);
              grow(e.currentTarget);
            }}
            onBlur={() => setEditingText(null)}
            style={{ ...font, width: "100%", background: "transparent", border: 0, outline: 0, resize: "none", padding: 0, overflow: "hidden" }}
          />
        ) : (
          <div style={{ ...font, width: "100%" }}>{el.text}</div>
        )}
      </div>
    );
  };
  const elementNodes = (slide.elements ?? []).map((el) => {
    const picked = editable && el.id === selectedId;
    return (
      <div
        key={el.id}
        data-anim={el.id}
        onContextMenu={
          editable
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelect?.(el.id);
                onContext?.({ kind: "element", id: el.id }, e.clientX, e.clientY);
              }
            : undefined
        }
        onPointerDown={editable ? (e) => beginDrag(e, el, "move") : undefined}
        onPointerMove={editable ? moveDrag : undefined}
        onPointerUp={editable ? endDrag : undefined}
        onPointerCancel={editable ? endDrag : undefined}
        onDoubleClick={editable && el.type === "shape" && el.kind !== "line" ? () => setEditingText(el.id) : undefined}
        style={{
          position: "absolute",
          left: `${(el.x / SLIDE_WIDTH) * 100}%`,
          top: `${(el.y / size.h) * 100}%`,
          width: `${(el.w / SLIDE_WIDTH) * 100}%`,
          height: `${(el.h / size.h) * 100}%`,
          cursor: editable ? "move" : "default",
          touchAction: "none",
          boxShadow: picked ? "0 0 0 0.25cqw #1A73E8" : "none",
          transform: elementTransform(el),
        }}
      >
        {el.type === "shape" ? (
          <>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: "100%", height: "100%", display: "block", pointerEvents: "none", overflow: "visible", ...elementFx(el) }}>
            <ShapeGlyph kind={el.kind} fill={el.fill} stroke={el.stroke} strokeWidth={el.strokeWidth} />
          </svg>
          {shapeText(el)}
          </>
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={el.src}
              alt={el.alt}
              draggable={false}
              style={{ width: "100%", height: "100%", display: "block", objectFit: "fill", pointerEvents: "none", userSelect: "none", ...elementFx(el) }}
            />
          </>
        )}
        {picked
          ? HANDLES.map((h) => (
              <span
                key={h.mode}
                onPointerDown={(e) => beginDrag(e, el, h.mode)}
                style={{
                  position: "absolute",
                  ...h.pos,
                  width: "1.8cqw",
                  height: "1.8cqw",
                  background: "#fff",
                  border: "0.2cqw solid #1A73E8",
                  borderRadius: "0.3cqw",
                  cursor: h.cursor,
                  touchAction: "none",
                }}
              />
            ))
          : null}
      </div>
    );
  });

  const regionMode = !["title", "content", "section"].includes(slide.layout);
  const layoutDef = getLayoutDef(slide.layout);
  const isTextRole = (role: string) => role === "title" || role === "vtitle";
  const bodyTotal = layoutDef.regions.filter((r) => !isTextRole(r.role)).length;
  const firstTitle = layoutDef.regions.findIndex((x) => isTextRole(x.role));
  const firstBody = layoutDef.regions.findIndex((x) => !isTextRole(x.role));
  const regionNodes = regionMode
    ? layoutDef.regions.map((r, i) => {
        const g = (isTextRole(r.role) ? (i === firstTitle ? slide.frames?.title : undefined) : i === firstBody ? slide.frames?.body : undefined) ?? r;
        const box: CSSProperties = {
          position: "absolute",
          left: `${g.x * 100}%`,
          top: `${g.y * 100}%`,
          width: `${g.w * 100}%`,
          height: `${g.h * 100}%`,
          boxSizing: "border-box",
          overflow: "hidden",
          padding: "0.6cqw",
          outline: editable ? (activeFrame === (isTextRole(r.role) ? "title" : "body") ? "0.25cqw solid #1A73E8" : "0.15cqw dashed rgba(127,127,127,0.4)") : "none",
          outlineOffset: "-0.15cqw",
          color: rs.textColor,
        };
        const roleExt = isTextRole(r.role) ? rs.ext.title : rs.ext.body;
        if (roleExt.valign) {
          box.display = "flex";
          box.flexDirection = "column";
          box.justifyContent = justifyFor(roleExt.valign);
        }
        if (roleExt.fill) box.backgroundColor = roleExt.fill;
        if (isTextRole(r.role)) {
          const vertical = r.role === "vtitle";
          const ts: CSSProperties = {
            fontSize: ((vertical ? 3.4 : 3.8) * rs.titleScale).toFixed(2) + "cqw",
            ...(rs.titleFont ? { fontFamily: rs.titleFont } : {}),
            fontWeight: rs.titleBold === false ? 400 : 800,
            ...(rs.titleItalic ? { fontStyle: "italic" as const } : {}),
            ...(rs.titleUnderline ? { textDecoration: "underline" as const } : {}),
            lineHeight: 1.15,
            color: rs.titleColor,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            writingMode: vertical ? "vertical-rl" : undefined,
            height: vertical ? "100%" : undefined,
            textAlign: rs.titleAlign ?? "left",
            ...extraCss(rs.ext.title, rs.titleUnderline === true),
          };
          return (
            <div key={i} style={box} data-anim="title" data-frame={i === firstTitle ? "title" : undefined}>
              {editable ? (
                <textarea
                  className="ap-field"
                  rows={1}
                  value={slide.title}
                  placeholder="Click to add Title"
                  aria-label="Slide title"
                  onFocus={() => activate("title")}
                  onChange={(e) => onTitle?.(e.target.value)}
                  style={ts}
                />
              ) : (
                <div style={ts}>{slide.title}</div>
              )}
            </div>
          );
        }
        const slot = layoutDef.regions.slice(0, i).filter((x) => !isTextRole(x.role)).length;
        const lines = slot === 0 ? slide.body : (slide.more ?? [])[slot - 1] ?? [];
        const centered = slide.layout === "centered";
        const bs: CSSProperties = {
          fontSize: ((centered ? 3.2 : bodyTotal >= 4 ? 1.9 : bodyTotal >= 2 ? 2.2 : 2.6) * rs.bodyScale).toFixed(2) + "cqw",
          ...(rs.bodyFont ? { fontFamily: rs.bodyFont } : {}),
          lineHeight: 1.4,
          color: rs.textColor,
          ...(rs.bodyBold ? { fontWeight: 700 } : {}),
          ...(rs.bodyItalic ? { fontStyle: "italic" as const } : {}),
          ...(rs.bodyUnderline ? { textDecoration: "underline" as const } : {}),
          textAlign: rs.bodyAlign ?? (centered ? "center" : "left"),
          height: rs.ext.body.valign ? undefined : "100%",
          ...extraCss(rs.ext.body, rs.bodyUnderline === true),
        };
        return (
          <div key={i} style={box} data-anim={slot === 0 ? "body" : undefined} data-frame={i === firstBody ? "body" : undefined}>
            <RegionBody
              lines={lines}
              editable={editable}
              onChange={(next) => (slot === 0 ? onBody?.(next) : onMore?.(slot - 1, next))}
              style={bs}
              hint="Click to add Text"
              onActivate={() => activate("body")}
              bullets={!centered}
              list={rs.ext.body.list}
              gap={rs.ext.body.gap}
              indent={rs.ext.body.indent}
              theme={theme}
              label={`Slide text ${slot + 1}, one bullet per line`}
            />
          </div>
        );
      })
    : null;

  return (
    <div
      ref={rootRef}
      className="ap-slide"
      style={{ ...slideBackgroundStyle(theme, size, slide), aspectRatio: size.w + " / " + size.h }}
      onPointerDown={editable ? () => { onSelect?.(null); onFrame?.(null); } : undefined}
      onContextMenu={
        editable
          ? (e) => {
              e.preventDefault();
              const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-frame]");
              const role = hit?.dataset.frame;
              if (role === "title" || role === "body") {
                const frames = measureFrames();
                activate(role);
                onContext?.({ kind: "frame", role, frames }, e.clientX, e.clientY);
              } else {
                onSelect?.(null);
                onFrame?.(null);
                onContext?.({ kind: "slide" }, e.clientX, e.clientY);
              }
            }
          : undefined
      }
    >
      {regionMode ? (
        <>
          {regionNodes}
          {elementNodes}
        </>
      ) : (
      <div style={{ ...frame, position: "absolute", inset: 0, display: "flex", flexDirection: "column", boxSizing: "border-box", ...(!isTitle && !isSection ? { gap: "2.2cqw" } : {}) }}>
      {editable ? (
        <textarea
          className="ap-field ap-frame"
          data-active={activeFrame === "title" ? "true" : "false"}
          data-frame="title"
          rows={1}
          value={slide.title}
          placeholder="Click to add Title"
          aria-label="Slide title"
          onFocus={() => activate("title")}
          onChange={(e) => onTitle?.(e.target.value)}
          style={titleStyleF}
        />
      ) : (
        <div style={titleStyleF} data-anim="title" data-frame="title">{slide.title}</div>
      )}
      <div style={singleFrames ? { ...bar, display: "none" } : bar} />
      {bodyField ? (
        midBody ? (
          <div style={bodyStyleF} data-frame="body">
            {bodyField}
          </div>
        ) : (
          bodyField
        )
      ) : (
        <div
          data-anim="body"
          data-frame="body"
          className={editable ? "ap-click ap-frame" : undefined}
          data-active={editable && activeFrame === "body" ? "true" : "false"}
          role={editable ? "button" : undefined}
          tabIndex={editable ? 0 : undefined}
          onClick={editable ? () => { setEditingBody(true); activate("body"); } : undefined}
          onFocus={editable ? () => { setEditingBody(true); activate("body"); } : undefined}
          style={bodyStyleF}
        >
          {bodyContent}
        </div>
      )}
      {elementNodes}
      </div>
      )}
      {frameOverlay}
      {footerBar}
    </div>
  );
}

function flexJustify(a: CSSProperties["textAlign"]): CSSProperties["justifyContent"] {
  return a === "center" ? "center" : a === "right" || a === "end" ? "flex-end" : "flex-start";
}

const ALIGN_OPTIONS = [
  { id: "left", label: "align left", Icon: AlignLeft },
  { id: "center", label: "align centre", Icon: AlignCenter },
  { id: "right", label: "align right", Icon: AlignRight },
  { id: "justify", label: "justify", Icon: AlignJustify },
] as const;

function RegionBody({
  lines,
  editable,
  onChange,
  style,
  hint,
  bullets,
  theme,
  label,
  onActivate,
  list,
  gap,
  indent,
}: {
  lines: string[];
  editable: boolean;
  onChange?: (lines: string[]) => void;
  style: CSSProperties;
  hint: string;
  bullets: boolean;
  theme: Theme;
  label: string;
  onActivate?: () => void;
  list?: "none" | "number" | null;
  gap?: number | null;
  indent?: number | null;
}) {
  const [editing, setEditing] = useState(false);
  const shown = lines.filter((line) => line.trim() !== "");
  if (editable && editing) {
    return (
      <textarea
        className="ap-field"
        autoFocus
        rows={3}
        value={lines.join("\n")}
        aria-label={label}
        onChange={(e) => onChange?.(e.target.value.split("\n"))}
        onBlur={() => setEditing(false)}
        onFocus={(e) => {
          const end = e.currentTarget.value.length;
          e.currentTarget.setSelectionRange(end, end);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        style={style}
      />
    );
  }
  return (
    <div
      className={editable ? "ap-click" : undefined}
      role={editable ? "button" : undefined}
      tabIndex={editable ? 0 : undefined}
      onClick={editable ? () => { setEditing(true); onActivate?.(); } : undefined}
      onFocus={editable ? () => { setEditing(true); onActivate?.(); } : undefined}
      style={style}
    >
      {shown.length === 0 ? (
        editable ? <span style={{ opacity: 0.4 }}>{hint}</span> : null
      ) : bullets ? (
        <ul style={{ margin: 0, padding: 0, listStyle: "none", ...(indent != null ? { paddingLeft: pxToCqw(indent) } : {}) }}>
          {shown.map((line, i) => (
            <li key={i} style={{ display: "flex", justifyContent: flexJustify(style.textAlign), gap: "1.2cqw", marginBottom: gap != null ? pxToCqw(gap) : "0.8cqw" }}>
              {list === "none" ? null : list === "number" ? (
                <span style={{ flex: "none", minWidth: "1.8cqw", textAlign: "right", color: theme.accent, fontWeight: 700 }}>{i + 1}.</span>
              ) : (
                <span style={{ flex: "none", width: "0.9cqw", height: "0.9cqw", marginTop: "0.7cqw", borderRadius: "0.25cqw", background: theme.accent }} />
              )}
              <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{line}</span>
            </li>
          ))}
        </ul>
      ) : (
        shown.map((line, i) => (
          <div key={i} style={{ whiteSpace: "pre-wrap" }}>
            {line}
          </div>
        ))
      )}
    </div>
  );
}

function LayoutPanel({ current, onPick }: { current: string; onPick: (layout: SlideLayout) => void }) {
  return (
    <div className="ap-layouts-body">
      <div className="ap-lgrid">
        {GALLERY_LAYOUTS.map((def) => (
          <button
            key={def.id}
            type="button"
            className="ap-lbtn"
            aria-pressed={def.id === current}
            title={def.name}
            aria-label={def.name}
            onClick={() => onPick(def.id as SlideLayout)}
          >
            <span className="ap-lthumb" style={{ display: "block", position: "relative", aspectRatio: "var(--ap-ratio,1.7778)", background: "#fff", border: "1px solid #444", boxSizing: "border-box", overflow: "hidden" }}>
              {def.regions.map((r, i) => (
                <span
                  key={i}
                  style={{
                    position: "absolute",
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                    background: "#fff",
                    border: "1px solid #444",
                    boxSizing: "border-box",
                  }}
                >
                  {r.role === "title" || r.role === "vtitle" ? (
                    <span
                      style={
                        r.role === "vtitle"
                          ? { position: "absolute", top: "10%", bottom: "10%", left: "50%", width: "16%", minWidth: 2, transform: "translateX(-50%)", background: "#1E88E5" }
                          : { position: "absolute", left: "10%", right: "10%", top: "50%", height: "16%", minHeight: 2, transform: "translateY(-50%)", background: "#1E88E5" }
                      }
                    />
                  ) : null}
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

const RECENT_KEY = "alimxl-present-recent-colors";

function loadRecent(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(parsed) ? pushRecent(parsed.filter((x): x is string => typeof x === "string"), "") : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

function ColorField({ value, onChange, label, themeColors, compact = false }: { value: string; onChange: (hex: string) => void; label: string; themeColors: string[]; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const nativeRef = useRef<HTMLInputElement>(null);
  const current = normalizeHex(value) ?? "#000000";

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popRef.current?.contains(target) || btnRef.current?.contains(target)) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const openPop = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      const width = 268;
      const height = 440;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, r.right - width));
      const below = r.bottom + 6;
      const top = below + height > window.innerHeight ? Math.max(8, r.top - height - 6) : below;
      setPos({ left, top });
    }
    setRecent(loadRecent());
    setHexDraft(null);
    setOpen(true);
  };

  const remember = (hex: string) => {
    const next = pushRecent(loadRecent(), hex);
    saveRecent(next);
    setRecent(next);
  };

  const pick = (hex: string) => {
    const h = normalizeHex(hex);
    if (!h) return;
    setHexDraft(null);
    onChange(h);
    remember(h);
  };

  const commitHex = () => {
    if (hexDraft === null) return;
    const h = normalizeHex(hexDraft);
    if (h) pick(h);
    else setHexDraft(null);
  };

  const eyedropper = async () => {
    const ctor = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
    if (!ctor) return;
    try {
      const result = await new ctor().open();
      pick(result.sRGBHex);
    } catch {
      /* cancelled */
    }
  };

  const swatch = (hex: string, key: string) => (
    <button key={key} type="button" className={"ap-sw" + (hex === current ? " on" : "")} style={{ background: hex }} aria-label={hex} title={hex} onClick={() => pick(hex)} />
  );

  const canPick = open && typeof window !== "undefined" && "EyeDropper" in window;

  return (
    <>
      <button ref={btnRef} type="button" className={compact ? "ap-cf ap-cf-compact" : "ap-cf"} aria-label={label} title={compact ? label + " " + current : undefined} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? setOpen(false) : openPop())}>
        <span className="ap-cf-chip" style={{ background: current }} />
        {compact ? null : <span>{current}</span>}
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={popRef}
              className="ap-cp"
              role="dialog"
              aria-label={label}
              style={{ left: pos.left, top: pos.top, maxHeight: "calc(100vh - 16px)" }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Escape") {
                  setOpen(false);
                  btnRef.current?.focus();
                }
              }}
            >
              <div className="ap-cp-top">
                <span className="ap-cp-prev" style={{ background: current }} />
                <input
                  className="ap-cp-hex"
                  aria-label="Hex colour"
                  spellCheck={false}
                  value={hexDraft ?? current}
                  onChange={(e) => setHexDraft(e.target.value)}
                  onBlur={commitHex}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitHex();
                  }}
                />
                {canPick ? (
                  <button type="button" className="ap-mini" onClick={eyedropper} title="Pick a colour from the screen">
                    Pick
                  </button>
                ) : null}
              </div>
              <div className="ap-cp-h">Theme</div>
              <div className="ap-cp-row">{themeColors.map((c) => swatch(c, "t" + c))}</div>
              <div className="ap-cp-h">Palette</div>
              <div className="ap-cp-grid" role="group" aria-label="Palette">
                {PALETTE.flat().map((c, i) => swatch(c, "p" + i))}
              </div>
              {recent.length ? (
                <>
                  <div className="ap-cp-h">Recent</div>
                  <div className="ap-cp-row">{recent.map((c) => swatch(c, "r" + c))}</div>
                </>
              ) : null}
              <div className="ap-cp-actions">
                <button type="button" className="ap-mini" onClick={() => nativeRef.current?.click()}>
                  Custom colour…
                </button>
              </div>
              <input
                ref={nativeRef}
                type="color"
                className="ap-cp-native"
                tabIndex={-1}
                aria-hidden="true"
                value={current.toLowerCase()}
                onChange={(e) => onChange(e.target.value.toUpperCase())}
                onBlur={(e) => remember(e.target.value)}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function NumberField({ label, value, min, max, onCommit }: { label: string; value: number; min: number; max: number; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft);
    setDraft(null);
    if (draft.trim() !== "" && Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, n)));
  };
  return (
    <label className="ap-prop">
      <span>{label}</span>
      <input
        className="ap-num"
        type="number"
        aria-label={label}
        value={draft ?? String(Math.round(value))}
        min={min}
        max={max}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") commit();
          else if (e.key === "Escape") setDraft(null);
        }}
      />
    </label>
  );
}

function NavRename({ initial, label, onCommit, onCancel }: { initial: string; label: string; onCommit: (value: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial);
  const done = useRef(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (commit: boolean) => {
    if (done.current) return;
    done.current = true;
    if (commit && value.trim() !== initial.trim()) onCommit(value);
    else onCancel();
  };
  return (
    <input
      ref={ref}
      className="ap-nav-input"
      aria-label={label}
      value={value}
      maxLength={120}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          finish(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finish(false);
        }
      }}
    />
  );
}

const SEC_DEFAULT: Record<string, boolean> = { char: true, para: true, pos: true, earea: true, epos: true };

function nextSerial(ids: string[], marker: string): number {
  return (
    ids.reduce((max, id) => {
      const n = parseInt(id.slice(id.lastIndexOf(marker) + marker.length), 36);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0) + 1
  );
}

const PANEL_ICONS: Record<string, ReactNode> = {
  properties: <SlidersHorizontal size={18} />,
  styles: <Paintbrush size={18} />,
  gallery: <Images size={18} />,
  shapes: <ShapesIcon size={18} />,
  navigator: <Compass size={18} />,
  transition: <Layers size={18} />,
  animation: <Sparkles size={18} />,
  master: <Palette size={18} />,
};

function DockSection({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="ap-dsec">
      <button type="button" className="ap-dsec-h" aria-expanded={open} onClick={onToggle}>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <span>{title}</span>
      </button>
      {open ? <div className="ap-dsec-b">{children}</div> : null}
    </section>
  );
}

const SHAPE_TAB_LABELS: Record<string, string> = {
  lines: "Lines",
  basic: "Basic",
  symbols: "Symbols",
  arrows: "Arrows",
  flow: "Flowchart",
  callouts: "Callouts",
  stars: "Stars",
};
const ALIGN_CHOICES: { how: AlignAction; label: string }[] = [
  { how: "left", label: "Left" },
  { how: "center", label: "Center" },
  { how: "right", label: "Right" },
  { how: "top", label: "Top" },
  { how: "middle", label: "Middle" },
  { how: "bottom", label: "Bottom" },
];
const ARRANGE_CHOICES: { how: ArrangeAction; label: string }[] = [
  { how: "front", label: "Bring to front" },
  { how: "forward", label: "Forward" },
  { how: "backward", label: "Backward" },
  { how: "back", label: "Send to back" },
];

function FileDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div
      className="ap-fd-back"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ap-fd" role="dialog" aria-modal="true" aria-label={title}>
        <div className="ap-fd-head">
          <strong>{title}</strong>
          <button type="button" className="ap-fd-x" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="ap-fd-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}

function deckStats(deck: Deck) {
  const words = (text: string) => (text.trim() ? text.trim().split(" ").filter(Boolean).length : 0);
  let objects = 0;
  let wordCount = 0;
  for (const s of deck.slides) {
    objects += s.elements.length;
    wordCount += words(s.title) + words(s.notes) + s.body.reduce((n, line) => n + words(line), 0);
  }
  return { slides: deck.slides.length, objects, words: wordCount };
}

interface FindHit {
  slide: number;
  field: "title" | "body" | "more" | "notes" | "object";
  label: string;
  id?: string;
  snippet: string;
  count: number;
}

function indexOfFind(text: string, find: string, matchCase: boolean, from = 0) {
  if (!find) return -1;
  const lower = !matchCase && text.toLowerCase().length === text.length && find.toLowerCase().length === find.length;
  return lower ? text.toLowerCase().indexOf(find.toLowerCase(), from) : text.indexOf(find, from);
}

function replaceInText(text: string, find: string, repl: string, matchCase: boolean) {
  let out = "";
  let i = 0;
  let count = 0;
  for (;;) {
    const at = indexOfFind(text, find, matchCase, i);
    if (at < 0) break;
    out += text.slice(i, at) + repl;
    i = at + find.length;
    count += 1;
  }
  return { text: out + text.slice(i), count };
}

function findHits(deck: Deck, find: string, matchCase: boolean): FindHit[] {
  const hits: FindHit[] = [];
  if (!find) return hits;
  const add = (slide: number, field: FindHit["field"], label: string, text: string, id?: string) => {
    const count = replaceInText(text, find, "", matchCase).count;
    if (!count) return;
    const at = Math.max(0, indexOfFind(text, find, matchCase));
    const flat = text.slice(Math.max(0, at - 24), at + find.length + 40).split("\n").join(" ");
    hits.push({ slide, field, label, id, snippet: flat, count });
  };
  deck.slides.forEach((sl, i) => {
    add(i, "title", "Title", sl.title);
    add(i, "body", "Text", sl.body.join("\n"));
    if (sl.more) add(i, "more", "Extra text", sl.more.map((col) => col.join("\n")).join("\n"));
    add(i, "notes", "Notes", sl.notes);
    sl.elements.forEach((el) => {
      if (el.text) add(i, "object", el.name || "Object", el.text, el.id);
    });
  });
  return hits;
}

function replaceInDeck(deck: Deck, find: string, repl: string, matchCase: boolean, only?: FindHit): Deck {
  let next = deck;
  const r = (text: string) => replaceInText(text, find, repl, matchCase).text;
  deck.slides.forEach((sl, i) => {
    if (only && only.slide !== i) return;
    const want = (field: FindHit["field"]) => !only || only.field === field;
    const patch: { title?: string; body?: string[]; more?: string[][]; notes?: string } = {};
    if (want("title") && r(sl.title) !== sl.title) patch.title = r(sl.title);
    if (want("body")) {
      const nb = sl.body.map(r);
      if (nb.join("\n") !== sl.body.join("\n")) patch.body = nb;
    }
    if (want("more") && sl.more) {
      const nm = sl.more.map((col) => col.map(r));
      if (JSON.stringify(nm) !== JSON.stringify(sl.more)) patch.more = nm;
    }
    if (want("notes") && r(sl.notes) !== sl.notes) patch.notes = r(sl.notes);
    if (Object.keys(patch).length > 0) next = updateSlide(next, i, patch);
    if (want("object")) {
      for (const el of sl.elements) {
        if (!el.text || (only && only.id !== el.id)) continue;
        const nt = r(el.text);
        if (nt !== el.text) next = updateElement(next, i, el.id, { text: nt });
      }
    }
  });
  return next;
}

function FindDialog({
  deck,
  replaceMode,
  find,
  repl,
  matchCase,
  onFind,
  onRepl,
  onCase,
  onGo,
  onReplaceHit,
  onReplaceAll,
  onClose,
}: {
  deck: Deck;
  replaceMode: boolean;
  find: string;
  repl: string;
  matchCase: boolean;
  onFind: (v: string) => void;
  onRepl: (v: string) => void;
  onCase: (v: boolean) => void;
  onGo: (hit: FindHit) => void;
  onReplaceHit: (hit: FindHit) => void;
  onReplaceAll: () => void;
  onClose: () => void;
}) {
  const hits = findHits(deck, find, matchCase);
  const total = hits.reduce((n, h) => n + h.count, 0);
  return (
    <FileDialog title={replaceMode ? "Find and Replace" : "Find"} onClose={onClose}>
      <div className="ap-find">
        <label>
          Find
          <input type="text" value={find} onChange={(e) => onFind(e.target.value)} />
        </label>
        {replaceMode ? (
          <label>
            Replace with
            <input type="text" value={repl} onChange={(e) => onRepl(e.target.value)} />
          </label>
        ) : null}
        <label className="ap-find-case">
          <input type="checkbox" checked={matchCase} onChange={(e) => onCase(e.target.checked)} />
          Match case
        </label>
        {replaceMode ? (
          <button type="button" className="ap-find-go" disabled={total === 0} onClick={onReplaceAll}>
            Replace all
          </button>
        ) : null}
        <p className="ap-find-count">
          {find ? (total === 0 ? "No matches" : total + " matches in " + hits.length + " places") : "Type to search all slides, notes and shape text."}
        </p>
        <ul className="ap-fd-list">
          {hits.slice(0, 60).map((h) => (
            <li key={h.slide + h.field + (h.id ?? "")} className="ap-find-row">
              <button type="button" className="ap-menu-item" onClick={() => onGo(h)}>
                <span className="ap-find-where">
                  Slide {h.slide + 1} · {h.label}
                </span>
                <span className="ap-find-snip">{h.snippet}</span>
              </button>
              {replaceMode ? (
                <button type="button" className="ap-find-go" onClick={() => onReplaceHit(h)}>
                  Replace
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {hits.length > 60 ? <p className="ap-find-count">Showing the first 60 places.</p> : null}
      </div>
    </FileDialog>
  );
}

function MenuItem({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" className="ap-menu-item" onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function RibbonButton({
  icon,
  label,
  onClick,
  disabled,
  primary,
  title,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={primary ? "ap-btn primary" : "ap-btn"}
      onClick={onClick}
      disabled={disabled}
      title={title ?? label}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function SlideShow({ deck, start, onClose }: { deck: Deck; start: number; onClose: () => void }) {
  const [pos, setPos] = useState({ i: start, step: 0 });
  const i = pos.i;
  const step = pos.step;
  const setI = useCallback((n: number) => setPos({ i: n, step: 0 }), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const theme = getTheme(deck.themeId);
  const last = deck.slides.length - 1;
  const stageRef = useRef<HTMLDivElement>(null);
  const transition = deck.slides[i]?.transition;
  useEffect(() => {
    if (!transition) return;
    const stops: Array<() => void> = [];
    if (transition.sound) stops.push(startSound(transition.sound, transition.loop === true));
    const el = stageRef.current;
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (el && transition.type !== "none" && !reduced) stops.push(runTransition(el, transition));
    return () => {
      for (const stop of stops) stop();
    };
  }, [i, transition]);

  const anims = useMemo(() => playableAnimations(deck.slides[i]), [deck, i]);
  const animCount = anims.length;
  const lastStep = useRef({ i: -1, step: 0 });
  useEffect(() => {
    const root = stageRef.current;
    const prev = lastStep.current;
    lastStep.current = { i, step };
    if (!root || anims.length === 0) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-anim]"));
    const find = (t: string) => nodes.find((n) => n.dataset.anim === t);
    anims.forEach((a, k) => {
      const n = find(a.target);
      if (n) n.style.visibility = k < step ? "visible" : "hidden";
    });
    if (prev.i !== i || step !== prev.step + 1) return;
    const a = anims[step - 1];
    const n = find(a.target);
    if (!n || typeof n.animate !== "function") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ms = a.speed === "slow" ? 1200 : a.speed === "fast" ? 300 : 600;
    const frames: Keyframe[] | null =
      a.effect === "fade"
        ? [{ opacity: 0 }, { opacity: 1 }]
        : a.effect === "fly-in"
          ? [{ opacity: 0, transform: "translateY(40%)" }, { opacity: 1, transform: "translateY(0)" }]
          : a.effect === "zoom"
            ? [{ opacity: 0, transform: "scale(0.4)" }, { opacity: 1, transform: "scale(1)" }]
            : null;
    if (frames) n.animate(frames, { duration: ms, easing: "ease-out" });
  }, [anims, i, step]);

  const next = useCallback(() => {
    if (step < animCount) setPos({ i, step: step + 1 });
    else if (i >= last) onClose();
    else setI(i + 1);
  }, [i, step, animCount, last, onClose, setI]);

  useEffect(() => {
    if (!transition || transition.advance !== "auto" || i >= last) return;
    const timer = window.setTimeout(next, (transition.duration ?? speedSeconds(transition.speed)) * 1000 + (transition.after ?? 0) * 1000);
    return () => window.clearTimeout(timer);
  }, [i, step, transition, last, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if ([" ", "ArrowRight", "ArrowDown", "PageDown", "Enter", "n"].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p"].includes(e.key)) {
        e.preventDefault();
        if (step > 0) setPos({ i, step: step - 1 });
        else setI(Math.max(0, i - 1));
      } else if (e.key === "Home") {
        setI(0);
      } else if (e.key === "End") {
        setI(last);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, step, last, next, onClose, setI]);

  useEffect(() => {
    const el = rootRef.current;
    let entered = false;
    const onFullscreen = () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) onClose();
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    const request = el?.requestFullscreen?.();
    if (request) request.catch(() => {});
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);

  return (
    <div ref={rootRef} className="ap-show" onClick={next} role="dialog" aria-label="Slide show">
      <div key={i} ref={stageRef} style={{ width: "min(100vw, calc(100vh * " + getSlideSize(deck).ratio + "))" }}>
        <SlideView slide={deck.slides[i]} theme={theme} size={getSlideSize(deck)} footer={footerLabels(deck.footer, i)} />
      </div>
      <div
        aria-live="polite"
        style={{ position: "fixed", right: 16, bottom: 12, color: "#fff", opacity: 0.5, fontSize: 13 }}
      >
        {i + 1} / {deck.slides.length}
      </div>
    </div>
  );
}

export default function PresentEditor({ initialDeck, onExit, onOpenDeck }: { initialDeck: Deck; onExit: () => void; onOpenDeck?: (deck: Deck) => void }) {
  const [state, dispatch] = useReducer(reducer, initialDeck, initState);
  const [savedDeck, setSavedDeck] = useState<Deck>(initialDeck);
  const [saveError, setSaveError] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const [printing, setPrinting] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [frameState, setFrameState] = useState<{ slideId: string; frame: "title" | "body" } | null>(null);
  const [masterView, setMasterView] = useState(false);
  const [masterFrame, setMasterFrame] = useState<"title" | "body" | null>(null);
  const [animTarget, setAnimTarget] = useState("title");
  const [animEffect, setAnimEffect] = useState<AnimationEffect>("fade");
  const [animSpeed, setAnimSpeed] = useState<AnimationSpeed>("medium");
  const [dockOpen, setDockOpen] = useState(true);
  const [dockWidth, setDockWidth] = useState(236);
  const [sections, setSections] = useState({ props: true, layouts: true });
  const [panel, setPanel] = useState<string>(DEFAULT_PANEL);
  const [navQuery, setNavQuery] = useState("");
  const [renaming, setRenaming] = useState<{ kind: "slide" | "element"; slideId: string; elId?: string } | null>(null);
  const dockDrag = useRef<{ x: number; w: number } | null>(null);
  const dockReady = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [thumbsOpen, setThumbsOpen] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      dockReady.current = true;
      try {
        const saved = window.localStorage.getItem("alimxl-present-dock");
        if (!saved) {
          if (window.innerWidth < 800) setDockOpen(false);
          return;
        }
        const v = JSON.parse(saved);
        if (typeof v.open === "boolean") setDockOpen(v.open);
        if (typeof v.thumbs === "boolean") setThumbsOpen(v.thumbs);
        if (window.innerWidth < 800) setDockOpen(false);
        if (typeof v.width === "number") setDockWidth(Math.min(480, Math.max(200, v.width)));
        if (v.sections && typeof v.sections === "object") setSections({ props: v.sections.props !== false, layouts: v.sections.layouts !== false });
        if (typeof v.panel === "string") setPanel(normalizePanel(v.panel));
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!dockReady.current) return;
    try {
      window.localStorage.setItem("alimxl-present-dock", JSON.stringify({ open: dockOpen, width: dockWidth, sections, thumbs: thumbsOpen, panel }));
    } catch {}
  }, [dockOpen, dockWidth, sections, thumbsOpen, panel]);
  const [stylesTab, setStylesTab] = useState<"presentation" | "drawing">("presentation");
  const [styleFilter, setStyleFilter] = useState("all");
  const [styleHier, setStyleHier] = useState(false);
  const [stylePreview, setStylePreview] = useState(true);
  const [customStyles, setCustomStyles] = useState<StyleItem[]>([]);
  const [styleName, setStyleName] = useState("");
  const [styleSel, setStyleSel] = useState<string | null>(null);
  const stylesReady = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      stylesReady.current = true;
      try {
        const saved = window.localStorage.getItem("alimxl-present-styles");
        if (saved) setCustomStyles(cleanCustomStyles(JSON.parse(saved)));
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!stylesReady.current) return;
    try {
      window.localStorage.setItem("alimxl-present-styles", JSON.stringify(customStyles));
    } catch {}
  }, [customStyles]);
  const [galleryTheme, setGalleryTheme] = useState("arrows");
  const [galleryView, setGalleryView] = useState<"icons" | "list">("icons");
  const [galleryQuery, setGalleryQuery] = useState("");
  const [galleryAllSlides, setGalleryAllSlides] = useState(false);
  const [customThemes, setCustomThemes] = useState<CustomTheme[]>([]);
  const [themeName, setThemeName] = useState("");
  const themesReady = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      themesReady.current = true;
      try {
        const saved = window.localStorage.getItem("alimxl-present-gallery");
        if (saved) setCustomThemes(cleanCustomThemes(JSON.parse(saved)));
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!themesReady.current) return;
    try {
      window.localStorage.setItem("alimxl-present-gallery", JSON.stringify(customThemes));
    } catch {}
  }, [customThemes]);
  const [menu, setMenu] = useState<{ x: number; y: number; target: SlideMenuTarget } | null>(null);
  const [menuSub, setMenuSub] = useState<string | null>(null);
  const [clip, setClip] = useState<SlideElement | null>(null);
  const [dialog, setDialog] = useState<CtxDialog | null>(null);
  const [autoPreview, setAutoPreview] = useState(true);
  const [secOpen, setSecOpen] = useState<Record<string, boolean>>({});
  const [frameRects, setFrameRects] = useState<Frames>({});
  const [lockRatio, setLockRatio] = useState(false);
  const [designOpen, setDesignOpen] = useState<{ left: number; top: number } | null>(null);
  const designBtnRef = useRef<HTMLButtonElement>(null);
  const designPopRef = useRef<HTMLDivElement>(null);
  const [shapesOpen, setShapesOpen] = useState<{ left: number; top: number } | null>(null);
  const [fileDialog, setFileDialog] = useState<"recent" | "properties" | null>(null);
  const [shapesTab, setShapesTab] = useState("basic");
  const [recent, setRecent] = useState<StoredDeck[] | null>(null);
  const openRef = useRef<HTMLInputElement>(null);
  const closeFileDialog = useCallback(() => setFileDialog(null), []);
  const router = useRouter();
  const [findMode, setFindMode] = useState<"find" | "replace" | null>(null);
  const [findText, setFindText] = useState("");
  const [replText, setReplText] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const closeFind = useCallback(() => setFindMode(null), []);
  const shapesBtnRef = useRef<HTMLButtonElement>(null);
  const shapesPopRef = useRef<HTMLDivElement>(null);
  const [newMenu, setNewMenu] = useState<{ left: number; top: number } | null>(null);
  const newBtnRef = useRef<HTMLDivElement>(null);
  const newPopRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!newMenu) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (newPopRef.current?.contains(target) || newBtnRef.current?.contains(target)) return;
      setNewMenu(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNewMenu(null);
    };
    const close = () => setNewMenu(null);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
    };
  }, [newMenu]);
  useEffect(() => {
    if (!shapesOpen) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (shapesPopRef.current?.contains(target) || shapesBtnRef.current?.contains(target)) return;
      setShapesOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShapesOpen(null);
    };
    const close = () => setShapesOpen(null);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
    };
  }, [shapesOpen]);
  useEffect(() => {
    if (!designOpen) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (designPopRef.current?.contains(target) || designBtnRef.current?.contains(target)) return;
      setDesignOpen(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDesignOpen(null);
    };
    const close = () => setDesignOpen(null);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
    };
  }, [designOpen]);
  const bgFileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest && t.closest("[data-ctx-menu]")) return;
      setMenu(null);
      setMenuSub(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
        setMenuSub(null);
      }
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [menu]);
  const [index, setIndex] = useState(0);
  const [show, setShow] = useState<number | null>(null);

  const deck = state.present;
  const count = deck.slides.length;
  const active = Math.min(index, count - 1);
  const slide = deck.slides[active];
  const theme = getTheme(deck.themeId);
  const selected = slide.elements.find((el) => el.id === selectedId);
  const activeFrame = masterView ? masterFrame : frameState && frameState.slideId === slide.id && !selected ? frameState.frame : null;
  const animTargets = [
    { id: "title", label: "Title" },
    { id: "body", label: "Text" },
    ...slide.elements.map((el, n) => ({ id: el.id, label: el.name?.trim() || (el.type === "shape" ? "Shape " : "Picture ") + (n + 1) })),
  ];
  const animTargetNow = animTargets.some((t) => t.id === animTarget) ? animTarget : "title";
  const slideAnims = slide.animations ?? [];
  const animLabel = (t: string) => animTargets.find((x) => x.id === t)?.label ?? "Missing object";
  const navSlides = filterSlides(deck, navQuery);
  const navElements = filterElements(slide, navQuery);
  const pending = deck !== savedDeck;
  const exit = async () => {
    if (deck !== savedDeck) {
      try {
        await saveDeck(deck);
      } catch {
        if (!window.confirm("Could not save this presentation on this device. Leave anyway?")) return;
      }
    }
    onExit();
  };
  const flash = (message: string) => {
    setExportMsg(message);
    window.setTimeout(() => setExportMsg(""), 5000);
  };
  const exportPowerPoint = () => {
    setExportMsg("Preparing PowerPoint file…");
    exportPptx(deck)
      .then(() => flash("PowerPoint file downloaded"))
      .catch(() => flash("Could not create the PowerPoint file"));
  };
  const exportPdf = () => setPrinting(true);
  const switchTo = async (next: Deck, persist = false) => {
    if (deck !== savedDeck) {
      try {
        await saveDeck(deck);
      } catch {
        if (!window.confirm("Could not save this presentation on this device. Leave anyway?")) return;
      }
    }
    if (persist) {
      try {
        await saveDeck(next);
      } catch {
        flash("Could not save the new presentation on this device");
        return;
      }
    }
    onOpenDeck?.(next);
  };
  const openInNewWindow = (path: string) => {
    const features = "popup=yes,left=0,top=0,width=" + window.screen.availWidth + ",height=" + window.screen.availHeight;
    const opened = window.open(path, "_blank", features);
    if (!opened) flash("Allow pop-ups for this site to open a new window");
  };
  const openNewWindow = () => openInNewWindow("/present?new=1");
  const unavailableNew = (what: string) => flash(what + " is not available in ALIMXL yet");
  const newDocItems: { label: string; color: string; icon: ReactNode; run: () => void }[] = [
    { label: "Text Document", color: "#1687E8", icon: <DocTextIcon size={16} />, run: () => openInNewWindow("/write?new=1") },
    { label: "Spreadsheet", color: "#159447", icon: <DocSheetIcon size={16} />, run: () => openInNewWindow("/") },
    { label: "Presentation", color: "#F07826", icon: <DocSlidesIcon size={16} />, run: openNewWindow },
    { label: "Drawing", color: "#DFA600", icon: <DocDrawIcon size={16} />, run: () => unavailableNew("Drawing") },
    { label: "Formula", color: "#E74747", icon: <DocTextIcon size={16} />, run: () => unavailableNew("Formula") },
    { label: "Database", color: "#B53FD1", icon: <DocDbIcon size={16} />, run: () => unavailableNew("Database") },
    { label: "HTML Document", color: "#079BC6", icon: <DocHtmlIcon size={16} />, run: () => unavailableNew("HTML Document") },
    { label: "XML Form Document", color: "#1595CF", icon: <DocTextIcon size={16} />, run: () => unavailableNew("XML Form Document") },
    { label: "Labels", color: "#1687E8", icon: <DocTextIcon size={16} />, run: () => unavailableNew("Labels") },
    { label: "Business Cards", color: "#1687E8", icon: <DocTextIcon size={16} />, run: () => unavailableNew("Business Cards") },
    { label: "Master Document", color: "#505050", icon: <DocTextIcon size={16} />, run: () => unavailableNew("Master Document") },
  ];
  const saveNow = async () => {
    try {
      await saveDeck(deck);
      setSavedDeck(deck);
      setSaveError(false);
      flash("Saved on this device");
    } catch {
      setSaveError(true);
      flash("Could not save on this device");
    }
  };
  const saveAs = () => {
    const name = window.prompt("Save a copy as:", deck.name + " copy");
    if (!name || !name.trim()) return;
    void switchTo({ ...deck, id: makeId("deck"), name: name.trim().slice(0, 120) }, true);
  };
  const saveCopy = () => {
    const blob = new Blob([JSON.stringify(deck)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const safe = Array.from(deck.name).filter((c) => !'/:*?<>|"'.includes(c)).join("").trim() || "presentation";
    const link = document.createElement("a");
    link.href = url;
    link.download = safe + ".alimxl-present.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash("Copy downloaded");
  };
  const openFromFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      flash("This file is too large");
      return;
    }
    file
      .text()
      .then((text) => {
        const parsed = sanitizeDeck(JSON.parse(text));
        if (!parsed.ok) {
          flash(parsed.message);
          return;
        }
        void switchTo({ ...parsed.deck, id: makeId("deck") }, true);
      })
      .catch(() => flash("This is not a valid ALIMXL Present file"));
  };
  const openRecent = () => {
    setRecent(null);
    setFileDialog("recent");
    listDecks()
      .then(setRecent)
      .catch(() => setRecent([]));
  };
  const reloadSaved = () => {
    if (deck !== savedDeck && !window.confirm("Discard changes that are not saved yet?")) return;
    listDecks()
      .then((rows) => {
        const stored = rows.find((r) => r.id === deck.id);
        if (!stored) {
          flash("Nothing has been saved yet");
          return;
        }
        onOpenDeck?.(stored.deck);
      })
      .catch(() => flash("Could not reload this presentation"));
  };
  const sendByEmail = () => {
    exportPowerPoint();
    window.setTimeout(() => {
      window.location.href =
        "mailto:?subject=" + encodeURIComponent(deck.name) + "&body=" + encodeURIComponent("Please find the presentation attached (the downloaded .pptx file).");
    }, 800);
  };
  const exitToSite = async () => {
    if (deck !== savedDeck) {
      try {
        await saveDeck(deck);
      } catch {
        if (!window.confirm("Could not save this presentation on this device. Leave anyway?")) return;
      }
    }
    router.push("/");
  };

  const edit = useCallback((update: (d: Deck) => Deck, key = "") => {
    dispatch({ type: "edit", update, key, now: Date.now() });
  }, []);
  const closeShow = useCallback(() => setShow(null), []);
  const duplicateSelected = () => {
    const copy = cloneElement(selected);
    if (!copy) return;
    edit((d) => addElement(d, active, copy));
    setSelectedId(copy.id);
  };
  const selectNext = (step: number) => {
    const els = slide.elements;
    if (els.length === 0) return;
    const at = els.findIndex((el) => el.id === selectedId);
    const to = at < 0 ? (step > 0 ? 0 : els.length - 1) : (at + step + els.length) % els.length;
    setSelectedId(els[to].id);
  };
  const goToHit = (hit: FindHit) => {
    setIndex(hit.slide);
    setSelectedId(hit.id ?? null);
    setFindMode(null);
  };
  const replaceHit = (hit: FindHit) => {
    edit((d) => replaceInDeck(d, findText, replText, matchCase, hit));
    flash("Replaced " + hit.count + (hit.count === 1 ? " match" : " matches"));
  };
  const replaceAll = () => {
    const total = findHits(deck, findText, matchCase).reduce((n, h) => n + h.count, 0);
    if (total === 0) return;
    edit((d) => replaceInDeck(d, findText, replText, matchCase));
    flash("Replaced " + total + (total === 1 ? " match" : " matches"));
  };
  const commitRename = (value: string) => {
    const r = renaming;
    setRenaming(null);
    if (!r) return;
    edit((d) => {
      const i = d.slides.findIndex((s) => s.id === r.slideId);
      if (i < 0) return d;
      return r.kind === "slide" ? updateSlide(d, i, { name: value }) : updateElement(d, i, r.elId ?? "", { name: value });
    }, `rename:${r.slideId}:${r.elId ?? ""}`);
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const insertPicture = (file: File) => {
    fileToPicture(file)
      .then(({ src, width, height }) => {
        const element = createImageElement({ src, width, height, alt: file.name.replace(/\.[^.]+$/, "") });
        edit((d) => addElement(d, active, element));
        setSelectedId(element.id);
      })
      .catch((e: unknown) => flash(e instanceof Error ? e.message : "Could not add this picture"));
  };
  const insertShape = (kind: ShapeKind) => {
    const element = createShapeElement(kind);
    edit((d) => addElement(d, active, element));
    setSelectedId(element.id);
  };
  const size = getSlideSize(deck);
  const curStyle = resolveTextStyle(masterView ? { ...slide, textStyle: deck.masterStyle } : slide, theme);
  const setStyle = (patch: TextStylePatch) =>
    edit((d) => (masterView ? setMasterStyle(d, patch) : setSlideTextStyle(d, active, patch)), "ts:" + (masterView ? "master" : slide.id) + ":" + Object.keys(patch).join(","));
  const drawingMode = stylesTab === "drawing";
  const selectedShape = selected && selected.type === "shape" ? selected : null;
  const canApplyStyle = drawingMode ? !!selectedShape : !!activeFrame;
  const styleItems: StyleItem[] = drawingMode
    ? [...DRAWING_STYLES, ...customStyles.filter((c) => c.kind === "drawing")]
    : [...STYLE_PRESETS, ...customStyles.filter((c) => c.kind !== "drawing")];
  const styleRows = buildRows(styleItems, {
    hierarchical: styleHier,
    filter: styleFilter,
    isApplied: (item) => (drawingMode ? drawingMatches(item, selectedShape) : !!activeFrame && textMatches(item, activeFrame, slide.textStyle)),
  });
  const applyStyle = (item: StyleItem) => {
    setStyleSel(item.id);
    if (drawingMode) {
      if (selectedShape) edit((d) => updateElement(d, active, selectedShape.id, drawingPatch(item)), "style:" + selectedShape.id);
    } else if (activeFrame) {
      setStyle(presetPatch(item, activeFrame));
    }
  };
  const captureStyle = (label: string, id: string): StyleItem | null => {
    if (drawingMode) return selectedShape ? captureDrawingStyle(selectedShape, label, id) : null;
    return activeFrame ? captureTextPreset(slide.textStyle, activeFrame, label, id) : null;
  };
  const createStyle = () => {
    const label = styleName.trim().slice(0, 40);
    const lastId = customStyles.reduce((max, c) => {
      const n = parseInt(c.id.slice(2), 36);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    const id = "c-" + (lastId + 1).toString(36);
    const item = label ? captureStyle(label, id) : null;
    if (!item) return;
    setCustomStyles((list) => [...list, item].slice(0, MAX_CUSTOM_STYLES));
    setStyleName("");
    setStyleSel(id);
  };
  const updateStyle = () => {
    const current = customStyles.find((c) => c.id === styleSel);
    const item = current ? captureStyle(current.label, current.id) : null;
    if (!current || !item) return;
    setCustomStyles((list) => list.map((c) => (c.id === current.id ? item : c)));
  };
  const deleteStyle = () => {
    if (!styleSel) return;
    setCustomStyles((list) => list.filter((c) => c.id !== styleSel));
    setStyleSel(null);
  };
  const selectedCustom = customStyles.some((c) => c.id === styleSel);
  const galleryThemes = [...GALLERY_GROUPS, ...customThemes.map((t) => ({ id: t.id, label: t.label }))];
  const galleryPool: GalleryItem[] = [...GALLERY_ITEMS, ...customThemes.flatMap((t) => t.items)];
  const themeId = galleryThemes.some((t) => t.id === galleryTheme) ? galleryTheme : galleryThemes[0].id;
  const shownItems = filterGallery(galleryPool, { theme: themeId, query: galleryQuery });
  const customTheme = customThemes.find((t) => t.id === themeId) ?? null;
  const insertGallery = (entry: GalleryItem) => {
    if (entry.background) {
      edit((d) => (galleryAllSlides ? setAllBackgrounds(d, entry.fill) : updateSlide(d, active, { background: entry.fill })), "bg:" + slide.id);
      return;
    }
    const element = {
      ...createShapeElement(entry.kind as ShapeKind, entry.fill),
      ...galleryGeometry(entry, size),
      ...(entry.stroke ? { stroke: entry.stroke, strokeWidth: entry.strokeWidth } : {}),
    };
    edit((d) => addElement(d, active, element));
    setSelectedId(element.id);
  };
  const createTheme = () => {
    const label = themeName.trim().slice(0, 40);
    if (!label || customThemes.length >= MAX_CUSTOM_THEMES) return;
    const id = "t-" + nextSerial(customThemes.map((t) => t.id), "t-").toString(36);
    setCustomThemes((list) => [...list, { id, label, items: [] }]);
    setGalleryTheme(id);
    setGalleryQuery("");
    setThemeName("");
  };
  const addToTheme = () => {
    if (!customTheme || !selectedShape || !selectedShape.kind || customTheme.items.length >= MAX_THEME_ITEMS) return;
    const id = customTheme.id + "-i" + nextSerial(customTheme.items.map((i) => i.id), "-i").toString(36);
    const entry = captureGalleryItem(selectedShape, getShape(selectedShape.kind).label, id, customTheme.id);
    if (!entry) return;
    setCustomThemes((list) => list.map((t) => (t.id === customTheme.id ? { ...t, items: [...t.items, entry] } : t)));
  };
  const removeThemeItem = (itemId: string) => setCustomThemes((list) => list.map((t) => ({ ...t, items: t.items.filter((i) => i.id !== itemId) })));
  const deleteTheme = () => {
    if (!customTheme) return;
    setCustomThemes((list) => list.filter((t) => t.id !== customTheme.id));
    setGalleryTheme(GALLERY_GROUPS[0].id);
  };
  const galleryPreview = (entry: GalleryItem) =>
    entry.background ? (
      <span aria-hidden="true" style={{ display: "inline-block", flex: "none", width: 28, height: 20, borderRadius: 3, background: entry.fill, border: "1px solid rgba(0,0,0,0.2)" }} />
    ) : (
      <svg viewBox="-8 -8 116 133" width="28" height="28" aria-hidden="true">
        <ShapeGlyph kind={entry.kind as ShapeKind} fill={entry.fill} stroke={entry.stroke} strokeWidth={entry.strokeWidth} preview />
      </svg>
    );
  const heroLayout = slide.layout === "title" && !!theme.hero;
  const titleAlignNow =
    curStyle.titleAlign ?? (!["title", "content", "section"].includes(slide.layout) ? "left" : heroLayout || slide.layout === "section" ? "left" : "center");
  const bodyAlignNow = curStyle.bodyAlign ?? (slide.layout === "centered" ? "center" : slide.layout === "title" && !heroLayout ? "center" : "left");
  const titleBoldNow = curStyle.titleBold ?? true;
  const bodyBoldNow = curStyle.bodyBold ?? false;
  const alignTool = (role: "title" | "body") => {
    const name = role === "title" ? "Title" : "Text";
    const align = role === "title" ? titleAlignNow : bodyAlignNow;
    return (
      <div className="ap-seg" role="group" aria-label={name + " alignment"}>
        {ALIGN_OPTIONS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className="ap-segbtn"
            aria-pressed={align === id}
            aria-label={name + " " + label}
            title={name + ": " + label}
            onClick={() => setStyle(role === "title" ? { titleAlign: id } : { bodyAlign: id })}
          >
            <Icon size={15} aria-hidden />
          </button>
        ))}
      </div>
    );
  };
  const boldTool = (role: "title" | "body") => {
    const name = role === "title" ? "Title" : "Text";
    const bold = role === "title" ? titleBoldNow : bodyBoldNow;
    return (
      <button
        type="button"
        className="ap-segbtn"
        aria-pressed={bold}
        aria-label={name + " bold"}
        title={name + ": bold"}
        onClick={() => setStyle(role === "title" ? { titleBold: bold ? "normal" : "bold" } : { bodyBold: bold ? "normal" : "bold" })}
      >
        <BoldIcon size={15} aria-hidden />
      </button>
    );
  };
  const toggleTool = (role: "title" | "body", kind: "Italic" | "Underline") => {
    const name = role === "title" ? "Title" : "Text";
    const key = (role + kind) as "titleItalic" | "bodyItalic" | "titleUnderline" | "bodyUnderline";
    const on = !!curStyle[key];
    const Icon = kind === "Italic" ? ItalicIcon : UnderlineIcon;
    return (
      <button
        type="button"
        className="ap-segbtn"
        aria-pressed={on}
        aria-label={name + " " + kind.toLowerCase()}
        title={name + ": " + kind.toLowerCase()}
        onClick={() => setStyle({ [key]: on ? "normal" : kind.toLowerCase() })}
      >
        <Icon size={15} aria-hidden />
      </button>
    );
  };
  const sv = (role: FrameRole, suffix: string): string | undefined => (masterView ? deck.masterStyle : slide.textStyle)?.[(role + suffix) as TextStyleKey];
  const putKey = (role: FrameRole, suffix: string, value: string | null) => setStyle({ [role + suffix]: value } as TextStylePatch);
  const flipKey = (role: FrameRole, suffix: string, on: string) => putKey(role, suffix, sv(role, suffix) === on ? null : on);
  const secIsOpen = (id: string) => secOpen[id] ?? SEC_DEFAULT[id] ?? false;
  const secToggle = (id: string) => setSecOpen((v) => ({ ...v, [id]: !(v[id] ?? SEC_DEFAULT[id] ?? false) }));
  const section = (id: string, title: string, children: ReactNode) => (
    <DockSection key={id} title={title} open={secIsOpen(id)} onToggle={() => secToggle(id)}>
      {children}
    </DockSection>
  );
  const toggleBtn = (label: ReactNode, name: string, pressed: boolean, onClick: () => void) => (
    <button type="button" className="ap-segbtn" aria-pressed={pressed} aria-label={name} title={name} onClick={onClick}>
      {label}
    </button>
  );
  const sizeNow = (role: FrameRole) => sizePercent(sv(role, "Size"));
  const putPct = (role: FrameRole, n: number) => putKey(role, "Size", pctSizeId(n));
  const frameBox = (role: FrameRole): Frame | null => slide.frames?.[role] ?? frameRects[role] ?? null;
  const setFrameBox = (role: FrameRole, box: Frame) => {
    edit((d) => {
      let next = d;
      if (!slide.frames) {
        for (const r of Object.keys(frameRects) as FrameRole[]) {
          const f = frameRects[r];
          if (f) next = setSlideFrame(next, active, r, f);
        }
      }
      return setSlideFrame(next, active, role, box);
    }, "frame:" + slide.id);
  };
  const charPanel = (role: FrameRole) => {
    const name = role === "title" ? "Title" : "Text";
    return (
      <>
        <label className="ap-prop ap-prop-col">
          <span>Font</span>
          <select className="ap-sel" aria-label={name + " font"} value={sv(role, "Font") ?? "default"} onChange={(e) => putKey(role, "Font", e.target.value)}>
            {TEXT_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <div className="ap-prop">
          <span>Size</span>
          <span className="ap-prop-row" style={{ alignItems: "center" }}>
            <button type="button" className="ap-mini" aria-label={name + " smaller"} title="Smaller" onClick={() => putPct(role, sizeNow(role) - 10)}>
              A−
            </button>
            <button type="button" className="ap-mini" aria-label={name + " larger"} title="Larger" onClick={() => putPct(role, sizeNow(role) + 10)}>
              A+
            </button>
          </span>
        </div>
        <NumberField label="Size %" value={sizeNow(role)} min={40} max={300} onCommit={(n) => putPct(role, n)} />
        <div className="ap-prop">
          <span>Style</span>
          <div className="ap-seg" style={{ alignItems: "center", flexWrap: "wrap" }}>
            {boldTool(role)}
            {toggleTool(role, "Italic")}
            {toggleTool(role, "Underline")}
            {toggleBtn(<span style={{ textDecoration: "line-through" }}>S</span>, name + " strikethrough", sv(role, "Strike") === "strike", () => flipKey(role, "Strike", "strike"))}
            {toggleBtn(<span style={{ textShadow: "1px 1px 2px rgba(0,0,0,0.6)" }}>S</span>, name + " shadow", sv(role, "Shadow") === "shadow", () => flipKey(role, "Shadow", "shadow"))}
            <span className="ap-seg-sep" aria-hidden />
            <ColorField
              compact
              label={name + " text colour"}
              value={role === "title" ? curStyle.titleColor : curStyle.textColor}
              themeColors={themeColors}
              onChange={(c) => setStyle(role === "title" ? { titleColor: c } : { textColor: c })}
            />
          </div>
        </div>
        <div className="ap-prop">
          <span>Script</span>
          <div className="ap-seg">
            {toggleBtn("x²", name + " superscript", sv(role, "Script") === "super", () => flipKey(role, "Script", "super"))}
            {toggleBtn("x₂", name + " subscript", sv(role, "Script") === "sub", () => flipKey(role, "Script", "sub"))}
          </div>
        </div>
        <label className="ap-prop ap-prop-col">
          <span>Character spacing</span>
          <select className="ap-sel" aria-label={name + " character spacing"} value={sv(role, "Spacing") ?? "normal"} onChange={(e) => putKey(role, "Spacing", e.target.value)}>
            <option value="normal">Normal</option>
            {SPACING_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div className="ap-prop-row">
          <button type="button" className="ap-mini" onClick={() => setStyle(clearRolePatch(role) as TextStylePatch)}>
            Clear formatting
          </button>
        </div>
      </>
    );
  };
  const listsPanel = (role: FrameRole) =>
    role === "body" ? (
      <label className="ap-prop ap-prop-col">
        <span>List style</span>
        <select className="ap-sel" aria-label="List style" value={sv("body", "List") ?? "bullet"} onChange={(e) => putKey("body", "List", e.target.value)}>
          <option value="bullet">Bullets</option>
          <option value="number">Numbered</option>
          <option value="none">None</option>
        </select>
      </label>
    ) : (
      <p className="ap-hint">Lists apply to the text frame. Click the text frame to use them.</p>
    );
  const paraPanel = (role: FrameRole) => {
    const name = role === "title" ? "Title" : "Text";
    return (
      <>
        <div className="ap-prop">
          <span>Align</span>
          {alignTool(role)}
        </div>
        <label className="ap-prop ap-prop-col">
          <span>Vertical alignment</span>
          <select className="ap-sel" aria-label={name + " vertical alignment"} value={sv(role, "VAlign") ?? "top"} onChange={(e) => putKey(role, "VAlign", e.target.value)}>
            <option value="top">Top</option>
            <option value="middle">Middle</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>
        <label className="ap-prop ap-prop-col">
          <span>Line spacing</span>
          <select className="ap-sel" aria-label={name + " line spacing"} value={sv(role, "Line") ?? "default"} onChange={(e) => putKey(role, "Line", e.target.value)}>
            <option value="default">Default</option>
            {LINE_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {role === "body" ? (
          <>
            <label className="ap-prop ap-prop-col">
              <span>Space between paragraphs</span>
              <select className="ap-sel" aria-label="Space between paragraphs" value={sv("body", "Gap") ?? "default"} onChange={(e) => putKey("body", "Gap", e.target.value)}>
                <option value="default">Default</option>
                {GAP_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g} px
                  </option>
                ))}
              </select>
            </label>
            <label className="ap-prop ap-prop-col">
              <span>Indent before text</span>
              <select className="ap-sel" aria-label="Indent before text" value={sv("body", "Indent") ?? "default"} onChange={(e) => putKey("body", "Indent", e.target.value)}>
                <option value="default">None</option>
                {INDENT_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g} px
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : null}
        <label className="ap-prop ap-prop-col">
          <span>Text direction</span>
          <select className="ap-sel" aria-label={name + " text direction"} value={sv(role, "Dir") ?? "ltr"} onChange={(e) => putKey(role, "Dir", e.target.value)}>
            <option value="ltr">Left to right</option>
            <option value="rtl">Right to left</option>
          </select>
        </label>
        <div className="ap-prop-row" style={masterView ? { display: "none" } : undefined}>
          <button type="button" className="ap-mini" disabled={!slide.textStyle} onClick={() => edit((d) => setSlideTextStyle(d, active, null))}>
            Reset text style
          </button>
          <button type="button" className="ap-mini" onClick={() => edit((d) => setAllTextStyles(d, slide.textStyle ?? null))}>
            Apply to all slides
          </button>
          <button type="button" className="ap-mini" disabled={!slide.frames} onClick={() => edit((d) => resetSlideFrames(d, active))}>
            Reset frames
          </button>
        </div>
      </>
    );
  };
  const areaPanel = (role: FrameRole) => {
    const fill = sv(role, "Fill");
    return (
      <div className="ap-prop">
        <span>Fill</span>
        <span className="ap-prop-row">
          <ColorField label={(role === "title" ? "Title" : "Text") + " frame fill"} value={fill ?? "#FFFFFF"} themeColors={themeColors} onChange={(c) => putKey(role, "Fill", c)} />
          <button type="button" className="ap-mini" disabled={!fill} onClick={() => putKey(role, "Fill", null)}>
            None
          </button>
        </span>
      </div>
    );
  };
  const framePosPanel = (role: FrameRole) => {
    const box = frameBox(role);
    if (!box) return <p className="ap-hint">Click the frame to measure it.</p>;
    return (
      <div className="ap-prop-grid">
        <NumberField label="X" value={box.x * SLIDE_WIDTH} min={0} max={SLIDE_WIDTH} onCommit={(n) => setFrameBox(role, { ...box, x: n / SLIDE_WIDTH })} />
        <NumberField label="Y" value={box.y * size.h} min={0} max={size.h} onCommit={(n) => setFrameBox(role, { ...box, y: n / size.h })} />
        <NumberField label="Width" value={box.w * SLIDE_WIDTH} min={40} max={SLIDE_WIDTH} onCommit={(n) => setFrameBox(role, { ...box, w: n / SLIDE_WIDTH })} />
        <NumberField label="Height" value={box.h * size.h} min={40} max={size.h} onCommit={(n) => setFrameBox(role, { ...box, h: n / size.h })} />
      </div>
    );
  };
  const enterMasterView = () => {
    setSelectedId(null);
    setFrameState(null);
    setMasterFrame(null);
    setMasterView(true);
    setPanel("properties");
  };
  const closeMasterView = () => {
    setMasterView(false);
    setMasterFrame(null);
  };
  const bgKind = backgroundKind(slide);
  const grad = slide.backgroundGradient;
  const setBackgroundKind = (kind: string) => {
    const base = slide.background ?? theme.background;
    if (kind === "none") edit((d) => updateSlide(d, active, { background: null, backgroundGradient: null, backgroundImage: null }));
    else if (kind === "color") edit((d) => updateSlide(d, active, { background: base, backgroundGradient: null, backgroundImage: null }));
    else if (kind === "gradient") edit((d) => updateSlide(d, active, { background: null, backgroundImage: null, backgroundGradient: slide.backgroundGradient ?? { from: base, to: theme.accent, angle: 135 } }));
    else if (!slide.backgroundImage) bgFileRef.current?.click();
  };
  const pickBackgroundImage = (file: File) => {
    fileToPicture(file)
      .then(({ src }) => edit((d) => updateSlide(d, active, { backgroundImage: src, background: null, backgroundGradient: null })))
      .catch((e: unknown) => flash(e instanceof Error ? e.message : "Could not use this picture"));
  };
  const elementPanels = (el: SlideElement) => {
    const isShape = el.type === "shape";
    const arrange = (label: string, how: ArrangeAction) => (
      <button key={how} type="button" className="ap-mini" onClick={() => edit((d) => reorderElement(d, active, el.id, how))}>
        {label}
      </button>
    );
    const align = (label: string, how: AlignAction) => (
      <button key={how} type="button" className="ap-mini" onClick={() => edit((d) => alignElement(d, active, el.id, how))}>
        {label}
      </button>
    );
    return (
      <>
        {section(
          "earea",
          "Area",
          <>
            {isShape ? (
              <label className="ap-prop">
                <span>{el.kind === "line" ? "Line colour" : "Fill colour"}</span>
                <ColorField label={el.kind === "line" ? "Line colour" : "Fill colour"} value={el.fill ?? "#1A73E8"} themeColors={themeColors} onChange={(c) => recolor(c)} />
              </label>
            ) : (
              <p className="ap-hint">Picture selected. Drag to move, or drag a corner to resize.</p>
            )}
            <NumberField label="Transparency %" value={(1 - (el.opacity ?? 1)) * 100} min={0} max={95} onCommit={(n) => patchSelected({ opacity: 1 - n / 100 }, "opacity")} />
          </>,
        )}
        {isShape && el.kind !== "line"
          ? section(
              "etext",
              "Text",
              <>
                <textarea
                  className="ap-sel"
                  rows={3}
                  maxLength={500}
                  aria-label="Shape text"
                  placeholder="Type text for this shape"
                  value={el.text ?? ""}
                  onChange={(e) => patchSelected({ text: e.target.value }, "text")}
                  style={{ width: "100%", boxSizing: "border-box", resize: "vertical" }}
                />
                <div className="ap-prop">
                  <span>Style</span>
                  <div className="ap-seg" style={{ alignItems: "center", flexWrap: "wrap" }}>
                    {toggleBtn(<span style={{ fontWeight: 700 }}>B</span>, "Shape text bold", el.textBold === true, () => patchSelected({ textBold: !el.textBold }, "textBold"))}
                    {toggleBtn(<span style={{ fontStyle: "italic" }}>I</span>, "Shape text italic", el.textItalic === true, () => patchSelected({ textItalic: !el.textItalic }, "textItalic"))}
                    <span className="ap-seg-sep" aria-hidden />
                    {toggleBtn(<AlignLeft size={15} aria-hidden />, "Shape text align left", el.textAlign === "left", () => patchSelected({ textAlign: "left" }, "textAlign"))}
                    {toggleBtn(<AlignCenter size={15} aria-hidden />, "Shape text align centre", !el.textAlign, () => patchSelected({ textAlign: "center" }, "textAlign"))}
                    {toggleBtn(<AlignRight size={15} aria-hidden />, "Shape text align right", el.textAlign === "right", () => patchSelected({ textAlign: "right" }, "textAlign"))}
                  </div>
                </div>
                <div className="ap-prop">
                  <span>Colour</span>
                  <span className="ap-prop-row">
                    <ColorField label="Shape text colour" value={shapeTextColor(el)} themeColors={themeColors} onChange={(c) => patchSelected({ textColor: c }, "textColor")} />
                    <button type="button" className="ap-mini" disabled={!el.textColor} onClick={() => patchSelected({ textColor: null }, "textColor")}>
                      Auto
                    </button>
                  </span>
                </div>
                <NumberField label="Size %" value={el.textSize ?? 100} min={40} max={400} onCommit={(n) => patchSelected({ textSize: n }, "textSize")} />
              </>,
            )
          : null}
        {isShape
          ? section(
              "eline",
              "Line",
              <>
                {el.kind !== "line" ? (
                  <div className="ap-prop">
                    <span>Outline</span>
                    <span className="ap-prop-row">
                      <ColorField label="Outline colour" value={el.stroke ?? "#000000"} themeColors={themeColors} onChange={(c) => patchSelected({ stroke: c }, "stroke")} />
                      <button type="button" className="ap-mini" disabled={!el.stroke} onClick={() => patchSelected({ stroke: null, strokeWidth: null }, "stroke")}>
                        None
                      </button>
                    </span>
                  </div>
                ) : null}
                {el.kind === "line" || el.stroke ? (
                  <NumberField label={el.kind === "line" ? "Thickness" : "Outline width"} value={el.strokeWidth ?? 4} min={1} max={40} onCommit={(n) => patchSelected({ strokeWidth: n }, "strokeWidth")} />
                ) : null}
              </>,
            )
          : null}
        {section(
          "eshadow",
          "Shadow",
          <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input type="checkbox" checked={el.shadow === true} onChange={(e) => patchSelected({ shadow: e.target.checked }, "shadow")} />
            Drop shadow
          </label>,
        )}
        {section(
          "epos",
          "Position and Size",
          <>
            <div className="ap-prop-grid">
              <NumberField label="X" value={el.x} min={0} max={SLIDE_WIDTH} onCommit={(n) => patchSelected({ x: n }, "x")} />
              <NumberField label="Y" value={el.y} min={0} max={size.h} onCommit={(n) => patchSelected({ y: n }, "y")} />
              <NumberField
                label="Width"
                value={el.w}
                min={24}
                max={SLIDE_WIDTH}
                onCommit={(n) => (lockRatio && el.w > 0 ? patchSelected({ w: n, h: Math.max(24, Math.round((n * el.h) / el.w)) }, "w") : patchSelected({ w: n }, "w"))}
              />
              <NumberField
                label="Height"
                value={el.h}
                min={24}
                max={size.h}
                onCommit={(n) => (lockRatio && el.h > 0 ? patchSelected({ h: n, w: Math.max(24, Math.round((n * el.w) / el.h)) }, "h") : patchSelected({ h: n }, "h"))}
              />
            </div>
            <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0" }}>
              <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} />
              Keep ratio
            </label>
            <NumberField label="Rotation °" value={el.rotation ?? 0} min={-180} max={180} onCommit={(n) => patchSelected({ rotation: n }, "rotation")} />
            <div className="ap-prop">
              <span>Flip</span>
              <div className="ap-seg">
                {toggleBtn("⇋", "Flip horizontally", el.flipH === true, () => patchSelected({ flipH: !el.flipH }, "flip"))}
                {toggleBtn("⇅", "Flip vertically", el.flipV === true, () => patchSelected({ flipV: !el.flipV }, "flip"))}
              </div>
            </div>
            <div className="ap-prop ap-prop-col">
              <span>Arrange</span>
              <div className="ap-prop-row" style={{ flexWrap: "wrap" }}>
                {arrange("Front", "front")}
                {arrange("Forward", "forward")}
                {arrange("Backward", "backward")}
                {arrange("Back", "back")}
              </div>
            </div>
            <div className="ap-prop ap-prop-col">
              <span>Align</span>
              <div className="ap-prop-row" style={{ flexWrap: "wrap" }}>
                {align("Left", "left")}
                {align("Center", "center")}
                {align("Right", "right")}
                {align("Top", "top")}
                {align("Middle", "middle")}
                {align("Bottom", "bottom")}
              </div>
            </div>
          </>,
        )}
      </>
    );
  };

  const [recentMasters, setRecentMasters] = useState<string[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = JSON.parse(window.localStorage.getItem("alimxl-present-masters") ?? "[]");
        if (Array.isArray(raw)) setRecentMasters(raw.filter((id): id is string => typeof id === "string" && MASTERS.some((m) => m.id === id)).slice(0, 6));
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const applyMaster = (id: string) => {
    edit((d) => applyMasterDesign(d, id));
    const next = [id, ...recentMasters.filter((x) => x !== id)].slice(0, 6);
    setRecentMasters(next);
    try {
      window.localStorage.setItem("alimxl-present-masters", JSON.stringify(next));
    } catch {}
  };
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--ap-ratio", String(size.ratio));
    let tag = document.getElementById("ap-page-size") as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "ap-page-size";
      document.head.appendChild(tag);
    }
    const pageH = ((13.333 * size.h) / size.w).toFixed(3);
    tag.textContent = "@page{size:13.333in " + pageH + "in;margin:0}@media print{.ap-page{height:" + pageH + "in!important}}";
    return () => {
      root.style.removeProperty("--ap-ratio");
      tag?.remove();
    };
  }, [size.ratio, size.w, size.h]);
  const themeColors = Array.from(new Set([theme.background, theme.title, theme.text].map((c) => c.toUpperCase())));
  const patchSelected = (patch: Parameters<typeof updateElement>[3], key: string) => {
    if (!selected) return;
    const id = selected.id;
    edit((d) => updateElement(d, active, id, patch), `${key}:${id}`);
  };
  const recolor = (fill: string) => {
    if (!selected || selected.type !== "shape") return;
    const id = selected.id;
    edit((d) => updateElement(d, active, id, { fill }), `fill:${id}`);
  };
  const removeSelected = () => {
    if (!selected) return;
    const id = selected.id;
    edit((d) => deleteElement(d, active, id));
    setSelectedId(null);
  };
  const quickShape = selected && selected.type === "shape" ? selected : null;
  const quickPic = selected && selected.type !== "shape" ? selected : null;
  const quickSlideH = getSlideSize(deck).h;
  const quickAlign: string | null = quickShape
    ? quickShape.textAlign ?? "center"
    : quickPic
      ? quickPic.x <= 0.5
        ? "left"
        : quickPic.x + quickPic.w >= 1279.5
          ? "right"
          : Math.abs(quickPic.x - (1280 - quickPic.w) / 2) < 1
            ? "center"
            : ""
      : activeFrame === "title"
        ? titleAlignNow
        : activeFrame === "body"
          ? bodyAlignNow
          : null;
  const quickAlignSet = (id: "left" | "center" | "right") => {
    if (quickShape) patchSelected({ textAlign: id }, "textAlign");
    else if (quickPic) edit((d) => alignElement(d, active, quickPic.id, id));
    else if (activeFrame === "title") setStyle({ titleAlign: id });
    else if (activeFrame === "body") setStyle({ bodyAlign: id });
  };
  const quickRole = activeFrame === "title" || activeFrame === "body" ? activeFrame : null;
  const vSteps = ["top", "middle", "bottom"];
  const vNow = quickRole && !selected ? vSteps.indexOf(curStyle.ext[quickRole].valign ?? "top") : -1;
  const quickUpOff = selected ? selected.y <= 0 : !(quickRole && vNow > 0);
  const quickDownOff = selected ? selected.y + selected.h >= quickSlideH : !(quickRole && vNow >= 0 && vNow < 2);
  const quickNudge = (dy: number) => {
    if (!selected) return;
    const id = selected.id;
    const y = selected.y;
    edit((d) => updateElement(d, active, id, { y: y + dy }), `nudge:${id}`);
  };
  const quickUp = () => {
    if (selected) quickNudge(-16);
    else if (quickRole && vNow > 0) setStyle({ [quickRole + "VAlign"]: vSteps[vNow - 1] } as TextStylePatch);
  };
  const quickDown = () => {
    if (selected) quickNudge(16);
    else if (quickRole && vNow >= 0 && vNow < 2) setStyle({ [quickRole + "VAlign"]: vSteps[vNow + 1] } as TextStylePatch);
  };

  const newSlide = () => {
    if (count >= MAX_SLIDES) return;
    edit((d) => addSlide(d, active + 1, "content"));
    setIndex(active + 1);
  };
  const duplicate = () => {
    if (count >= MAX_SLIDES) return;
    edit((d) => duplicateSlide(d, active));
    setIndex(active + 1);
  };
  const remove = () => {
    if (count <= 1) return;
    edit((d) => deleteSlide(d, active));
    setIndex(Math.min(active, count - 2));
  };
  const trNow: Transition = slide.transition ?? { type: "none", speed: "medium" };
  const trDef = TRANSITIONS.find((t) => t.id === trNow.type);
  const trSeconds = trNow.duration ?? speedSeconds(trNow.speed);
  const playPreview = (t: Transition) => {
    const el = document.querySelector<HTMLElement>(".ap-canvas .ap-slide");
    if (el) runTransition(el, t);
    if (t.sound) playSound(t.sound);
  };
  const changeTransition = (patch: Partial<Transition>, preview = true) => {
    edit((d) => setTransition(d, active, patch));
    const merged = normalizeTransition({ ...trNow, ...patch });
    if (preview && autoPreview && (merged.type !== "none" || merged.sound)) playPreview(merged);
  };
  const closeMenu = () => {
    setMenu(null);
    setMenuSub(null);
  };
  const openMenu = (target: SlideMenuTarget, x: number, y: number) => {
    setMenuSub(null);
    setMenu({ x, y, target });
  };
  const openPanel = (id: string) => {
    setDockOpen(true);
    setPanel(id);
  };
  const removeElementById = (id: string) => {
    edit((d) => deleteElement(d, active, id));
    setSelectedId(null);
  };
  const copyElement = (el: SlideElement, cut: boolean) => {
    setClip({ ...el });
    if (cut) removeElementById(el.id);
  };
  const copySelected = (cut: boolean) => {
    if (selected) copyElement(selected, cut);
  };
  const pasteClip = () => {
    const copy = cloneElement(clip);
    if (!copy) return;
    edit((d) => addElement(d, active, copy));
    setSelectedId(copy.id);
  };
  const openPositionFor = (el: SlideElement) => setDialog({ type: "pos", target: "element", id: el.id, x: String(el.x), y: String(el.y), w: String(el.w), h: String(el.h) });
  const openPosition = () => {
    if (selected) openPositionFor(selected);
  };
  const openFramePosition = (role: FrameRole, frames: Frames) => {
    const f = slide.frames?.[role] ?? frames[role];
    if (!f) return;
    setDialog({ type: "pos", target: "frame", role, frames, x: String(Math.round(f.x * SLIDE_WIDTH)), y: String(Math.round(f.y * size.h)), w: String(Math.round(f.w * SLIDE_WIDTH)), h: String(Math.round(f.h * size.h)) });
  };
  const frameText = (role: FrameRole) => (role === "title" ? slide.title : slide.body.join("\n"));
  const setFrameText = (role: FrameRole, text: string) => {
    if (role === "title") edit((d) => updateSlide(d, active, { title: text.replace(/\r?\n/g, " ") }), "title:" + slide.id);
    else edit((d) => updateSlide(d, active, { body: text.split(/\r?\n/) }), "body:" + slide.id);
  };
  const copyFrame = (role: FrameRole, cut: boolean) => {
    if (!navigator.clipboard) {
      flash("The clipboard is not available");
      return;
    }
    navigator.clipboard
      .writeText(frameText(role))
      .then(() => {
        if (cut) setFrameText(role, "");
        flash(cut ? "Text cut" : "Text copied");
      })
      .catch(() => flash("The clipboard is not available"));
  };
  const pasteFrame = (role: FrameRole) => {
    if (!navigator.clipboard) {
      flash("The clipboard is not available");
      return;
    }
    navigator.clipboard
      .readText()
      .then((text) => setFrameText(role, text))
      .catch(() => flash("The clipboard is not available"));
  };
  const applyDialog = () => {
    const d0 = dialog;
    if (!d0) return;
    if (d0.type === "pos") {
      const [x, y, w, h] = [d0.x, d0.y, d0.w, d0.h].map(Number);
      if (![x, y, w, h].every(Number.isFinite)) {
        flash("Enter numbers only");
        return;
      }
      if (d0.target === "element") {
        edit((d) => updateElement(d, active, d0.id, { x, y, w, h }));
      } else {
        const unit = size.h;
        edit((d) => {
          let next = d;
          if (!slide.frames) {
            for (const r of Object.keys(d0.frames) as FrameRole[]) {
              const f = d0.frames[r];
              if (f) next = setSlideFrame(next, active, r, f);
            }
          }
          return setSlideFrame(next, active, d0.role, { x: x / SLIDE_WIDTH, y: y / unit, w: w / SLIDE_WIDTH, h: h / unit });
        }, "frame:" + slide.id);
      }
    } else if (d0.type === "line") {
      const width = Number(d0.width);
      if (!d0.none && !Number.isFinite(width)) {
        flash("Enter a line width");
        return;
      }
      edit((d) => updateElement(d, active, d0.id, d0.none ? { stroke: null, strokeWidth: null } : { stroke: d0.color.toUpperCase(), strokeWidth: width }));
    } else {
      edit((d) => updateElement(d, active, d0.id, { fill: d0.color.toUpperCase() }));
    }
    setDialog(null);
  };
  const patchDialog = (patch: Record<string, string | boolean>) => setDialog((d) => (d ? ({ ...d, ...patch } as CtxDialog) : d));
  const buildMenu = (target: SlideMenuTarget): MenuEntry[] => {
    if (target.kind === "element") {
      const el = slide.elements.find((e) => e.id === target.id);
      if (!el) return [];
      const isShape = el.type === "shape";
      const align = (label: string, how: AlignAction): MenuChild => ({ id: "al-" + how, label, onClick: () => edit((d) => alignElement(d, active, el.id, how)) });
      const arrange = (label: string, how: ArrangeAction): MenuChild => ({ id: "ar-" + how, label, onClick: () => edit((d) => reorderElement(d, active, el.id, how)) });
      return [
        { id: "cut", label: "Cut", hint: "Ctrl+X", onClick: () => copyElement(el, true) },
        { id: "copy", label: "Copy", hint: "Ctrl+C", onClick: () => copyElement(el, false) },
        { id: "paste", label: "Paste", hint: "Ctrl+V", disabled: !clip, onClick: pasteClip },
        { id: "delete", label: "Delete", hint: "Del", onClick: () => removeElementById(el.id) },
        "sep",
        { id: "pos", label: "Position and Size…", hint: "F4", onClick: () => openPositionFor(el) },
        ...(isShape
          ? ([
              { id: "line", label: "Line…", onClick: () => setDialog({ type: "line", id: el.id, color: el.stroke ?? "#202124", width: String(el.strokeWidth ?? 3), none: !el.stroke }) },
              { id: "area", label: "Area…", onClick: () => setDialog({ type: "area", id: el.id, color: (el.fill ?? "#1A73E8").toLowerCase() }) },
            ] as MenuEntry[])
          : []),
        { id: "rename", label: "Rename…", onClick: () => { setRenaming({ kind: "element", slideId: slide.id, elId: el.id }); openPanel("navigator"); } },
        "sep",
        { id: "align", label: "Align Objects", children: [align("Left", "left"), align("Centered", "center"), align("Right", "right"), align("Top", "top"), align("Center", "middle"), align("Bottom", "bottom")] },
        { id: "arrange", label: "Arrange", children: [arrange("Bring to Front", "front"), arrange("Bring Forward", "forward"), arrange("Send Backward", "backward"), arrange("Send to Back", "back")] },
        "sep",
        ...(isShape
          ? ([
              { id: "clear", label: "Clear Direct Formatting", onClick: () => edit((d) => updateElement(d, active, el.id, drawingPatch(DRAWING_STYLES[0]))) },
              { id: "style", label: "Edit Style…", onClick: () => { setStylesTab("drawing"); openPanel("styles"); } },
            ] as MenuEntry[])
          : []),
        { id: "anim", label: "Animation…", onClick: () => { setSelectedId(el.id); openPanel("animation"); } },
      ];
    }
    if (target.kind === "frame") {
      const role = target.role;
      const defaultStyle = STYLE_PRESETS.find((p) => p.id === "default") ?? null;
      return [
        { id: "cut", label: "Cut", onClick: () => copyFrame(role, true) },
        { id: "copy", label: "Copy", onClick: () => copyFrame(role, false) },
        { id: "paste", label: "Paste", onClick: () => pasteFrame(role) },
        "sep",
        { id: "pos", label: "Position and Size…", onClick: () => openFramePosition(role, target.frames) },
        { id: "resetframe", label: "Reset Frame Position", disabled: !slide.frames, onClick: () => edit((d) => resetSlideFrames(d, active)) },
        "sep",
        { id: "char", label: "Character…", onClick: () => openPanel("properties") },
        { id: "para", label: "Paragraph…", onClick: () => openPanel("properties") },
        "sep",
        { id: "clear", label: "Clear Direct Formatting", onClick: () => setStyle(presetPatch(defaultStyle, role)) },
        { id: "style", label: "Edit Style…", onClick: () => { setStylesTab("presentation"); openPanel("styles"); } },
        { id: "anim", label: "Animation…", onClick: () => openPanel("animation") },
      ];
    }
    return [
      { id: "paste", label: "Paste", hint: "Ctrl+V", disabled: !clip, onClick: pasteClip },
      "sep",
      { id: "new", label: "New Slide", hint: "Ctrl+M", onClick: newSlide },
      { id: "dup", label: "Duplicate Slide", hint: "Ctrl+D", onClick: duplicate },
      { id: "del", label: "Delete Slide", disabled: count <= 1, onClick: remove },
      "sep",
      { id: "props", label: "Slide Properties…", onClick: () => openPanel("properties") },
      { id: "master", label: "Master Slides…", onClick: () => openPanel("master") },
      { id: "master-view", label: "Master View", onClick: enterMasterView },
      { id: "show", label: "Slide Show from Current Slide", hint: "Shift+F5", onClick: () => setShow(active) },
    ];
  };
  const move = (step: number) => {
    const to = active + step;
    if (to < 0 || to >= count) return;
    edit((d) => moveSlide(d, active, to));
    setIndex(to);
  };

  const onKey = (e: KeyboardEvent) => {
    if (show !== null) return;
    const t = e.target as HTMLElement | null;
    const typing =
      !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z" && !e.shiftKey) {
      e.preventDefault();
      dispatch({ type: "undo" });
    } else if (mod && (k === "y" || (k === "z" && e.shiftKey))) {
      e.preventDefault();
      dispatch({ type: "redo" });
    } else if (mod && k === "m") {
      e.preventDefault();
      newSlide();
    } else if (mod && k === "d") {
      e.preventDefault();
      duplicate();
    } else if (mod && k === "s") {
      e.preventDefault();
      void saveNow();
    } else if (mod && k === "f") {
      e.preventDefault();
      setFindMode("find");
    } else if (mod && k === "h") {
      e.preventDefault();
      setFindMode("replace");
    } else if (mod && k === "p") {
      e.preventDefault();
      setPrinting(true);
    } else if (e.key === "F5") {
      e.preventDefault();
      setShow(e.shiftKey ? active : 0);
    } else if (e.key === "F4" && selected) {
      e.preventDefault();
      openPosition();
    } else if (mod && (k === "c" || k === "x") && !typing && selected) {
      e.preventDefault();
      copySelected(k === "x");
    } else if (typing || mod || e.altKey) {
      return;
    } else if (e.key === "Delete") {
      e.preventDefault();
      if (selected) removeSelected();
      else remove();
    } else if (e.key === "Escape" && selected) {
      setSelectedId(null);
    } else if (selected && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const step = e.shiftKey ? 16 : 4;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      const id = selected.id;
      edit((d) => updateElement(d, active, id, { x: selected.x + dx, y: selected.y + dy }), `nudge:${id}`);
    } else if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      setIndex(Math.min(active + 1, count - 1));
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      setIndex(Math.max(active - 1, 0));
    }
  };
  const keyHandler = useRef(onKey);
  useEffect(() => {
    keyHandler.current = onKey;
  });
  const pasteHandler = useRef<(e: ClipboardEvent) => void>(() => {});
  useEffect(() => {
    pasteHandler.current = (e: ClipboardEvent) => {
      if (show !== null) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        insertPicture(file);
      } else if (clip) {
        e.preventDefault();
        pasteClip();
      }
    };
  });
  useEffect(() => {
    const handler = (e: ClipboardEvent) => pasteHandler.current(e);
    window.addEventListener("paste", handler);
    return () => window.removeEventListener("paste", handler);
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (deck === savedDeck) return;
    const timer = window.setTimeout(() => {
      saveDeck(deck)
        .then(() => {
          setSavedDeck(deck);
          setSaveError(false);
        })
        .catch(() => setSaveError(true));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [deck, savedDeck]);

  const unsafe = pending || saveError;
  useEffect(() => {
    if (!unsafe) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsafe]);

  const printName = deck.name;
  useEffect(() => {
    if (!printing) return;
    const previousTitle = document.title;
    document.title = printName;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 150);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
      document.title = previousTitle;
    };
  }, [printing, printName]);

  useEffect(() => {
    document.getElementById(`ap-thumb-${active}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <div className="ap-root">
      <style>{CSS}</style>

      <AppHeader
        brand="ALIMXL Present"
        docName={deck.name}
        docLabel="Presentation name"
        onRename={(value) => edit((d) => renameDeck(d, value))}
        menus={[
          {
            title: "File",
            items: [
              { label: "New", onClick: () => openNewWindow() },
              { label: "Open…", onClick: () => openRef.current?.click() },
              { label: "Recent presentations…", onClick: () => openRecent() },
              { label: "My presentations", onClick: () => void exit() },
              { label: "Close", onClick: () => void exit() },
              { label: "Templates…", dividerBefore: true, onClick: () => { setDockOpen(true); setPanel("master"); } },
              { label: "Reload", dividerBefore: true, onClick: () => reloadSaved() },
              { label: "Save", shortcut: "Ctrl+S", onClick: () => void saveNow() },
              { label: "Save As…", onClick: () => saveAs() },
              { label: "Save a Copy…", onClick: () => saveCopy() },
              { label: "Export as PowerPoint (.pptx)", dividerBefore: true, onClick: () => void exportPowerPoint() },
              { label: "Export as PDF", onClick: () => void exportPdf() },
              { label: "Send by email…", onClick: () => sendByEmail() },
              { label: "Preview slide show", onClick: () => setShow(0) },
              { label: "Print…", shortcut: "Ctrl+P", dividerBefore: true, onClick: () => void exportPdf() },
              { label: "Properties…", dividerBefore: true, onClick: () => setFileDialog("properties") },
              { label: "Exit", dividerBefore: true, onClick: () => void exitToSite() },
            ],
          },
          {
            title: "Edit",
            items: [
              { label: "Undo", shortcut: "Ctrl+Z", disabled: state.past.length === 0, onClick: () => dispatch({ type: "undo" }) },
              { label: "Redo", shortcut: "Ctrl+Y", disabled: state.future.length === 0, onClick: () => dispatch({ type: "redo" }) },
              { label: "Cut", shortcut: "Ctrl+X", dividerBefore: true, disabled: !selected, onClick: () => copySelected(true) },
              { label: "Copy", shortcut: "Ctrl+C", disabled: !selected, onClick: () => copySelected(false) },
              { label: "Paste", shortcut: "Ctrl+V", disabled: !clip, onClick: () => pasteClip() },
              { label: "Duplicate object", disabled: !selected, onClick: () => duplicateSelected() },
              { label: "Delete", shortcut: "Delete", disabled: !selected, onClick: () => removeSelected() },
              { label: "Select next object", dividerBefore: true, disabled: slide.elements.length === 0, onClick: () => selectNext(1) },
              { label: "Select previous object", disabled: slide.elements.length === 0, onClick: () => selectNext(-1) },
              { label: "Find…", shortcut: "Ctrl+F", dividerBefore: true, onClick: () => setFindMode("find") },
              { label: "Find and Replace…", shortcut: "Ctrl+H", onClick: () => setFindMode("replace") },
            ],
          },
          {
            title: "Insert",
            items: [
              { label: "Picture", onClick: () => fileRef.current?.click() },
              { label: "Rectangle", onClick: () => insertShape("rect") },
              { label: "Circle", onClick: () => insertShape("ellipse") },
              { label: "Arrow", onClick: () => insertShape("arrow") },
              { label: "Remove selected object", shortcut: "Delete", disabled: !selected, onClick: () => removeSelected() },
            ],
          },
          {
            title: "Slide",
            items: [
              { label: "New slide", shortcut: "Ctrl+M", disabled: count >= MAX_SLIDES, onClick: () => newSlide() },
              { label: "Duplicate slide", shortcut: "Ctrl+D", disabled: count >= MAX_SLIDES, onClick: () => duplicate() },
              { label: "Delete slide", shortcut: "Delete", disabled: count <= 1, onClick: () => remove() },
              { label: "Move up", disabled: active === 0, onClick: () => move(-1) },
              { label: "Move down", disabled: active === count - 1, onClick: () => move(1) },
            ],
          },
          {
            title: "Slide Show",
            items: [
              { label: "From beginning", shortcut: "F5", onClick: () => setShow(0) },
              { label: "From current slide", shortcut: "Shift+F5", onClick: () => setShow(active) },
            ],
          },
        ]}
        exportItems={[
          { label: "PowerPoint (.pptx)", onClick: () => void exportPowerPoint() },
          { label: "PDF", shortcut: "Ctrl+P", onClick: () => void exportPdf() },
        ]}
      />

      <div className="ap-ribbon" role="toolbar" aria-label="Presentation tools">
        <div className="ap-group">
          <div className="ap-row">
            <div className="ap-split" ref={newBtnRef}>
              <button type="button" className="ap-btn ap-split-main" title="New presentation (opens a new window)" onClick={openNewWindow}>
                <NewDocIcon size={18} />
                <span>New</span>
              </button>
              <button
                type="button"
                className="ap-btn ap-split-arrow"
                aria-haspopup="menu"
                aria-expanded={newMenu !== null}
                aria-label="New document types"
                title="New document types"
                onClick={() => {
                  const r = newBtnRef.current?.getBoundingClientRect();
                  setNewMenu((v) => (v ? null : r ? { left: Math.max(8, Math.min(r.left, window.innerWidth - 260)), top: r.bottom + 6 } : { left: 8, top: 120 }));
                }}
              >
                <ChevronDown size={12} />
              </button>
            </div>
            {newMenu
              ? createPortal(
                  <div ref={newPopRef} role="menu" aria-label="New" className="ap-newmenu" style={{ left: newMenu.left, top: newMenu.top }}>
                    {newDocItems.map((it) => (
                      <button
                        key={it.label}
                        type="button"
                        role="menuitem"
                        className="ap-menu-item"
                        onClick={() => {
                          setNewMenu(null);
                          it.run();
                        }}
                      >
                        <span aria-hidden="true" style={{ display: "inline-flex", color: it.color }}>
                          {it.icon}
                        </span>
                        <span>{it.label}</span>
                      </button>
                    ))}
                    <hr />
                    <button
                      type="button"
                      role="menuitem"
                      className="ap-menu-item"
                      onClick={() => {
                        setNewMenu(null);
                        unavailableNew("Templates");
                      }}
                    >
                      <span aria-hidden="true" style={{ display: "inline-flex", color: "#697586" }}>
                        <DocTextIcon size={16} />
                      </span>
                      <span>Templates...</span>
                    </button>
                  </div>,
                  document.body,
                )
              : null}
          </div>
          <div className="ap-cap">File</div>
        </div>
        <div className="ap-group">
          <div className="ap-row">
            <RibbonButton primary icon={<Plus size={20} />} label="New Slide" title="New slide (Ctrl+M)" onClick={newSlide} disabled={count >= MAX_SLIDES} />
            <RibbonButton icon={<Copy size={18} />} label="Duplicate" title="Duplicate slide (Ctrl+D)" onClick={duplicate} disabled={count >= MAX_SLIDES} />
            <RibbonButton icon={<Trash2 size={18} />} label="Delete" title="Delete slide (Delete)" onClick={remove} disabled={count <= 1} />
            <RibbonButton icon={<ArrowUp size={18} />} label="Move up" onClick={() => move(-1)} disabled={active === 0} />
            <RibbonButton icon={<ArrowDown size={18} />} label="Move down" onClick={() => move(1)} disabled={active === count - 1} />
          </div>
          <div className="ap-cap">Slides</div>
        </div>


        <div className="ap-group">
          <div className="ap-row">
            <RibbonButton icon={<Undo2 size={18} />} label="Undo" title="Undo (Ctrl+Z)" onClick={() => dispatch({ type: "undo" })} disabled={state.past.length === 0} />
            <RibbonButton icon={<Redo2 size={18} />} label="Redo" title="Redo (Ctrl+Y)" onClick={() => dispatch({ type: "redo" })} disabled={state.future.length === 0} />
          </div>
          <div className="ap-cap">Edit</div>
        </div>

        <div className="ap-group">
          <div className="ap-row" style={{ gap: 8, padding: "0 4px" }}>
            <button
              ref={designBtnRef}
              type="button"
              className="ap-swatch"
              aria-pressed={true}
              aria-haspopup="true"
              aria-expanded={designOpen !== null}
              aria-label={`Design: ${theme.name}. Click to choose another design`}
              title={`Design: ${theme.name} (click to change)`}
              onClick={() => {
                const r = designBtnRef.current?.getBoundingClientRect();
                setDesignOpen((v) => (v ? null : r ? { left: Math.max(8, Math.min(r.left, window.innerWidth - 270)), top: r.bottom + 8 } : { left: 8, top: 120 }));
              }}
              style={{ width: 34, height: 34, background: `linear-gradient(135deg, ${theme.background} 55%, ${theme.title} 55%)` }}
            />
            {designOpen
              ? createPortal(
                  <div
                    ref={designPopRef}
                    role="menu"
                    aria-label="Designs"
                    style={{ position: "fixed", left: designOpen.left, top: designOpen.top, zIndex: 80, display: "flex", gap: 8, padding: 10, background: "#fff", border: "1px solid #cfe3d5", borderRadius: 10, boxShadow: "0 8px 24px rgba(4,41,15,.25)" }}
                  >
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitemradio"
                        className="ap-swatch"
                        aria-checked={t.id === deck.themeId}
                        aria-label={`Theme: ${t.name}`}
                        title={t.name}
                        onClick={() => {
                          edit((d) => applyMasterDesign(d, t.id));
                          setDesignOpen(null);
                        }}
                        style={{ background: `linear-gradient(135deg, ${t.background} 55%, ${t.title} 55%)` }}
                      />
                    ))}
                  </div>,
                  document.body
                )
              : null}
            <div className="ap-qa" role="group" aria-label="Alignment and position">
              <div className="ap-qa-row r3">
                {(
                  [
                    ["left", AlignLeft],
                    ["center", AlignCenter],
                    ["right", AlignRight],
                  ] as const
                ).map(([id, Icon]) => {
                  const label = "Align " + (quickPic ? "object " : "text ") + (id === "center" ? "centre" : id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className="ap-segbtn ap-segmini"
                      aria-pressed={quickAlign === id}
                      aria-label={label}
                      title={quickAlign === null ? label + " (select a text box or object first)" : label}
                      disabled={quickAlign === null}
                      onClick={() => quickAlignSet(id)}
                    >
                      <Icon size={13} aria-hidden />
                    </button>
                  );
                })}
              </div>
              <div className="ap-qa-row r2">
                <button
                  type="button"
                  className="ap-segbtn ap-segmini"
                  aria-label={selected ? "Move object up" : "Move text up"}
                  title={selected ? "Move object up" : "Move text up"}
                  disabled={quickUpOff}
                  onClick={quickUp}
                >
                  <ArrowUp size={13} aria-hidden />
                </button>
                <button
                  type="button"
                  className="ap-segbtn ap-segmini"
                  aria-label={selected ? "Move object down" : "Move text down"}
                  title={selected ? "Move object down" : "Move text down"}
                  disabled={quickDownOff}
                  onClick={quickDown}
                >
                  <ArrowDown size={13} aria-hidden />
                </button>
              </div>
            </div>
          </div>
          <div className="ap-cap">Design</div>
        </div>

        <div className="ap-group">
          <div className="ap-row">
            <RibbonButton icon={<Play size={18} />} label="From Beginning" title="From beginning (F5)" onClick={() => setShow(0)} />
            <RibbonButton icon={<Play size={18} />} label="From Current" title="From current slide (Shift+F5)" onClick={() => setShow(active)} />
          </div>
          <div className="ap-cap">Slide Show</div>
        </div>

        <div className="ap-group">
          <div className="ap-row">
            <button
              ref={shapesBtnRef}
              type="button"
              className="ap-btn"
              aria-haspopup="true"
              aria-expanded={shapesOpen !== null}
              title="Insert picture or shape"
              onClick={() => {
                const r = shapesBtnRef.current?.getBoundingClientRect();
                setShapesOpen((v) => (v ? null : r ? { left: Math.max(8, Math.min(r.left, window.innerWidth - 360)), top: r.bottom + 6 } : { left: 8, top: 120 }));
              }}
            >
              <ArrowRight size={18} />
              <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                Shapes <ChevronDown size={12} />
              </span>
            </button>
            {shapesOpen
              ? createPortal(
                  <div
                    ref={shapesPopRef}
                    role="dialog"
                    aria-label="Insert"
                    style={{ position: "fixed", left: shapesOpen.left, top: shapesOpen.top, zIndex: 80, width: 340, maxHeight: "calc(100vh - 120px)", overflowY: "auto", display: "flex", flexDirection: "column", padding: 10, background: "#fff", border: "1px solid #cfe3d5", borderRadius: 10, boxShadow: "0 8px 24px rgba(4,41,15,.25)" }}
                  >
                    <MenuItem icon={<ImageIcon size={16} />} label="Picture" onClick={() => { fileRef.current?.click(); setShapesOpen(null); }} />
                    <div className="ap-sp-h">Shapes</div>
                    <div className="ap-sp-tabs" role="tablist" aria-label="Shape categories">
                      {SHAPE_CATEGORIES.map((cat) => (
                        <button key={cat.id} type="button" role="tab" aria-selected={cat.id === shapesTab} className="ap-sp-tab" onClick={() => setShapesTab(cat.id)}>
                          {SHAPE_TAB_LABELS[cat.id] ?? cat.label}
                        </button>
                      ))}
                    </div>
                    <div className="ap-sp-grid">
                      {SHAPES.filter((def) => def.cat === shapesTab).map((def) => (
                        <button
                          key={def.id}
                          type="button"
                          className="ap-sp-btn"
                          title={def.label}
                          aria-label={"Insert " + def.label.toLowerCase()}
                          onClick={() => {
                            insertShape(def.id as ShapeKind);
                            setShapesOpen(null);
                          }}
                        >
                          <svg viewBox="-8 -8 116 133" width="30" height="30" aria-hidden="true">
                            <ShapeGlyph kind={def.id as ShapeKind} fill="#33268A" preview />
                          </svg>
                        </button>
                      ))}
                    </div>
                    <div className="ap-sp-h">Align selected object</div>
                    <div className="ap-sp-row">
                      {ALIGN_CHOICES.map((c) => (
                        <button
                          key={c.how}
                          type="button"
                          className="ap-sp-chip"
                          disabled={!selected}
                          onClick={() => {
                            if (selected) edit((d) => alignElement(d, active, selected.id, c.how));
                            setShapesOpen(null);
                          }}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <div className="ap-sp-h">Arrange</div>
                    <div className="ap-sp-row">
                      {ARRANGE_CHOICES.map((c) => (
                        <button
                          key={c.how}
                          type="button"
                          className="ap-sp-chip"
                          disabled={!selected}
                          onClick={() => {
                            if (selected) edit((d) => reorderElement(d, active, selected.id, c.how));
                            setShapesOpen(null);
                          }}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <div className="ap-sp-h">Selected object</div>
                    <div className="ap-sp-row">
                      <button
                        type="button"
                        className="ap-sp-chip"
                        disabled={!selected}
                        onClick={() => {
                          duplicateSelected();
                          setShapesOpen(null);
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="ap-sp-chip"
                        disabled={!selected}
                        onClick={() => {
                          removeSelected();
                          setShapesOpen(null);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>,
                  document.body
                )
              : null}
            <RibbonButton icon={<Trash2 size={18} />} label="Remove" title="Remove selected object (Delete)" onClick={removeSelected} disabled={!selected} />
          </div>
          <div className="ap-cap">Insert</div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) insertPicture(file);
            }}
          />
        </div>

        <div className="ap-group">
          <div className="ap-row">
            <RibbonButton icon={<Download size={18} />} label="PowerPoint" title="Download as PowerPoint (.pptx)" onClick={exportPowerPoint} />
            <RibbonButton icon={<Printer size={18} />} label="PDF" title="Save as PDF (Ctrl+P)" onClick={exportPdf} />
          </div>
          <div className="ap-cap">Export</div>
        </div>
      </div>

      <div className="ap-main">
        {thumbsOpen ? (
        <nav className="ap-thumbs" aria-label="Slides">
          {masterView ? (
            <button type="button" className="ap-thumb" aria-current={true} aria-label="Master slide" onClick={() => setMasterFrame(null)}>
              <span className="ap-thumb-n">1</span>
              <span className="ap-thumb-box">
                <MasterCanvas theme={theme} size={size} masterStyle={deck.masterStyle} footer={deck.footer} active={null} onRole={() => undefined} compact />
              </span>
            </button>
          ) : deck.slides.map((s, i) => (
            <button
              key={s.id}
              id={`ap-thumb-${i}`}
              type="button"
              className="ap-thumb"
              aria-current={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
            >
              <span className="ap-thumb-n">{i + 1}</span>
              <span className="ap-thumb-box">
                <SlideView slide={s} theme={theme} size={size} footer={footerLabels(deck.footer, i)} />
              </span>
            </button>
          ))}
        </nav>
        ) : null}
        <button
          type="button"
          className="ap-edge"
          onClick={() => setThumbsOpen((v) => !v)}
          aria-label={thumbsOpen ? "Hide slide list" : "Show slide list"}
          title={thumbsOpen ? "Hide slide list" : "Show slide list"}
        >
          {thumbsOpen ? <ChevronsLeft size={14} /> : <ChevronsRight size={14} />}
        </button>

        <section className="ap-stage" style={{ "--ap-zoom": zoom, "--ap-boost": 1 + 0.15 * ((thumbsOpen ? 0 : 1) + (dockOpen ? 0 : 1)) } as CSSProperties}>
          {masterView ? (
            <div className="ap-canvas">
              <MasterCanvas theme={theme} size={size} masterStyle={deck.masterStyle} footer={deck.footer} active={masterFrame} onRole={setMasterFrame} onFooter={(patch) => edit((d) => setFooter(d, patch), "footer")} />
            </div>
          ) : null}
          <div className="ap-canvas" style={masterView ? { display: "none" } : undefined}>
            <SlideView
              size={size}
              slide={slide}
              footer={footerLabels(deck.footer, active)}
              theme={theme}
              editable
              selectedId={selected ? selected.id : null}
              activeFrame={activeFrame}
              onFrame={(f, rects) => {
                setFrameState(f ? { slideId: slide.id, frame: f } : null);
                if (rects) setFrameRects(rects);
              }}
              onSelect={setSelectedId}
              onElementChange={(id, patch, key) => edit((d) => updateElement(d, active, id, patch), key)}
              onElementText={(id, text) => edit((d) => updateElement(d, active, id, { text }), `text:${id}`)}
              onContext={openMenu}
              onFrames={(patch, key) => edit((d) => (Object.keys(patch) as FrameRole[]).reduce((acc, role) => setSlideFrame(acc, active, role, patch[role] ?? null), d), key)}
              onTitle={(title) => edit((d) => updateSlide(d, active, { title }), `title:${slide.id}`)}
              onBody={(body) => edit((d) => updateSlide(d, active, { body }), `body:${slide.id}`)}
              onMore={(k, lines) => {
                const more = (slide.more ?? []).slice();
                while (more.length <= k) more.push([]);
                more[k] = lines;
                edit((d) => updateSlide(d, active, { more }), `more:${slide.id}:${k}`);
              }}
            />
          </div>
          <div className="ap-notes" style={masterView ? { display: "none" } : undefined}>
            <label htmlFor="ap-notes">Notes</label>
            <textarea
              id="ap-notes"
              value={slide.notes}
              placeholder="Click to add notes"
              onChange={(e) => {
                const notes = e.target.value;
                edit((d) => updateSlide(d, active, { notes }), `notes:${slide.id}`);
              }}
            />
          </div>
        </section>
          {menu
            ? createPortal(
                <div
                  data-ctx-menu
                  role="menu"
                  aria-label="Context menu"
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ position: "fixed", left: Math.max(4, Math.min(menu.x, window.innerWidth - 250)), top: Math.max(4, Math.min(menu.y, window.innerHeight - 30 * buildMenu(menu.target).length)), zIndex: 2000, minWidth: 230, background: "#fff", border: "1px solid #c9d1cc", borderRadius: 6, boxShadow: "0 6px 24px rgba(0,0,0,0.25)", padding: "4px 0", fontSize: 13, color: "#202124" }}
                >
                  {buildMenu(menu.target).map((m, i) =>
                    m === "sep" ? (
                      <hr key={"sep" + i} style={{ margin: "4px 0", border: 0, borderTop: "1px solid #e3e8e5" }} />
                    ) : (
                      <div key={m.id} style={{ position: "relative" }}>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={m.disabled}
                          onMouseEnter={() => setMenuSub(m.children ? m.id : null)}
                          onClick={() => {
                            if (m.children) {
                              setMenuSub(m.id);
                              return;
                            }
                            closeMenu();
                            m.onClick?.();
                          }}
                          style={{ display: "flex", width: "100%", justifyContent: "space-between", gap: 24, padding: "6px 14px", background: menuSub === m.id ? "#e6f4ea" : "transparent", border: 0, textAlign: "left", cursor: m.disabled ? "default" : "pointer", color: m.disabled ? "#9aa5a0" : "#202124", font: "inherit" }}
                        >
                          <span>{m.label}</span>
                          <span style={{ opacity: 0.6 }}>{m.children ? "▸" : m.hint ?? ""}</span>
                        </button>
                        {m.children && menuSub === m.id ? (
                          <div role="menu" style={{ position: "absolute", top: -4, ...(menu.x > window.innerWidth - 500 ? { right: "100%" } : { left: "100%" }), minWidth: 170, background: "#fff", border: "1px solid #c9d1cc", borderRadius: 6, boxShadow: "0 6px 24px rgba(0,0,0,0.25)", padding: "4px 0" }}>
                            {m.children.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  closeMenu();
                                  c.onClick();
                                }}
                                style={{ display: "block", width: "100%", padding: "6px 14px", background: "transparent", border: 0, textAlign: "left", cursor: "pointer", color: "#202124", font: "inherit" }}
                              >
                                {c.label}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ),
                  )}
                </div>,
                document.body,
              )
            : null}
          {dialog
            ? createPortal(
                <div role="presentation" onPointerDown={(e) => { if (e.target === e.currentTarget) setDialog(null); }} style={{ position: "fixed", inset: 0, zIndex: 2100, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <form
                    role="dialog"
                    aria-modal="true"
                    aria-label={dialog.type === "pos" ? "Position and Size" : dialog.type === "line" ? "Line" : "Area"}
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyDialog();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setDialog(null);
                    }}
                    style={{ background: "#fff", borderRadius: 8, padding: 18, minWidth: 300, boxShadow: "0 12px 40px rgba(0,0,0,0.35)", display: "grid", gap: 10, color: "#202124", fontSize: 14 }}
                  >
                    <h3 style={{ margin: 0, fontSize: 16 }}>{dialog.type === "pos" ? "Position and Size" : dialog.type === "line" ? "Line" : "Area"}</h3>
                    {dialog.type === "pos" ? (
                      <>
                        {(["x", "y", "w", "h"] as const).map((key, i) => (
                          <label key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                            <span>{key === "x" ? "Position X" : key === "y" ? "Position Y" : key === "w" ? "Width" : "Height"}</span>
                            <input type="number" step="any" autoFocus={i === 0} value={dialog[key]} onChange={(e) => patchDialog({ [key]: e.target.value })} style={{ width: 120 }} />
                          </label>
                        ))}
                        <p className="ap-hint" style={{ margin: 0 }}>Slide units: the slide is 1280 wide.</p>
                      </>
                    ) : null}
                    {dialog.type === "line" ? (
                      <>
                        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <input type="checkbox" checked={dialog.none} onChange={(e) => patchDialog({ none: e.target.checked })} />
                          No line
                        </label>
                        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                          <span>Color</span>
                          <input type="color" disabled={dialog.none} value={dialog.color.toLowerCase()} onChange={(e) => patchDialog({ color: e.target.value })} />
                        </label>
                        <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                          <span>Width</span>
                          <input type="number" min={1} max={40} step="any" disabled={dialog.none} value={dialog.width} onChange={(e) => patchDialog({ width: e.target.value })} style={{ width: 120 }} />
                        </label>
                      </>
                    ) : null}
                    {dialog.type === "area" ? (
                      <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <span>Fill color</span>
                        <input type="color" value={dialog.color} onChange={(e) => patchDialog({ color: e.target.value })} />
                      </label>
                    ) : null}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                      <button type="button" className="ap-mini" onClick={() => setDialog(null)}>
                        Cancel
                      </button>
                      <button type="submit" className="ap-mini" style={{ fontWeight: 700 }}>
                        OK
                      </button>
                    </div>
                  </form>
                </div>,
                document.body,
              )
            : null}
        {dockOpen ? (
          <aside className="ap-dock" aria-label="Side panel" style={{ width: dockWidth }}>
            <div
              className="ap-dock-grip"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize side panel"
              tabIndex={0}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dockDrag.current = { x: e.clientX, w: dockWidth };
              }}
              onPointerMove={(e) => {
                const d = dockDrag.current;
                if (!d) return;
                setDockWidth(Math.round(Math.min(480, Math.max(200, d.w + (d.x - e.clientX)))));
              }}
              onPointerUp={() => {
                dockDrag.current = null;
              }}
              onPointerCancel={() => {
                dockDrag.current = null;
              }}
              onDoubleClick={() => setDockWidth(236)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setDockWidth((w) => Math.min(480, w + 16));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setDockWidth((w) => Math.max(200, w - 16));
                }
              }}
            />
            <div className="ap-dock-main">
            <div className="ap-dock-head">
              <span>{DOCK_PANELS.find((p) => p.id === panel)?.label ?? "Side panel"}</span>
              <button type="button" className="ap-dock-btn" onClick={() => setDockOpen(false)} aria-label="Hide side panel" title="Hide side panel">
                <ChevronsRight size={16} />
              </button>
            </div>
            {panel === "properties" && masterView ? (
              <>
                <section className="ap-dsec" aria-label="Master Slide">
                  <div className="ap-dsec-b">
                    <h3 className="ap-nav-h">Master Slide</h3>
                    <label className="ap-prop ap-prop-col">
                      <span>Format</span>
                      <select className="ap-sel" aria-label="Slide format" value={size.format} onChange={(e) => edit((d) => setSlideFormat(d, { format: e.target.value }))}>
                        {SLIDE_FORMATS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="ap-prop ap-prop-col">
                      <span>Orientation</span>
                      <select className="ap-sel" aria-label="Slide orientation" value={size.orientation} onChange={(e) => edit((d) => setSlideFormat(d, { orientation: e.target.value }))}>
                        <option value="landscape">Landscape</option>
                        <option value="portrait">Portrait</option>
                      </select>
                    </label>
                    <label className="ap-prop ap-prop-col">
                      <span>Master Slide</span>
                      <select className="ap-sel" aria-label="Master slide" value={deck.themeId} onChange={(e) => applyMaster(e.target.value)}>
                        {MASTERS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0", opacity: 0.6 }}>
                      <input type="checkbox" checked disabled readOnly />
                      Master Background
                    </label>
                    <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0", opacity: 0.6 }}>
                      <input type="checkbox" checked disabled readOnly />
                      Master Objects
                    </label>
                    <div className="ap-prop-row">
                      <button type="button" className="ap-mini" onClick={closeMasterView}>
                        Close Master View
                      </button>
                    </div>
                    <p className="ap-hint">Title and outline styles set here apply to every slide and to new slides. Type a date, footer text or turn on the slide number in the bottom boxes.</p>
                  </div>
                </section>
                {activeFrame ? (
                  <>
                    {section("char", "Character · " + (activeFrame === "title" ? "Title" : "Outline"), charPanel(activeFrame))}
                    {section("lists", "Lists", listsPanel(activeFrame))}
                    {section("para", "Paragraph", paraPanel(activeFrame))}
                    {section("area", "Area", areaPanel(activeFrame))}
                  </>
                ) : (
                  <p className="ap-hint" style={{ padding: "0 12px" }}>
                    Click the title area or the outline area to edit its text style.
                  </p>
                )}
              </>
            ) : null}
            {panel === "properties" && !masterView ? (
              <>
                {activeFrame === null && !selected ? (
                  <>
                    <section className="ap-dsec" aria-label="Slide">
                      <div className="ap-dsec-b">
                        <h3 className="ap-nav-h">Slide</h3>
                        <label className="ap-prop ap-prop-col">
                          <span>Format</span>
                          <select className="ap-sel" aria-label="Slide format" value={size.format} onChange={(e) => edit((d) => setSlideFormat(d, { format: e.target.value }))}>
                            {SLIDE_FORMATS.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="ap-prop ap-prop-col">
                          <span>Orientation</span>
                          <select className="ap-sel" aria-label="Slide orientation" value={size.orientation} onChange={(e) => edit((d) => setSlideFormat(d, { orientation: e.target.value }))}>
                            <option value="landscape">Landscape</option>
                            <option value="portrait">Portrait</option>
                          </select>
                        </label>
                        <label className="ap-prop ap-prop-col">
                          <span>Background</span>
                          <select className="ap-sel" aria-label="Background type" value={bgKind} onChange={(e) => setBackgroundKind(e.target.value)}>
                            {BACKGROUND_KINDS.map((k) => (
                              <option key={k.id} value={k.id}>
                                {k.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        {bgKind === "color" ? (
                          <>
                            <label className="ap-prop">
                              <span>Colour</span>
                              <ColorField
                                label="Slide background colour"
                                value={slide.background ?? theme.background}
                                themeColors={themeColors}
                                onChange={(c) => edit((d) => updateSlide(d, active, { background: c }), `bg:${slide.id}`)}
                              />
                            </label>
                            <div className="ap-prop-row">
                              <button type="button" className="ap-mini" disabled={!slide.background} onClick={() => edit((d) => updateSlide(d, active, { background: null }))}>
                                Use theme colour
                              </button>
                              <button type="button" className="ap-mini" onClick={() => edit((d) => setAllBackgrounds(d, slide.background ?? null))}>
                                Apply to all slides
                              </button>
                            </div>
                          </>
                        ) : null}
                        {bgKind === "gradient" && grad ? (
                          <>
                            <label className="ap-prop">
                              <span>From</span>
                              <ColorField
                                label="Gradient start colour"
                                value={grad.from}
                                themeColors={themeColors}
                                onChange={(c) => edit((d) => updateSlide(d, active, { backgroundGradient: { ...grad, from: c } }), `bgg:${slide.id}`)}
                              />
                            </label>
                            <label className="ap-prop">
                              <span>To</span>
                              <ColorField
                                label="Gradient end colour"
                                value={grad.to}
                                themeColors={themeColors}
                                onChange={(c) => edit((d) => updateSlide(d, active, { backgroundGradient: { ...grad, to: c } }), `bgg:${slide.id}`)}
                              />
                            </label>
                            <NumberField
                              label="Angle °"
                              value={grad.angle}
                              min={0}
                              max={360}
                              onCommit={(n) => edit((d) => updateSlide(d, active, { backgroundGradient: { ...grad, angle: n } }), `bgg:${slide.id}`)}
                            />
                          </>
                        ) : null}
                        {bgKind === "image" ? (
                          <div className="ap-prop-row">
                            <button type="button" className="ap-mini" onClick={() => bgFileRef.current?.click()}>
                              Change image…
                            </button>
                            <button type="button" className="ap-mini" onClick={() => edit((d) => updateSlide(d, active, { backgroundImage: null }))}>
                              Remove
                            </button>
                          </div>
                        ) : null}
                        {bgKind !== "image" ? (
                          <div className="ap-prop-row">
                            <button type="button" className="ap-mini" onClick={() => bgFileRef.current?.click()}>
                              Insert Image…
                            </button>
                          </div>
                        ) : null}
                        <input
                          ref={bgFileRef}
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) pickBackgroundImage(file);
                          }}
                        />
                        <label className="ap-prop ap-prop-col">
                          <span>Master Slide</span>
                          <select className="ap-sel" aria-label="Master slide" value={deck.themeId} onChange={(e) => applyMaster(e.target.value)}>
                            {MASTERS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0" }}>
                          <input type="checkbox" checked={slide.masterBackground !== false} onChange={(e) => edit((d) => updateSlide(d, active, { masterBackground: e.target.checked }))} />
                          Master Background
                        </label>
                        <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0" }}>
                          <input type="checkbox" checked={slide.masterObjects !== false} onChange={(e) => edit((d) => updateSlide(d, active, { masterObjects: e.target.checked }))} />
                          Master Objects
                        </label>
                        <div className="ap-prop-row">
                          <button type="button" className="ap-mini" onClick={enterMasterView}>
                            Master View
                          </button>
                        </div>
                        {hasLowContrast(slide.background ?? theme.background, theme) ? (
                          <p className="ap-hint">This background makes the slide text hard to read. Pick a lighter or darker colour.</p>
                        ) : null}
                      </div>
                    </section>
                    <DockSection title="Layouts" open={sections.layouts} onToggle={() => setSections((v) => ({ ...v, layouts: !v.layouts }))}>
                      <LayoutPanel current={slide.layout} onPick={(layout) => edit((d) => resetSlideFrames(updateSlide(d, active, { layout }), active))} />
                    </DockSection>
                  </>
                ) : null}
                {activeFrame ? (
                  <>
                    {section("char", "Character · " + (activeFrame === "title" ? "Title" : "Text"), charPanel(activeFrame))}
                    {section("lists", "Lists", listsPanel(activeFrame))}
                    {section("para", "Paragraph", paraPanel(activeFrame))}
                    {section("area", "Area", areaPanel(activeFrame))}
                    {section("pos", "Position and Size", framePosPanel(activeFrame))}
                  </>
                ) : null}
                {selected ? elementPanels(selected) : null}
              </>
            ) : null}
            {panel === "styles" ? (
              <section className="ap-dsec" aria-label="Styles">
                <div className="ap-dsec-b">
                  <div role="tablist" aria-label="Style type" style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                    <button type="button" role="tab" aria-selected={!drawingMode} className="ap-mini" style={{ flex: 1, fontWeight: drawingMode ? 400 : 700, outline: drawingMode ? undefined : "2px solid #1A73E8" }} onClick={() => { setStylesTab("presentation"); setStyleSel(null); }}>
                      Presentation Styles
                    </button>
                    <button type="button" role="tab" aria-selected={drawingMode} className="ap-mini" style={{ flex: 1, fontWeight: drawingMode ? 700 : 400, outline: drawingMode ? "2px solid #1A73E8" : undefined }} onClick={() => { setStylesTab("drawing"); setStyleSel(null); }}>
                      Drawing Styles
                    </button>
                  </div>
                  <div style={{ display: "grid", gap: 6, marginBottom: 8 }}>
                    <input type="text" value={styleName} maxLength={40} placeholder="New style name" aria-label="New style name" onChange={(e) => setStyleName(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
                    <div className="ap-prop-row">
                      <button type="button" className="ap-mini" disabled={!styleName.trim() || !canApplyStyle} title="Create a style from the selected frame or shape" onClick={createStyle}>
                        New from selection
                      </button>
                      <button type="button" className="ap-mini" disabled={!selectedCustom || !canApplyStyle} title="Overwrite the chosen custom style with the selection" onClick={updateStyle}>
                        Update
                      </button>
                      <button type="button" className="ap-mini" disabled={!selectedCustom} onClick={deleteStyle}>
                        Delete
                      </button>
                    </div>
                  </div>
                  <select value={styleFilter} aria-label="Filter styles" onChange={(e) => setStyleFilter(e.target.value)} style={{ width: "100%", marginBottom: 6 }}>
                    {STYLE_FILTERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: "flex", gap: 14, marginBottom: 8 }}>
                    <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={styleHier} onChange={(e) => setStyleHier(e.target.checked)} />
                      Hierarchical
                    </label>
                    <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={stylePreview} onChange={(e) => setStylePreview(e.target.checked)} />
                      Preview
                    </label>
                  </div>
                  <div style={{ display: "grid", gap: 6 }}>
                    {styleRows.map(({ item, level }) => (
                      <button
                        key={item.id}
                        type="button"
                        className="ap-mini"
                        title={canApplyStyle ? "Apply " + item.label : item.label}
                        onClick={() => applyStyle(item)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          width: "100%",
                          boxSizing: "border-box",
                          textAlign: "left",
                          marginLeft: level * 12,
                          maxWidth: "calc(100% - " + level * 12 + "px)",
                          outline: styleSel === item.id ? "2px solid #1A73E8" : undefined,
                          ...(stylePreview && !drawingMode ? presetPreview(item) : {}),
                        }}
                      >
                        {drawingMode && stylePreview ? (
                          <span aria-hidden="true" style={{ flex: "none", width: 20, height: 12, borderRadius: 3, background: item.fill ?? "#1A73E8", border: item.stroke ? Math.min(3, item.strokeWidth ?? 3) + "px solid " + item.stroke : "1px solid rgba(0,0,0,0.15)" }} />
                        ) : null}
                        <span>{item.label}</span>
                      </button>
                    ))}
                    {styleRows.length === 0 ? <p className="ap-hint">No styles match this filter.</p> : null}
                  </div>
                  <p className="ap-hint">
                    {canApplyStyle
                      ? "Click a style to apply it."
                      : drawingMode
                        ? "Select a shape on the slide first, then choose a style."
                        : "Click the title or text on the slide first, then choose a style."}
                  </p>
                </div>
              </section>
            ) : null}
            {panel === "gallery" ? (
              <section className="ap-dsec" aria-label="Gallery">
                <div className="ap-dsec-b">
                  <select
                    size={6}
                    value={themeId}
                    aria-label="Gallery themes"
                    onChange={(e) => {
                      setGalleryTheme(e.target.value);
                      setGalleryQuery("");
                    }}
                    style={{ width: "100%", marginBottom: 8 }}
                  >
                    {galleryThemes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({galleryPool.filter((i) => i.group === t.id).length})
                      </option>
                    ))}
                  </select>
                  {shownItems.some((i) => i.background) ? (
                    <label style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}>
                      <input type="checkbox" checked={galleryAllSlides} onChange={(e) => setGalleryAllSlides(e.target.checked)} />
                      Apply backgrounds to all slides
                    </label>
                  ) : null}
                  {shownItems.length === 0 ? (
                    <p className="ap-hint">{galleryQuery.trim() ? "Nothing matches this search." : customTheme ? "This theme is empty. Select a shape on the slide, then press Add shape." : "Nothing here yet."}</p>
                  ) : galleryView === "icons" ? (
                    <div className="ap-shgrid">
                      {shownItems.map((entry) => (
                        <button key={entry.id} type="button" className="ap-shbtn" title={(entry.background ? "Use " : "Insert ") + entry.label.toLowerCase()} aria-label={(entry.background ? "Use " : "Insert ") + entry.label.toLowerCase()} onClick={() => insertGallery(entry)}>
                          {galleryPreview(entry)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 4 }}>
                      {shownItems.map((entry) => (
                        <div key={entry.id} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                          <button type="button" className="ap-mini" onClick={() => insertGallery(entry)} style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, textAlign: "left" }}>
                            {galleryPreview(entry)}
                            <span>{entry.label}</span>
                          </button>
                          {customTheme ? (
                            <button type="button" className="ap-mini" aria-label={"Remove " + entry.label} title="Remove from theme" onClick={() => removeThemeItem(entry.id)}>
                              ×
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 6, margin: "10px 0 6px" }}>
                    <button type="button" className="ap-mini" aria-pressed={galleryView === "icons"} title="Icon view" onClick={() => setGalleryView("icons")} style={{ outline: galleryView === "icons" ? "2px solid #1A73E8" : undefined }}>
                      Icons
                    </button>
                    <button type="button" className="ap-mini" aria-pressed={galleryView === "list"} title="Detailed view" onClick={() => setGalleryView("list")} style={{ outline: galleryView === "list" ? "2px solid #1A73E8" : undefined }}>
                      Details
                    </button>
                    <input type="search" value={galleryQuery} placeholder="Search all themes" aria-label="Search the gallery" onChange={(e) => setGalleryQuery(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
                  </div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                    <input type="text" value={themeName} maxLength={40} placeholder="New theme name" aria-label="New theme name" onChange={(e) => setThemeName(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
                    <button type="button" className="ap-mini" disabled={!themeName.trim() || customThemes.length >= MAX_CUSTOM_THEMES} onClick={createTheme}>
                      New
                    </button>
                  </div>
                  <div className="ap-prop-row">
                    <button type="button" className="ap-mini" disabled={!customTheme || !selectedShape} title="Add the selected shape to this theme" onClick={addToTheme}>
                      Add shape
                    </button>
                    <button type="button" className="ap-mini" disabled={!customTheme} onClick={deleteTheme}>
                      Delete theme
                    </button>
                    <button type="button" className="ap-mini" onClick={() => fileRef.current?.click()}>
                      Add picture…
                    </button>
                  </div>
                  <p className="ap-hint">Click an item to add it to the slide.</p>
                </div>
              </section>
            ) : null}
            {panel === "shapes" ? (
              <section className="ap-dsec" aria-label="Shapes">
                <div className="ap-dsec-b">
                  {SHAPE_CATEGORIES.map((cat, ci) => (
                    <details key={cat.id} className="ap-shcat" open={ci < 2}>
                      <summary>{cat.label}</summary>
                      <div className="ap-shgrid">
                        {SHAPES.filter((def) => def.cat === cat.id).map((def) => (
                          <button
                            key={def.id}
                            type="button"
                            className="ap-shbtn"
                            title={`Insert ${def.label.toLowerCase()}`}
                            aria-label={`Insert ${def.label.toLowerCase()}`}
                            onClick={() => insertShape(def.id as ShapeKind)}
                          >
                            <svg viewBox="-8 -8 116 133" width="28" height="28" aria-hidden="true">
                              <ShapeGlyph kind={def.id as ShapeKind} fill="#107C41" preview />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </details>
                  ))}
                  <p className="ap-hint">Click a shape to add it to the slide.</p>
                </div>
              </section>
            ) : null}
            {panel === "master" ? (
              <section className="ap-dsec" aria-label="Master Slides">
                <div className="ap-dsec-b">
                  <h3 className="ap-nav-h">Used in This Presentation</h3>
                  <div className="ap-mgrid">
                    <MasterCard m={getTheme(deck.themeId)} current onPick={() => applyMaster(deck.themeId)} />
                  </div>
                  {recentMasters.length ? (
                    <>
                      <h3 className="ap-nav-h">Recently Used</h3>
                      <div className="ap-mgrid">
                        {recentMasters.map((id) => (
                          <MasterCard key={id} m={getTheme(id)} current={id === deck.themeId} onPick={() => applyMaster(id)} />
                        ))}
                      </div>
                    </>
                  ) : null}
                  <h3 className="ap-nav-h">Available for Use</h3>
                  {MASTER_GROUPS.map((group) => (
                    <div key={group}>
                      <p className="ap-hint">{group}</p>
                      <div className="ap-mgrid">
                        {MASTERS.filter((m) => (m.group ?? "Default") === group).map((m) => (
                          <MasterCard key={m.id} m={m} current={m.id === deck.themeId} onPick={() => applyMaster(m.id)} />
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="ap-hint">Click a design to apply it to every slide.</p>
                </div>
              </section>
            ) : null}
            {panel === "navigator" ? (
              <section className="ap-dsec" aria-label="Navigator">
                <div className="ap-dsec-b">
                  <input
                    className="ap-nav-search"
                    type="search"
                    placeholder="Search slides and objects"
                    aria-label="Search slides and objects"
                    value={navQuery}
                    onChange={(e) => setNavQuery(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                  <h3 className="ap-nav-h">Slides</h3>
                  {navSlides.length === 0 ? (
                    <p className="ap-hint">No matching slides.</p>
                  ) : (
                    <ul className="ap-nav-list">
                      {navSlides.map(({ index, label }) => {
                        const s = deck.slides[index];
                        const editing = renaming?.kind === "slide" && renaming.slideId === s.id;
                        return (
                          <li key={s.id} className="ap-nav-row">
                            {editing ? (
                              <NavRename initial={label} label={`Rename slide ${index + 1}`} onCommit={commitRename} onCancel={() => setRenaming(null)} />
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="ap-nav-item"
                                  aria-current={index === active}
                                  onClick={() => setIndex(index)}
                                  onDoubleClick={() => setRenaming({ kind: "slide", slideId: s.id })}
                                >
                                  <span className="ap-nav-n">{index + 1}</span>
                                  <span className="ap-nav-t">{label}</span>
                                </button>
                                <button
                                  type="button"
                                  className="ap-nav-edit"
                                  aria-label={`Rename ${label}`}
                                  title="Rename"
                                  onClick={() => setRenaming({ kind: "slide", slideId: s.id })}
                                >
                                  <Pencil size={13} />
                                </button>
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <h3 className="ap-nav-h">Objects on this slide</h3>
                  {navElements.length === 0 ? (
                    <p className="ap-hint">{slide.elements.length === 0 ? "No objects on this slide." : "No matching objects."}</p>
                  ) : (
                    <ul className="ap-nav-list">
                      {navElements.map((el) => {
                        const editing = renaming?.kind === "element" && renaming.elId === el.id;
                        return (
                          <li key={el.id} className="ap-nav-row">
                            {editing ? (
                              <NavRename initial={el.label} label={`Rename ${el.label}`} onCommit={commitRename} onCancel={() => setRenaming(null)} />
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="ap-nav-item"
                                  aria-current={el.id === selectedId}
                                  onClick={() => setSelectedId(el.id)}
                                  onDoubleClick={() => setRenaming({ kind: "element", slideId: slide.id, elId: el.id })}
                                >
                                  <span className="ap-nav-t">{el.label}</span>
                                </button>
                                <button
                                  type="button"
                                  className="ap-nav-edit"
                                  aria-label={`Rename ${el.label}`}
                                  title="Rename"
                                  onClick={() => setRenaming({ kind: "element", slideId: slide.id, elId: el.id })}
                                >
                                  <Pencil size={13} />
                                </button>
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            ) : null}
            {panel === "animation" ? (
              <section className="ap-dsec" aria-label="Animation">
                <div className="ap-dsec-b">
                  <h3 className="ap-nav-h">Add animation</h3>
                  <label className="ap-prop ap-prop-col">
                    <span>Object</span>
                    <select className="ap-sel" aria-label="Animation object" value={animTargetNow} onChange={(e) => setAnimTarget(e.target.value)}>
                      {animTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ap-prop ap-prop-col">
                    <span>Effect</span>
                    <select className="ap-sel" aria-label="Animation effect" value={animEffect} onChange={(e) => setAnimEffect(e.target.value as AnimationEffect)}>
                      <option value="appear">Appear</option>
                      <option value="fade">Fade in</option>
                      <option value="fly-in">Fly in</option>
                      <option value="zoom">Zoom in</option>
                    </select>
                  </label>
                  <label className="ap-prop ap-prop-col">
                    <span>Speed</span>
                    <select className="ap-sel" aria-label="Animation speed" value={animSpeed} onChange={(e) => setAnimSpeed(e.target.value as AnimationSpeed)}>
                      <option value="slow">Slow</option>
                      <option value="medium">Medium</option>
                      <option value="fast">Fast</option>
                    </select>
                  </label>
                  <div className="ap-prop-row">
                    <button type="button" className="ap-mini" onClick={() => edit((d) => addAnimation(d, active, { target: animTargetNow, effect: animEffect, speed: animSpeed }))}>
                      Add animation
                    </button>
                  </div>
                  <h3 className="ap-nav-h">Slide animations</h3>
                  {slideAnims.length === 0 ? (
                    <p style={{ fontSize: 12, color: "#40594a", margin: "4px 0" }}>No animations on this slide yet.</p>
                  ) : (
                    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                      {slideAnims.map((a, n) => (
                        <li key={a.id} style={{ border: "1px solid #cfe3d5", borderRadius: 6, padding: 6, display: "grid", gap: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {n + 1}. {animLabel(a.target)}
                            </span>
                            <button type="button" className="ap-dock-btn" aria-label="Move animation earlier" title="Move earlier" disabled={n === 0} onClick={() => edit((d) => moveAnimation(d, active, a.id, -1))}>
                              <ArrowUp size={14} />
                            </button>
                            <button type="button" className="ap-dock-btn" aria-label="Move animation later" title="Move later" disabled={n === slideAnims.length - 1} onClick={() => edit((d) => moveAnimation(d, active, a.id, 1))}>
                              <ArrowDown size={14} />
                            </button>
                            <button type="button" className="ap-dock-btn" aria-label="Remove animation" title="Remove animation" onClick={() => edit((d) => removeAnimation(d, active, a.id))}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div style={{ display: "flex", gap: 4 }}>
                            <select className="ap-sel" style={{ flex: 1, minWidth: 0 }} aria-label={"Effect for animation " + (n + 1)} value={a.effect} onChange={(e) => edit((d) => updateAnimation(d, active, a.id, { effect: e.target.value as AnimationEffect }))}>
                              <option value="appear">Appear</option>
                              <option value="fade">Fade in</option>
                              <option value="fly-in">Fly in</option>
                              <option value="zoom">Zoom in</option>
                            </select>
                            <select className="ap-sel" style={{ flex: 1, minWidth: 0 }} aria-label={"Speed for animation " + (n + 1)} value={a.speed} onChange={(e) => edit((d) => updateAnimation(d, active, a.id, { speed: e.target.value as AnimationSpeed }))}>
                              <option value="slow">Slow</option>
                              <option value="medium">Medium</option>
                              <option value="fast">Fast</option>
                            </select>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p style={{ fontSize: 12, color: "#40594a", margin: "8px 0 0" }}>Each click in Slide Show plays the next animation, in this order.</p>
                </div>
              </section>
            ) : null}
            {panel === "transition" ? (
              <section className="ap-dsec" aria-label="Slide Transition">
                <div className="ap-dsec-b">
                  <div aria-label="Transition effects" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, maxHeight: 300, overflowY: "auto", marginBottom: 10 }}>
                    {TRANSITIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="ap-mini"
                        aria-pressed={trNow.type === t.id}
                        title={t.label}
                        onClick={() => changeTransition({ type: t.id })}
                        style={{ display: "grid", justifyItems: "center", gap: 4, padding: "6px 2px", fontSize: 11, outline: trNow.type === t.id ? "2px solid #1A73E8" : undefined, background: trNow.type === t.id ? "#e8f0fe" : undefined }}
                      >
                        <span aria-hidden="true" style={{ position: "relative", display: "block", width: 44, height: 28, overflow: "hidden", borderRadius: 3, background: "#d5dbd7", border: "1px solid rgba(0,0,0,0.15)" }}>
                          <span style={{ position: "absolute", inset: 0, background: t.id === "none" ? "#fff" : "#1A73E8", ...transitionPreviewStyle(t.id) }} />
                        </span>
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                  <h3 className="ap-nav-h">Modify Transition</h3>
                  <label className="ap-prop">
                    <span>Variant</span>
                    <select aria-label="Transition variant" disabled={!trDef || trDef.variants.length === 0} value={trNow.variant ?? defaultVariant(trNow.type) ?? ""} onChange={(e) => changeTransition({ variant: e.target.value })}>
                      {(trDef?.variants ?? []).map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ap-prop">
                    <span>Duration</span>
                    <span>
                      <input
                        type="number"
                        min={0.1}
                        max={20}
                        step={0.1}
                        aria-label="Transition duration in seconds"
                        disabled={trNow.type === "none"}
                        value={trSeconds}
                        onChange={(e) => {
                          const n = parseFloat(e.target.value);
                          if (Number.isFinite(n)) changeTransition({ duration: n }, false);
                        }}
                        style={{ width: 80 }}
                      />{" "}
                      sec
                    </span>
                  </label>
                  <label className="ap-prop">
                    <span>Sound</span>
                    <select aria-label="Transition sound" value={trNow.sound ?? "none"} onChange={(e) => changeTransition(e.target.value === "none" ? { sound: undefined, loop: false } : { sound: e.target.value })}>
                      {SOUNDS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0 10px" }}>
                    <input type="checkbox" disabled={!trNow.sound} checked={trNow.loop === true} onChange={(e) => changeTransition({ loop: e.target.checked }, false)} />
                    Loop until next sound
                  </label>
                  <h3 className="ap-nav-h">Advance Slide</h3>
                  <label style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 4 }}>
                    <input type="radio" name="ap-advance" checked={trNow.advance !== "auto"} onChange={() => changeTransition({ advance: "click", after: undefined }, false)} />
                    On mouse click
                  </label>
                  <label style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 10 }}>
                    <input type="radio" name="ap-advance" checked={trNow.advance === "auto"} onChange={() => changeTransition({ advance: "auto", after: trNow.after ?? 3 }, false)} />
                    After
                    <input
                      type="number"
                      min={0.5}
                      max={600}
                      step={0.5}
                      aria-label="Seconds before the next slide"
                      disabled={trNow.advance !== "auto"}
                      value={trNow.after ?? 3}
                      onChange={(e) => {
                        const n = parseFloat(e.target.value);
                        if (Number.isFinite(n)) changeTransition({ advance: "auto", after: n }, false);
                      }}
                      style={{ width: 80 }}
                    />
                    sec
                  </label>
                  <div className="ap-prop-row">
                    <button type="button" className="ap-mini" onClick={() => edit((d) => setAllTransitions(d, trNow))}>
                      Apply Transition to All Slides
                    </button>
                  </div>
                  <div className="ap-prop-row" style={{ alignItems: "center", marginTop: 8 }}>
                    <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="checkbox" checked={autoPreview} onChange={(e) => setAutoPreview(e.target.checked)} />
                      Automatic Preview
                    </label>
                    <button type="button" className="ap-mini" disabled={trNow.type === "none" && !trNow.sound} onClick={() => playPreview(trNow)}>
                      Play
                    </button>
                  </div>
                  <p className="ap-hint">Automatic advance does not run on the last slide.</p>
                </div>
              </section>
            ) : null}
            </div>
            <div className="ap-rail" role="tablist" aria-orientation="vertical" aria-label="Side panel tabs">
              {readyPanels().map((p) => (
                <button
                  key={p.id}
                  id={"ap-rail-" + p.id}
                  type="button"
                  role="tab"
                  className="ap-rail-btn"
                  aria-selected={p.id === panel}
                  aria-label={p.label}
                  title={p.label}
                  tabIndex={p.id === panel ? 0 : -1}
                  onClick={() => setPanel(p.id)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const to = nextPanel(panel, e.key === "ArrowDown" ? 1 : -1);
                      setPanel(to);
                      document.getElementById("ap-rail-" + to)?.focus();
                    }
                  }}
                >
                  {PANEL_ICONS[p.id]}
                </button>
              ))}
            </div>
          </aside>
        ) : (
          <button type="button" className="ap-dock-tab" onClick={() => setDockOpen(true)} aria-label="Show side panel" title="Show side panel">
            <ChevronsLeft size={16} />
          </button>
        )}
      </div>

      <footer className="ap-status">
        <div className="ap-zoom">
          <button
            type="button"
            className="ap-dock-btn"
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 100) / 100))}
          >
            −
          </button>
          <input
            type="range"
            aria-label="Zoom"
            min={50}
            max={300}
            step={5}
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
          />
          <button
            type="button"
            className="ap-dock-btn"
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.1) * 100) / 100))}
          >
            +
          </button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" className="ap-zoom-fit" title="Fit slide to window" onClick={() => setZoom(1)}>
            Fit
          </button>
        </div>
        <span>
          Slide {active + 1} of {count} · {theme.name}{exportMsg ? " · " + exportMsg : ""}
        </span>
        <span>
          {saveError
            ? "Could not save on this device"
            : pending
              ? "Saving…"
              : deck === initialDeck
                ? "Changes save automatically on this device"
                : "Saved on this device"}
        </span>
      </footer>

      {printing ? (
        <div className="ap-print">
          {deck.slides.map((s, n) => (
            <div key={s.id} className="ap-page">
              <SlideView slide={s} theme={theme} size={size} footer={footerLabels(deck.footer, n)} />
            </div>
          ))}
        </div>
      ) : null}
      {show !== null ? <SlideShow deck={deck} start={Math.min(show, count - 1)} onClose={closeShow} /> : null}
      <input
        ref={openRef}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Open presentation file"
        onChange={(e) => {
          openFromFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {fileDialog === "recent" ? (
        <FileDialog title="Recent presentations" onClose={closeFileDialog}>
          {recent === null ? (
            <p>Loading…</p>
          ) : recent.length === 0 ? (
            <p>No saved presentations yet.</p>
          ) : (
            <ul className="ap-fd-list">
              {recent.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="ap-menu-item"
                    disabled={item.id === deck.id}
                    onClick={() => {
                      setFileDialog(null);
                      void switchTo(item.deck);
                    }}
                  >
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</span>
                    <span style={{ fontSize: 12, opacity: 0.7 }}>
                      {item.deck.slides.length} slides · {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </FileDialog>
      ) : null}
      {fileDialog === "properties" ? (
        <FileDialog title="Properties" onClose={closeFileDialog}>
          <dl className="ap-fd-dl">
            <dt>Name</dt>
            <dd>{deck.name}</dd>
            <dt>Slides</dt>
            <dd>{deckStats(deck).slides}</dd>
            <dt>Objects</dt>
            <dd>{deckStats(deck).objects}</dd>
            <dt>Words</dt>
            <dd>{deckStats(deck).words}</dd>
            <dt>Size</dt>
            <dd>
              {size.inchW} × {size.inchH} in
            </dd>
            <dt>Master slide</dt>
            <dd>{theme.name}</dd>
            <dt>Status</dt>
            <dd>{saveError ? "Not saved" : pending ? "Saving…" : "Saved on this device"}</dd>
          </dl>
        </FileDialog>
      ) : null}
      {findMode ? (
        <FindDialog
          deck={deck}
          replaceMode={findMode === "replace"}
          find={findText}
          repl={replText}
          matchCase={matchCase}
          onFind={setFindText}
          onRepl={setReplText}
          onCase={setMatchCase}
          onGo={goToHit}
          onReplaceHit={replaceHit}
          onReplaceAll={replaceAll}
          onClose={closeFind}
        />
      ) : null}
    </div>
  );
}
