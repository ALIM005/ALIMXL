"use client";

import type { CSSProperties } from "react";
import { resolveTextStyle } from "../lib/present-style.mjs";
import type { TextStyle } from "../lib/present-style.mjs";
import { extraCss, justifyFor, pxToCqw } from "../lib/present-text-extra.mjs";
import { slideBackgroundStyle } from "../lib/present-slide-bg.mjs";
import { MASTER_LEVELS } from "../lib/present-master-view.mjs";
import type { Footer } from "../lib/present-master-view.mjs";
import type { SlideSize, Theme } from "../lib/present-model.mjs";

type Role = "title" | "body";

const AREA_COLOR = "rgba(130,130,130,0.8)";

function area(left: number, top: number, width: number, height: number, picked: boolean): CSSProperties {
  return {
    position: "absolute",
    left: left + "%",
    top: top + "%",
    width: width + "%",
    height: height + "%",
    boxSizing: "border-box",
    border: "0.15cqw dashed " + AREA_COLOR,
    overflow: "hidden",
    cursor: "pointer",
    ...(picked ? { outline: "0.3cqw solid #1A73E8", outlineOffset: "-0.15cqw" } : {}),
  };
}

const HINT: CSSProperties = { position: "absolute", right: "0.8cqw", bottom: "0.4cqw", fontSize: "1.6cqw", color: AREA_COLOR, pointerEvents: "none", whiteSpace: "nowrap" };

export function MasterCanvas({
  theme,
  size,
  masterStyle,
  footer,
  active,
  onRole,
  onFooter,
  compact = false,
}: {
  theme: Theme;
  size: SlideSize;
  masterStyle?: TextStyle;
  footer?: Footer;
  active: Role | null;
  onRole: (role: Role | null) => void;
  onFooter?: (patch: Partial<Footer>) => void;
  compact?: boolean;
}) {
  const rs = resolveTextStyle({ textStyle: masterStyle }, theme);
  const title = rs.ext.title;
  const body = rs.ext.body;
  const pick = (role: Role) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onRole(role);
  };
  const titleCss: CSSProperties = {
    fontSize: (3.8 * rs.titleScale).toFixed(2) + "cqw",
    ...(rs.titleFont ? { fontFamily: rs.titleFont } : {}),
    fontWeight: rs.titleBold === false ? 400 : 800,
    ...(rs.titleItalic ? { fontStyle: "italic" as const } : {}),
    ...(rs.titleUnderline ? { textDecoration: "underline" as const } : {}),
    lineHeight: 1.15,
    color: rs.titleColor,
    textAlign: rs.titleAlign ?? "center",
    width: "100%",
    ...extraCss(title, rs.titleUnderline === true),
  };
  const bodyCss: CSSProperties = {
    ...(rs.bodyFont ? { fontFamily: rs.bodyFont } : {}),
    lineHeight: 1.3,
    color: rs.textColor,
    ...(rs.bodyBold ? { fontWeight: 700 } : {}),
    ...(rs.bodyItalic ? { fontStyle: "italic" as const } : {}),
    ...(rs.bodyUnderline ? { textDecoration: "underline" as const } : {}),
    textAlign: rs.bodyAlign ?? "left",
    width: "100%",
    ...extraCss(body, rs.bodyUnderline === true),
  };
  const small: CSSProperties = { fontSize: "1.9cqw", color: rs.textColor, fontFamily: rs.bodyFont ?? undefined, width: "100%", boxSizing: "border-box", border: 0, background: "transparent", padding: "0.3cqw 0.5cqw" };
  const marker = (kind: "bullet" | "dash", i: number) => (body.list === "none" ? "" : body.list === "number" ? i + 1 + "." : kind === "dash" ? "–" : "•");

  return (
    <div
      className="ap-slide"
      style={{ ...slideBackgroundStyle(theme, size, { layout: "content" }), aspectRatio: size.w + " / " + size.h }}
      onPointerDown={() => onRole(null)}
      aria-label="Master slide"
    >
      <div role="button" tabIndex={0} aria-label="Title area" aria-pressed={active === "title"} style={{ ...area(5, 4, 90, 16, active === "title"), display: "flex", alignItems: "center", justifyContent: "center", ...(title.valign ? { alignItems: justifyFor(title.valign) } : {}) }} onPointerDown={pick("title")} onKeyDown={(e) => (e.key === "Enter" ? onRole("title") : undefined)}>
        <div style={titleCss}>Click to edit the title text format</div>
        <span style={HINT}>Title Area for AutoLayouts</span>
      </div>
      <div role="button" tabIndex={0} aria-label="Outline area" aria-pressed={active === "body"} style={{ ...area(5, 22, 90, 62, active === "body"), display: "flex", flexDirection: "column", justifyContent: justifyFor(body.valign) ?? "flex-start", padding: "0.8cqw 1cqw", ...(body.fill ? { backgroundColor: body.fill } : {}) }} onPointerDown={pick("body")} onKeyDown={(e) => (e.key === "Enter" ? onRole("body") : undefined)}>
        {MASTER_LEVELS.map((level, i) => (
          <div
            key={level.text}
            style={{
              ...bodyCss,
              fontSize: (2.6 * rs.bodyScale * level.scale).toFixed(2) + "cqw",
              display: "flex",
              gap: "1cqw",
              justifyContent: bodyCss.textAlign === "center" ? "center" : bodyCss.textAlign === "right" ? "flex-end" : "flex-start",
              marginLeft: (i * 2.4 + (body.indent !== null ? Number(pxToCqw(body.indent).replace("cqw", "")) : 0)).toFixed(2) + "cqw",
              marginBottom: body.gap !== null ? pxToCqw(body.gap) : "0.5cqw",
            }}
          >
            <span style={{ flex: "none", color: theme.accent }}>{marker(level.marker, i)}</span>
            <span>{level.text}</span>
          </div>
        ))}
        <span style={HINT}>Object Area for AutoLayouts</span>
      </div>
      <div style={area(5, 88, 24, 7, false)} onPointerDown={(e) => e.stopPropagation()}>
        {compact ? <span style={{ ...small, display: "block" }}>{footer?.date ?? "<date/time>"}</span> : <input type="text" maxLength={40} value={footer?.date ?? ""} placeholder="<date/time>" aria-label="Footer date" onChange={(e) => onFooter?.({ date: e.target.value })} style={{ ...small, textAlign: "left" }} />}
        <span style={{ ...HINT, fontSize: "1.3cqw" }}>Date Area</span>
      </div>
      <div style={area(33, 88, 34, 7, false)} onPointerDown={(e) => e.stopPropagation()}>
        {compact ? <span style={{ ...small, display: "block", textAlign: "center" }}>{footer?.text ?? "<footer>"}</span> : <input type="text" maxLength={80} value={footer?.text ?? ""} placeholder="<footer>" aria-label="Footer text" onChange={(e) => onFooter?.({ text: e.target.value })} style={{ ...small, textAlign: "center" }} />}
        <span style={{ ...HINT, fontSize: "1.3cqw" }}>Footer Area</span>
      </div>
      <div style={area(71, 88, 24, 7, false)} onPointerDown={(e) => e.stopPropagation()}>
        {compact ? (
          <span style={{ ...small, display: "block", textAlign: "right" }}>{"<number>"}</span>
        ) : (
          <button type="button" aria-pressed={footer?.number === true} title="Show the slide number on every slide" onClick={() => onFooter?.({ number: footer?.number !== true })} style={{ ...small, textAlign: "right", cursor: "pointer", opacity: footer?.number ? 1 : 0.45 }}>
            {"<number>"}
          </button>
        )}
        <span style={{ ...HINT, fontSize: "1.3cqw" }}>Slide Number Area</span>
      </div>
    </div>
  );
}
