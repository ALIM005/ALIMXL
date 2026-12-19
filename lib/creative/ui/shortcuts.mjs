// ALIMXL Creative - Floor 4 (Interface): keyboard shortcut helpers. Pure; no DOM.
const NAMES = { " ": "Space", escape: "Esc", delete: "Delete", backspace: "Backspace", enter: "Enter", "+": "Plus", "=": "Plus", "-": "Minus", _: "Minus", "}": "]", "{": "[" };
export function shortcutOf(e) {
  const k = String(e.key || "");
  const main = NAMES[k.toLowerCase()] || (k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1));
  const parts = [];
  if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  // Plus/Minus need Shift on many keyboards, so Shift is not part of their identity.
  if (e.shiftKey && main !== "Plus" && main !== "Minus") parts.push("Shift");
  parts.push(main);
  return parts.join("+");
}
export const normalizeShortcut = (s) => String(s || "").split("+").map((p) => p.trim()).filter(Boolean).join("+").toLowerCase();
export function buildShortcutMap(items) {
  const map = new Map();
  for (const it of items) if (it.shortcut) map.set(normalizeShortcut(it.shortcut), it.id);
  return map;
}
