import test from "node:test";
import assert from "node:assert/strict";
import { EN, BN, createT, normalizeLang, LANGS } from "../lib/creative/i18n/strings.mjs";
import { COMMANDS } from "../lib/creative/ui/commands-spec.mjs";
import { MENUS } from "../lib/creative/ui/menus.mjs";
import { PANELS } from "../lib/creative/ui/panels.mjs";
import { TOOLS } from "../lib/creative/ui/tool-registry.mjs";
import { PRINT_TEMPLATES } from "../lib/creative/creative-templates.mjs";

const vars = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

test("every English string has a Bangla string (no half-translated interface)", () => {
  const missing = Object.keys(EN).filter((k) => !BN[k] || !String(BN[k]).trim());
  assert.deepEqual(missing, []);
});
test("Bangla table has no orphan keys", () => {
  assert.deepEqual(Object.keys(BN).filter((k) => !(k in EN)), []);
});
test("placeholders match in both languages", () => {
  for (const k of Object.keys(EN)) assert.equal(vars(BN[k]), vars(EN[k]), k);
});
test("every registry item is covered", () => {
  for (const c of COMMANDS) assert.ok(EN[`cmd.${c.id}`] && BN[`cmd.${c.id}`], c.id);
  for (const m of MENUS) assert.ok(BN[`menu.${m.id}`], m.id);
  for (const p of PANELS) assert.ok(BN[`panel.${p.id}`], p.id);
  for (const t of TOOLS) assert.ok(BN[`tool.${t.id}`], t.id);
  for (const t of PRINT_TEMPLATES) assert.ok(BN[`tpl.${t.id}`] && !EN[`tpl.${t.id}`].includes("/"), t.id);
});
test("Bangla text really is Bangla (unless it is a symbol or code)", () => {
  const allowed = new Set(["prop.x", "prop.y", "cmd.file.exportSvg", "cmd.file.exportPng", "cmd.file.exportPdf", "cmd.edit.redo2", "cmd.help.about", "panel.templates", "ui.suite", "tpl.id-card", "tpl.cash-memo-a5", "tpl.cash-memo-a6", "tpl.letterhead-a4", "tpl.flyer-a5", "tpl.flyer-a4", "tpl.flyer-dl", "tpl.poster-a3", "tpl.poster-a2", "dlg.open", "about.title"]);
  for (const [k, v] of Object.entries(BN)) if (!allowed.has(k)) assert.match(v, /[\u0980-\u09FF]/, k);
});
test("createT: language switch, variables, fallback", () => {
  const en = createT("en"), bn = createT("bn");
  assert.equal(en("menu.file"), "File"); assert.equal(bn("menu.file"), "ফাইল");
  assert.equal(en("ui.nObjects", { n: 3 }), "3 objects"); assert.equal(bn("ui.nObjects", { n: 3 }), "3টি অবজেক্ট");
  assert.equal(en("no.such.key"), "no.such.key");
  assert.equal(normalizeLang("fr"), "en"); assert.equal(normalizeLang("bn"), "bn");
  assert.deepEqual(LANGS.map((l) => l.id), ["en", "bn"]);
});
