"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { Crown, Download } from "lucide-react";
import AiAssistant from "./AiAssistant";

export interface HeaderMenuItem {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  dividerBefore?: boolean;
  onClick: () => void;
}

export interface HeaderMenu {
  title: string;
  items: HeaderMenuItem[];
}

interface AppHeaderProps {
  brand: string;
  docName: string;
  docLabel: string;
  onRename: (value: string) => void;
  menus: HeaderMenu[];
  exportItems: HeaderMenuItem[];
}

const BLACK = { color: "#000000", WebkitTextFillColor: "#000000" } as const;
const GREY = { color: "#605E5C", WebkitTextFillColor: "#605E5C" } as const;

function MenuRow({ item, onDone }: { item: HeaderMenuItem; onDone: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={item.disabled}
      className="flex w-full items-center justify-between gap-6 px-4 py-1.5 text-left text-[13px] hover:bg-[#F3F2F1] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
      style={BLACK}
      onClick={() => {
        onDone();
        item.onClick();
      }}
    >
      <span className="whitespace-nowrap">{item.label}</span>
      {item.shortcut ? (
        <span className="text-[12px]" style={GREY}>
          {item.shortcut}
        </span>
      ) : null}
    </button>
  );
}

export default function AppHeader({ brand, docName, docLabel, onRename, menus, exportItems }: AppHeaderProps) {
  const [active, setActive] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (active === null && !exportOpen) return;
    const onDown = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setActive(null);
        setExportOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActive(null);
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [active, exportOpen]);

  const close = () => {
    setActive(null);
    setExportOpen(false);
  };

  return (
    <nav
      ref={barRef}
      aria-label="Application menu"
      className="relative z-50 flex shrink-0 flex-wrap items-center border-b-2 border-[#E3A200] bg-linear-to-b from-[#016200] to-[#013706] text-[13px] text-[#F8D150] shadow-md select-none"
    >
      <div className="mr-2 flex items-center gap-2 px-4">
        <Image src="/icons/icon-192.png" alt="ALIMXL" width={192} height={192} className="h-8 w-auto drop-shadow-sm" priority unoptimized />
      </div>

      <Link
        href="/"
        className="relative isolate mr-2 overflow-hidden rounded-md border border-[#D2D0CE] bg-transparent px-3 py-1.5 text-xs font-semibold no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#107C41]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rotate-45"
          style={{
            background: "linear-gradient(135deg, #016200 0%, #013706 100%)",
            border: "1px solid rgba(21, 128, 61, 0.45)",
            boxShadow: "inset 0 0 5px rgba(255, 255, 255, 0.8), 0 0 4px rgba(34, 197, 94, 0.2)",
            opacity: 0.65,
          }}
        />
        <span className="relative z-10 font-bold text-white">Home</span>
      </Link>

      <span className="mr-3 text-xs font-black tracking-wide text-[#F8D150]">{brand}</span>

      {menus.map((menu, index) => {
        const isActive = active === index;
        return (
          <div
            key={menu.title}
            className="relative"
            onMouseEnter={() => {
              if (active !== null) setActive(index);
            }}
          >
            <button
              type="button"
              className={`flex items-center gap-1 px-3 py-1.5 outline-none transition-colors ${isActive ? "bg-[#E3A200] text-[#013706]" : "hover:bg-[#E3A200]/25"}`}
              onClick={() => {
                setExportOpen(false);
                setActive(isActive ? null : index);
              }}
              aria-haspopup="true"
              aria-expanded={isActive}
            >
              {menu.title}
            </button>
            {isActive ? (
              <div
                role="menu"
                className="absolute left-0 top-full z-[1000] m-0 min-w-64 overflow-hidden rounded-b-xl border border-[#D2D0CE] bg-white py-1 shadow-[0_14px_34px_rgba(0,0,0,0.18)]"
              >
                {menu.items.map((item) => (
                  <Fragment key={item.label}>
                    {item.dividerBefore ? <div role="separator" className="my-1 border-t border-[#E1DFDD]" /> : null}
                    <MenuRow item={item} onDone={close} />
                  </Fragment>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}

      <div className="ml-auto flex items-center gap-2 px-3">
        <a
          href="https://smartfamilyitsolutionsworld.com/"
          target="_blank"
          rel="noopener noreferrer"
          title="Visit Smart Family IT Solutions World (opens in a new tab)"
          className="hidden min-w-0 shrink items-center gap-2 whitespace-nowrap rounded-lg border border-[#C8C6C4] bg-transparent px-2.5 py-1 text-[11px] font-black text-white no-underline shadow-sm md:flex"
        >
          <Crown size={16} className="shrink-0 text-amber-500" />
          <span className="truncate">SMART FAMILY IT SOLUTIONS WORLD</span>
        </a>

        <input
          key={docName}
          defaultValue={docName}
          maxLength={120}
          aria-label={docLabel}
          className="h-7 w-44 rounded-md border border-[#C8C6C4] bg-white px-3 text-center text-sm font-bold outline-none shadow-inner transition-all focus:border-[#106EBE] focus:ring-2 focus:ring-[#106EBE]/15"
          style={{ color: "#6B21A8", WebkitTextFillColor: "#6B21A8" }}
          onBlur={(e) => {
            if (e.target.value.trim() === "") e.target.value = docName;
            else onRename(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />

        <AiAssistant />

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setActive(null);
              setExportOpen((open) => !open);
            }}
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            title="Export presentation"
            className="flex h-7 items-center gap-1.5 rounded-md bg-[#107C41] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0B6A37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Download size={14} aria-hidden="true" />
            Export
          </button>
          {exportOpen ? (
            <div role="menu" className="absolute right-0 top-full z-[1000] mt-1 w-56 overflow-hidden rounded-md border border-[#C8C6C4] bg-white py-1 shadow-lg">
              {exportItems.map((item) => (
                <MenuRow key={item.label} item={item} onDone={close} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
