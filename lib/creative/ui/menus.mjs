// ALIMXL Creative - Floor 4 (Interface): menu bar spec. "-" is a separator. Items are command ids from commands-spec.mjs.
export const MENUS = Object.freeze([
  { id: "file", label: "File", items: ["file.new", "file.open", "-", "file.save", "file.saveAs", "-", "file.place", "file.exportSvg", "file.exportPng", "file.exportPdf", "-", "file.print"] },
  { id: "edit", label: "Edit", items: ["edit.undo", "edit.redo", "-", "edit.cut", "edit.copy", "edit.paste", "edit.pasteInPlace", "-", "edit.duplicate", "edit.delete", "-", "edit.selectAll", "edit.deselect", "-", "edit.prefs"] },
  { id: "object", label: "Object", items: ["object.group", "object.ungroup", "-", "object.front", "object.forward", "object.backward", "object.back", "-", "object.lock", "object.hide", "-", "object.compound", "object.clip", "object.expand", "object.transformEach", "-", "path.join", "path.offset", "path.simplify", "-", "pf.unite", "pf.minusFront", "pf.intersect", "pf.exclude"] },
  { id: "type", label: "Type", items: ["type.insert", "type.areaType", "type.onPath", "-", "type.outlines"] },
  { id: "select", label: "Select", items: ["edit.selectAll", "edit.deselect", "select.inverse", "select.sameFill"] },
  { id: "effect", label: "Effect", items: ["effect.shadow", "effect.blur", "effect.roundCorners"] },
  { id: "view", label: "View", items: ["view.zoomIn", "view.zoomOut", "view.fit", "view.actual", "-", "view.rulers", "view.guides", "view.bleed", "view.outline", "-", "view.snapObjects", "view.snapGrid", "view.snapGuides"] },
  { id: "window", label: "Window", items: [] }, // filled from panels.mjs
  { id: "help", label: "Help", items: ["help.shortcuts", "help.about"] },
]);
