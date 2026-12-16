import { normalizeHex } from "./present-colors.mjs";

export const ROLES = ["title", "body"];
export const EXTRA_SUFFIXES = ["Strike", "Shadow", "Spacing", "Script", "Line", "Gap", "Indent", "VAlign", "Dir", "Fill", "List"];
export const EXTRA_KEYS = ROLES.flatMap((role) => EXTRA_SUFFIXES.map((suffix) => role + suffix));

export const SPACING_OPTIONS = [
  { id: "tight", label: "Condensed", em: -0.03 },
  { id: "wide", label: "Expanded", em: 0.06 },
  { id: "loose", label: "Loose", em: 0.12 },
];
export const LINE_OPTIONS = [
  { id: "1", label: "Single", value: 1 },
  { id: "1.15", label: "1.15 lines", value: 1.15 },
  { id: "1.5", label: "1.5 lines", value: 1.5 },
  { id: "2", label: "Double", value: 2 },
];
export const GAP_OPTIONS = ["0", "8", "16", "24", "32"];
export const INDENT_OPTIONS = ["16", "32", "48", "72"];

const BASE_KEYS = {
  title: ["titleFont", "titleSize", "titleColor", "titleAlign", "titleBold", "titleItalic", "titleUnderline"],
  body: ["bodyFont", "bodySize", "textColor", "bodyAlign", "bodyBold", "bodyItalic", "bodyUnderline"],
};

function suffixOf(key) {
  return key.startsWith("title") ? key.slice(5) : key.startsWith("body") ? key.slice(4) : "";
}

export function validExtra(key, value) {
  if (!EXTRA_KEYS.includes(key)) return null;
  switch (suffixOf(key)) {
    case "Strike":
      return value === "strike" ? value : null;
    case "Shadow":
      return value === "shadow" ? value : null;
    case "Spacing":
      return SPACING_OPTIONS.some((o) => o.id === value) ? value : null;
    case "Script":
      return value === "super" || value === "sub" ? value : null;
    case "Line":
      return LINE_OPTIONS.some((o) => o.id === value) ? value : null;
    case "Gap":
      return GAP_OPTIONS.includes(value) ? value : null;
    case "Indent":
      return INDENT_OPTIONS.includes(value) ? value : null;
    case "VAlign":
      return value === "middle" || value === "bottom" ? value : null;
    case "Dir":
      return value === "rtl" ? value : null;
    case "Fill":
      return normalizeHex(value);
    case "List":
      return value === "none" || value === "number" ? value : null;
    default:
      return null;
  }
}

const CLEAR_WORDS = {
  Strike: "normal",
  Shadow: "normal",
  Spacing: "normal",
  Script: "normal",
  Line: "default",
  Gap: "default",
  Indent: "default",
  VAlign: "top",
  Dir: "ltr",
  Fill: "none",
  List: "bullet",
};

export function isExtraClear(key, value) {
  if (value === null || value === undefined || value === "") return true;
  return CLEAR_WORDS[suffixOf(key)] === value;
}

export function clearRolePatch(role) {
  const keys = (BASE_KEYS[role] ?? []).concat(EXTRA_SUFFIXES.map((s) => role + s));
  return Object.fromEntries(keys.map((k) => [k, null]));
}

export function resolveExtra(style, role) {
  const get = (suffix) => validExtra(role + suffix, style?.[role + suffix]);
  const spacing = SPACING_OPTIONS.find((o) => o.id === get("Spacing"));
  const line = LINE_OPTIONS.find((o) => o.id === get("Line"));
  const gap = get("Gap");
  const indent = get("Indent");
  return {
    strike: get("Strike") === "strike",
    shadow: get("Shadow") === "shadow",
    spacing: spacing ? spacing.em : null,
    script: get("Script"),
    line: line ? line.value : null,
    gap: gap === null ? null : Number(gap),
    indent: indent === null ? null : Number(indent),
    valign: get("VAlign"),
    dir: get("Dir"),
    fill: get("Fill"),
    list: get("List"),
  };
}

export function extraCss(ext, underline = false) {
  const css = {};
  if (!ext) return css;
  if (ext.spacing !== null) css.letterSpacing = ext.spacing + "em";
  if (ext.line !== null) css.lineHeight = ext.line;
  if (ext.strike) css.textDecoration = underline ? "underline line-through" : "line-through";
  if (ext.shadow) css.textShadow = "0.06em 0.06em 0.12em rgba(0,0,0,0.45)";
  if (ext.script) css.fontVariantPosition = ext.script === "super" ? "super" : "sub";
  if (ext.dir) {
    css.direction = ext.dir;
    css.unicodeBidi = "embed";
  }
  if (ext.fill) css.backgroundColor = ext.fill;
  return css;
}

export function justifyFor(valign) {
  return valign === "middle" ? "center" : valign === "bottom" ? "flex-end" : undefined;
}

export function pxToCqw(px) {
  return (px / 12.8).toFixed(2) + "cqw";
}
