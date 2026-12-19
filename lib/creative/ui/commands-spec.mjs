// ALIMXL Creative - Floor 4 (Interface): EVERY command lives here once. Menus, shortcuts and buttons refer to ids.
// status: "ready" = a handler exists in CreativeEditor; "planned" = shows greyed out as "soon".
// To add a feature: (1) add its command here, (2) write the engine function + test, (3) bind a handler in CreativeEditor.
const C = (id, label, status = "planned", shortcut = "") => ({ id, label, status, shortcut });

export const COMMANDS = Object.freeze([
  // File
  C("file.new", "New Document...", "ready", "Ctrl+N"), C("file.open", "Open...", "planned", "Ctrl+O"), C("file.save", "Save", "ready", "Ctrl+S"),
  C("file.saveAs", "Save As...", "planned", "Ctrl+Shift+S"), C("file.place", "Place Image...", "planned", "Ctrl+Shift+P"),
  C("file.exportSvg", "Export SVG (bleed + crop marks)", "ready"), C("file.exportPng", "Export PNG (300 dpi)", "ready"),
  C("file.exportPdf", "Export Print PDF", "planned"), C("file.print", "Print...", "planned", "Ctrl+P"),
  // Edit
  C("edit.undo", "Undo", "ready", "Ctrl+Z"), C("edit.redo", "Redo", "ready", "Ctrl+Shift+Z"), C("edit.redo2", "Redo (Ctrl+Y)", "ready", "Ctrl+Y"),
  C("edit.cut", "Cut", "ready", "Ctrl+X"), C("edit.copy", "Copy", "ready", "Ctrl+C"), C("edit.paste", "Paste", "ready", "Ctrl+V"),
  C("edit.pasteInPlace", "Paste in Place", "planned", "Ctrl+Shift+V"), C("edit.duplicate", "Duplicate", "ready", "Ctrl+D"),
  C("edit.delete", "Delete", "ready", "Delete"), C("edit.selectAll", "Select All", "ready", "Ctrl+A"), C("edit.deselect", "Deselect", "ready", "Esc"),
  C("edit.prefs", "Preferences...", "planned"),
  // Object
  C("object.group", "Group", "planned", "Ctrl+G"), C("object.ungroup", "Ungroup", "planned", "Ctrl+Shift+G"),
  C("object.front", "Bring to Front", "ready", "Ctrl+Shift+]"), C("object.forward", "Bring Forward", "ready", "Ctrl+]"),
  C("object.backward", "Send Backward", "ready", "Ctrl+["), C("object.back", "Send to Back", "ready", "Ctrl+Shift+["),
  C("object.lock", "Lock", "planned", "Ctrl+2"), C("object.hide", "Hide", "planned", "Ctrl+3"),
  C("object.compound", "Make Compound Path", "planned", "Ctrl+8"), C("object.clip", "Make Clipping Mask", "planned", "Ctrl+7"),
  C("object.expand", "Expand / Outline Stroke", "planned"), C("object.transformEach", "Transform Each...", "planned"),
  // Path / Pathfinder
  C("path.join", "Join", "planned", "Ctrl+J"), C("path.offset", "Offset Path...", "planned"), C("path.simplify", "Simplify", "planned"),
  C("pf.unite", "Unite", "planned"), C("pf.minusFront", "Minus Front", "planned"), C("pf.intersect", "Intersect", "planned"), C("pf.exclude", "Exclude", "planned"),
  // Type
  C("type.insert", "Insert Text", "ready", "T"), C("type.outlines", "Create Outlines", "planned", "Ctrl+Shift+O"),
  C("type.areaType", "Area Type", "planned"), C("type.onPath", "Type on a Path", "planned"),
  // Select
  C("select.inverse", "Inverse", "planned"), C("select.sameFill", "Same Fill Colour", "planned"),
  // Effect
  C("effect.shadow", "Drop Shadow...", "planned"), C("effect.blur", "Gaussian Blur...", "planned"), C("effect.roundCorners", "Round Corners...", "planned"),
  // View
  C("view.zoomIn", "Zoom In", "ready", "Ctrl+Plus"), C("view.zoomOut", "Zoom Out", "ready", "Ctrl+Minus"), C("view.fit", "Fit Artboard", "ready", "Ctrl+0"),
  C("view.actual", "Actual Size (100%)", "ready", "Ctrl+1"), C("view.rulers", "Rulers", "ready", "Ctrl+R"),
  C("view.snapObjects", "Snap to Objects", "ready"), C("view.snapGrid", "Snap to Grid", "ready"), C("view.snapGuides", "Snap to Guides", "ready"),
  C("view.outline", "Outline Mode", "planned", "Ctrl+Shift+Y"), C("view.bleed", "Show Bleed / Safe Area", "ready"), C("view.guides", "Guides", "planned"),
  // Window (panel toggles are generated from panels.mjs) + Help
  C("help.shortcuts", "Keyboard Shortcuts", "ready", "F1"), C("help.about", "About ALIMXL Creative", "ready"),
]);
export const COMMAND_IDS = new Set(COMMANDS.map((c) => c.id));
export const commandById = (id) => COMMANDS.find((c) => c.id === id) || null;
