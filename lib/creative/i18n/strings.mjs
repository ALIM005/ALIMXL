// ALIMXL Creative - interface language. English is the main language; Bangla is a switch (top bar > language menu).
// Whole interface switches together, never half and half. tests/creative-i18n.test.mjs FAILS if any string has no Bangla,
// so a new menu item, tool, panel or template cannot ship half-translated.
import { COMMANDS } from "../ui/commands-spec.mjs";
import { MENUS } from "../ui/menus.mjs";
import { PANELS } from "../ui/panels.mjs";
import { TOOLS } from "../ui/tool-registry.mjs";
import { PRINT_TEMPLATES } from "../creative-templates.mjs";
import { DEFAULT_SWATCHES } from "../core/color.mjs";
import { PRINT_LAYER_NAMES } from "../creative-model.mjs";
import { FLOORS } from "../core/features.mjs";

export const LANGS = Object.freeze([{ id: "en", label: "English" }, { id: "bn", label: "বাংলা" }]);
export const STORAGE_KEY = "alimxl-creative-lang";

// ---- Bangla for registry items (keyed by id) ----
const BN_REG = {
  "menu.file": "ফাইল", "menu.edit": "এডিট", "menu.object": "অবজেক্ট", "menu.type": "টাইপ", "menu.select": "সিলেক্ট", "menu.effect": "ইফেক্ট", "menu.view": "ভিউ", "menu.window": "উইন্ডো", "menu.help": "সাহায্য",
  "cmd.file.new": "নতুন ডকুমেন্ট...", "cmd.file.open": "খুলুন...", "cmd.file.save": "সেভ করুন", "cmd.file.saveAs": "অন্য নামে সেভ...", "cmd.file.place": "ছবি যুক্ত করুন...",
  "cmd.file.exportSvg": "SVG এক্সপোর্ট (ব্লিড ও ক্রপ মার্কসহ)", "cmd.file.exportPng": "PNG এক্সপোর্ট (৩০০ ডিপিআই)", "cmd.file.exportPdf": "প্রিন্ট PDF এক্সপোর্ট", "cmd.file.print": "প্রিন্ট...",
  "cmd.edit.undo": "আনডু", "cmd.edit.redo": "রিডু", "cmd.edit.redo2": "রিডু (Ctrl+Y)", "cmd.edit.cut": "কাট", "cmd.edit.copy": "কপি", "cmd.edit.paste": "পেস্ট", "cmd.edit.pasteInPlace": "একই জায়গায় পেস্ট",
  "cmd.edit.duplicate": "ডুপ্লিকেট", "cmd.edit.delete": "ডিলিট", "cmd.edit.selectAll": "সব সিলেক্ট", "cmd.edit.deselect": "সিলেক্ট বাতিল", "cmd.edit.prefs": "পছন্দসমূহ...",
  "cmd.object.group": "গ্রুপ", "cmd.object.ungroup": "আনগ্রুপ", "cmd.object.front": "সবার সামনে আনুন", "cmd.object.forward": "এক ধাপ সামনে", "cmd.object.backward": "এক ধাপ পিছনে", "cmd.object.back": "সবার পিছনে পাঠান",
  "cmd.object.lock": "লক", "cmd.object.hide": "লুকান", "cmd.object.compound": "কম্পাউন্ড পাথ তৈরি", "cmd.object.clip": "ক্লিপিং মাস্ক তৈরি", "cmd.object.expand": "এক্সপান্ড / আউটলাইন স্ট্রোক", "cmd.object.transformEach": "প্রতিটি আলাদা ট্রান্সফর্ম...",
  "cmd.path.join": "জয়েন", "cmd.path.offset": "অফসেট পাথ...", "cmd.path.simplify": "সিম্পলিফাই",
  "cmd.pf.unite": "ইউনাইট", "cmd.pf.minusFront": "মাইনাস ফ্রন্ট", "cmd.pf.intersect": "ইন্টারসেক্ট", "cmd.pf.exclude": "এক্সক্লুড",
  "cmd.type.insert": "টেক্সট যোগ করুন", "cmd.type.outlines": "আউটলাইন তৈরি", "cmd.type.areaType": "এরিয়া টাইপ", "cmd.type.onPath": "পাথের উপর টাইপ",
  "cmd.select.inverse": "ইনভার্স", "cmd.select.sameFill": "একই ফিল রং",
  "cmd.effect.shadow": "ড্রপ শ্যাডো...", "cmd.effect.blur": "গসিয়ান ব্লার...", "cmd.effect.roundCorners": "কোণা গোল করুন...",
  "cmd.view.zoomIn": "জুম ইন", "cmd.view.zoomOut": "জুম আউট", "cmd.view.fit": "আর্টবোর্ড ফিট", "cmd.view.actual": "আসল মাপ (১০০%)", "cmd.view.rulers": "রুলার",
  "cmd.view.snapObjects": "অবজেক্টে স্ন্যাপ", "cmd.view.snapGrid": "গ্রিডে স্ন্যাপ", "cmd.view.snapGuides": "গাইডে স্ন্যাপ", "cmd.view.outline": "আউটলাইন মোড", "cmd.view.bleed": "ব্লিড ও সেফ এরিয়া দেখান", "cmd.view.guides": "গাইড",
  "cmd.help.shortcuts": "কীবোর্ড শর্টকাট", "cmd.help.about": "ALIMXL Creative সম্পর্কে",
  "panel.layers": "লেয়ার", "panel.properties": "প্রোপার্টি ও ট্রান্সফর্ম", "panel.align": "পাথফাইন্ডার ও অ্যালাইন", "panel.swatches": "রং ও সোয়াচ", "panel.templates": "ALIMXL টেমপ্লেট", "panel.typography": "ফন্ট / টাইপোগ্রাফি",
  "panel.artboards": "আর্টবোর্ড", "panel.stroke": "স্ট্রোক (ক্যাপ, জয়েন, ড্যাশ)", "panel.gradient": "গ্রেডিয়েন্ট", "panel.appearance": "অ্যাপিয়ারেন্স", "panel.symbols": "সিম্বল", "panel.brushes": "ব্রাশ", "panel.links": "লিংক (যুক্ত ছবি)", "panel.separations": "সেপারেশন প্রিভিউ",
  "tool.select": "সিলেকশন", "tool.direct": "ডাইরেক্ট সিলেকশন", "tool.pen": "পেন", "tool.addAnchor": "অ্যাঙ্কর পয়েন্ট যোগ", "tool.curvature": "কার্ভেচার", "tool.type": "টাইপ", "tool.line": "লাইন সেগমেন্ট",
  "tool.rect": "আয়তক্ষেত্র", "tool.ellipse": "উপবৃত্ত", "tool.polygon": "পলিগন / স্টার", "tool.pencil": "পেন্সিল", "tool.brush": "পেইন্টব্রাশ", "tool.eraser": "ইরেজার", "tool.rotate": "রোটেট", "tool.scaleTool": "স্কেল",
  "tool.shaper": "শেপ বিল্ডার", "tool.gradient": "গ্রেডিয়েন্ট", "tool.eyedropper": "আইড্রপার", "tool.artboard": "আর্টবোর্ড", "tool.hand": "হ্যান্ড", "tool.zoom": "জুম",
  "tpl.visiting-card": "ভিজিটিং কার্ড", "tpl.visiting-card-us": "ভিজিটিং কার্ড (৩.৫x২ ইঞ্চি)", "tpl.id-card": "আইডি কার্ড (CR80)", "tpl.cash-memo-a5": "ক্যাশ মেমো A5", "tpl.cash-memo-a6": "ক্যাশ মেমো A6", "tpl.letterhead-a4": "লেটারহেড A4",
  "tpl.flyer-a5": "লিফলেট A5", "tpl.flyer-a4": "লিফলেট A4", "tpl.flyer-dl": "লিফলেট DL", "tpl.poster-a3": "পোস্টার A3", "tpl.poster-a2": "পোস্টার A2", "tpl.poster-18x24": "পোস্টার ১৮x২৪ ইঞ্চি",
  "tpl.banner-3x2": "ব্যানার ৩x২ ফুট", "tpl.banner-6x3": "ব্যানার ৬x৩ ফুট", "tpl.banner-8x4": "ব্যানার ৮x৪ ফুট",
  "swatch.White": "সাদা", "swatch.Black": "কালো", "swatch.Brand Blue": "ব্র্যান্ড নীল", "swatch.Cyan": "সায়ান", "swatch.Sky": "আকাশি", "swatch.Magenta": "ম্যাজেন্টা", "swatch.Red": "লাল", "swatch.Orange": "কমলা", "swatch.Green": "সবুজ", "swatch.Grey": "ধূসর",
  "layer.Background": "ব্যাকগ্রাউন্ড", "layer.Vector Shapes": "ভেক্টর শেপ", "layer.Bangla Typography": "বাংলা টাইপোগ্রাফি", "layer.Branding": "ব্র্যান্ডিং",
  "floor.1": "ভিত্তি", "floor.2": "জ্যামিতি ইঞ্জিন", "floor.3": "টুলস", "floor.4": "ইন্টারফেস", "floor.5": "প্রোডাকশন",
};

// ---- Interface strings: key -> [English, Bangla] ----
const UI = {
  "ui.new": ["+ New", "+ নতুন"], "ui.newTitle": ["New Document (Ctrl+N)", "নতুন ডকুমেন্ট (Ctrl+N)"], "ui.suite": ["ALIMXL Suite", "ALIMXL স্যুট"], "ui.soon": ["soon", "শীঘ্রই"],
  "ui.studio": ["Vector & Print Studio", "ভেক্টর ও প্রিন্ট স্টুডিও"], "ui.noSel": ["No selection", "কিছু নির্বাচিত নয়"], "ui.nObjects": ["{n} objects", "{n}টি অবজেক্ট"],
  "ui.fill": ["Fill", "ফিল"], "ui.stroke": ["Stroke", "স্ট্রোক"], "ui.width": ["Width", "প্রস্থ"], "ui.opacity": ["Opacity", "স্বচ্ছতা"],
  "ui.snapGrid": ["Snap to Grid", "গ্রিডে স্ন্যাপ"], "ui.snapGuides": ["Snap to Guides", "গাইডে স্ন্যাপ"], "ui.snapObjects": ["Snap to Objects", "অবজেক্টে স্ন্যাপ"],
  "ui.printMode": ["Print Mode", "প্রিন্ট মোড"], "ui.units": ["Units", "একক"], "unit.mm": ["mm", "মিমি"], "ui.fillStroke": ["Fill / Stroke", "ফিল / স্ট্রোক"],
  "ui.layerNew": ["+ New", "+ নতুন"], "ui.layerDelete": ["Delete", "মুছুন"], "ui.layerShow": ["Show/hide", "দেখান/লুকান"], "ui.layerLock": ["Lock", "লক"], "ui.layerPrompt": ["Layer name", "লেয়ারের নাম"],
  "ui.selectObject": ["Select an object", "একটি অবজেক্ট নির্বাচন করুন"],
  "prop.x": ["X", "X"], "prop.y": ["Y", "Y"], "prop.w": ["W", "প্রস্থ"], "prop.h": ["H", "উচ্চতা"], "prop.rot": ["Rot", "ঘূর্ণন"],
  "align.left": ["Left", "বামে"], "align.hcenter": ["Center H", "মাঝে (আড়াআড়ি)"], "align.right": ["Right", "ডানে"], "align.top": ["Top", "উপরে"], "align.vcenter": ["Center V", "মাঝে (লম্বালম্বি)"], "align.bottom": ["Bottom", "নিচে"],
  "ui.planned": ["Planned", "পরিকল্পিত"], "ui.fillLabel": ["Fill", "ফিল"],
  "ty.text": ["Text", "লেখা"], "ty.font": ["Font", "ফন্ট"], "ty.size": ["Size (mm)", "সাইজ (মিমি)"], "ty.weight": ["Weight", "ওজন"], "ty.regular": ["Regular", "সাধারণ"], "ty.bold": ["Bold", "বোল্ড"],
  "ty.align": ["Align", "অ্যালাইন"], "ty.left": ["left", "বামে"], "ty.center": ["center", "মাঝে"], "ty.right": ["right", "ডানে"],
  "ty.hint": ["Select a text object (T tool: click canvas)", "একটি টেক্সট অবজেক্ট নির্বাচন করুন (T টুল: ক্যানভাসে ক্লিক করুন)"],
  "st.zoom": ["Zoom", "জুম"], "st.unit": ["Unit", "একক"], "st.artboard": ["Artboard", "আর্টবোর্ড"], "st.bleed": ["Bleed", "ব্লিড"], "st.objects": ["Objects", "অবজেক্ট"], "st.tool": ["Tool", "টুল"], "st.fit": ["Fit", "ফিট"],
  "ui.tool": ["Tool", "টুল"], "ui.close": ["Close", "বন্ধ করুন"], "ui.language": ["Language", "ভাষা"],
  "obj.rect": ["Rectangle", "আয়তক্ষেত্র"], "obj.ellipse": ["Ellipse", "উপবৃত্ত"], "obj.path": ["Path", "পাথ"], "obj.text": ["Text", "টেক্সট"],
  "about.title": ["ALIMXL Creative - building plan", "ALIMXL Creative - নির্মাণ পরিকল্পনা"], "about.floor": ["Part {n}", "ভাগ {n}"],
  "about.line": ["{name}: {p}% ({d} done, {pa} partial, {pl} planned)", "{name}: {p}% ({d}টি সম্পন্ন, {pa}টি আংশিক, {pl}টি পরিকল্পিত)"],
  "msg.discard": ["Unsaved changes will be lost. Continue?", "অসংরক্ষিত পরিবর্তন মুছে যাবে। চালিয়ে যাবেন?"], "msg.pngFail": ["Could not create the PNG", "PNG তৈরি করা যায়নি"], "msg.openFail": ["Could not open the file", "ফাইলটি খোলা যায়নি"],
  "dlg.title": ["New Document", "নতুন ডকুমেন্ট"], "dlg.sub": ["Start a new design", "নতুন ডিজাইন শুরু করুন"], "dlg.open": ["Open file (.alimxl-creative.json):", "ফাইল খুলুন (.alimxl-creative.json):"],
  "dlg.hint": ["Click + New again or press Esc to close", "আবার + নতুন চাপলে বা Esc চাপলে বন্ধ হবে"], "dlg.closeTitle": ["Close (Esc)", "বন্ধ করুন (Esc)"],
  "grp.card": ["Cards", "কার্ড"], "grp.form": ["Forms & Documents", "ফর্ম ও কাগজপত্র"], "grp.flyer": ["Flyers", "লিফলেট"], "grp.poster": ["Posters", "পোস্টার"], "grp.banner": ["Banners", "ব্যানার"], "grp.other": ["Other", "অন্যান্য"],
};

// English is built from the registries (single source of truth) plus the UI table above.
export const EN = {};
export const BN = { ...BN_REG };
for (const c of COMMANDS) EN[`cmd.${c.id}`] = c.label;
for (const m of MENUS) EN[`menu.${m.id}`] = m.label;
for (const p of PANELS) EN[`panel.${p.id}`] = p.title;
for (const t of TOOLS) EN[`tool.${t.id}`] = t.label;
for (const t of PRINT_TEMPLATES) EN[`tpl.${t.id}`] = t.label.split(" / ").pop();
for (const s of DEFAULT_SWATCHES) EN[`swatch.${s.name}`] = s.name;
for (const l of PRINT_LAYER_NAMES) EN[`layer.${l}`] = l;
for (const k of Object.keys(FLOORS)) EN[`floor.${k}`] = FLOORS[k];
for (const [k, [en, bn]] of Object.entries(UI)) { EN[k] = en; BN[k] = bn; }

export function createT(lang) {
  const dict = lang === "bn" ? BN : EN;
  return (key, vars) => {
    let s = dict[key] ?? EN[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
}
export const normalizeLang = (v) => (v === "bn" ? "bn" : "en");
