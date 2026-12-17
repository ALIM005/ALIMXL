"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Database, FilePlus2, FileSpreadsheet, FileText, Globe, PenTool, Presentation } from "lucide-react";

export interface NewDocumentItem {
  label: string;
  color: string;
  path: string | null;
  icon: ReactNode;
}

export const NEW_DOCUMENT_ITEMS: NewDocumentItem[] = [
  { label: "Text Document", color: "#1687E8", path: "/write?new=1", icon: <FileText size={16} /> },
  { label: "Spreadsheet", color: "#159447", path: "/", icon: <FileSpreadsheet size={16} /> },
  { label: "Presentation", color: "#F07826", path: "/present?new=1", icon: <Presentation size={16} /> },
  { label: "Drawing", color: "#DFA600", path: null, icon: <PenTool size={16} /> },
  { label: "Formula", color: "#E74747", path: null, icon: <FileText size={16} /> },
  { label: "Database", color: "#B53FD1", path: null, icon: <Database size={16} /> },
  { label: "HTML Document", color: "#079BC6", path: null, icon: <Globe size={16} /> },
  { label: "XML Form Document", color: "#1595CF", path: null, icon: <FileText size={16} /> },
  { label: "Labels", color: "#1687E8", path: null, icon: <FileText size={16} /> },
  { label: "Business Cards", color: "#1687E8", path: null, icon: <FileText size={16} /> },
  { label: "Master Document", color: "#505050", path: null, icon: <FileText size={16} /> },
];

export function openInNewWindow(path: string): boolean {
  const features = "popup=yes,left=0,top=0,width=" + window.screen.availWidth + ",height=" + window.screen.availHeight;
  return window.open(path, "_blank", features) !== null;
}

const CSS = `
.ndm-pop{position:fixed;z-index:1000;min-width:240px;padding:6px 0;background:#fff;border:1px solid #D2D0CE;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.2)}
.ndm-item{display:flex;align-items:center;gap:10px;width:100%;padding:7px 14px;border:0;background:transparent;color:#1B1450;font-size:13px;text-align:left;cursor:pointer}
.ndm-item:hover{background:#E9F4EC}
.ndm-sep{margin:5px 0;border:0;border-top:1px solid #E1DFDD}
`;

export default function NewDocumentMenu({
  mainPath,
  className,
  onNotice,
}: {
  mainPath: string;
  className?: string;
  onNotice: (message: string) => void;
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popRef.current?.contains(target) || wrapRef.current?.contains(target)) return;
      setPos(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPos(null);
    };
    const close = () => setPos(null);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  const go = (path: string | null, label: string) => {
    if (!path) {
      onNotice(label + " is not available in ALIMXL yet");
      return;
    }
    if (!openInNewWindow(path)) onNotice("Allow pop-ups for this site to open a new window");
  };

  return (
    <span ref={wrapRef} style={{ display: "inline-flex", alignItems: "stretch" }}>
      <button
        type="button"
        className={className}
        style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
        title="New (opens a new window)"
        onClick={() => go(mainPath, "New")}
      >
        <FilePlus2 size={16} /> New
      </button>
      <button
        type="button"
        className={className}
        style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, marginLeft: -1, paddingInline: 8 }}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        aria-label="New document types"
        title="New document types"
        onClick={() => {
          const r = wrapRef.current?.getBoundingClientRect();
          setPos((v) => (v ? null : r ? { left: Math.max(8, Math.min(r.left, window.innerWidth - 260)), top: r.bottom + 6 } : { left: 8, top: 80 }));
        }}
      >
        <ChevronDown size={14} />
      </button>
      {pos
        ? createPortal(
            <div ref={popRef} role="menu" aria-label="New" className="ndm-pop" style={{ left: pos.left, top: pos.top }}>
              <style>{CSS}</style>
              {NEW_DOCUMENT_ITEMS.map((it) => (
                <button
                  key={it.label}
                  type="button"
                  role="menuitem"
                  className="ndm-item"
                  onClick={() => {
                    setPos(null);
                    go(it.path, it.label);
                  }}
                >
                  <span aria-hidden="true" style={{ display: "inline-flex", color: it.color }}>
                    {it.icon}
                  </span>
                  <span>{it.label}</span>
                </button>
              ))}
              <hr className="ndm-sep" />
              <button
                type="button"
                role="menuitem"
                className="ndm-item"
                onClick={() => {
                  setPos(null);
                  go(null, "Templates");
                }}
              >
                <span aria-hidden="true" style={{ display: "inline-flex", color: "#697586" }}>
                  <FileText size={16} />
                </span>
                <span>Templates...</span>
              </button>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
