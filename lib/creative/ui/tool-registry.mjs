// ALIMXL Creative - Floor 3 (Tools): the toolbox. One entry per tool. A tool is "ready" when CreativeEditor handles it.
// Keys are single letters (Illustrator-compatible) and must be unique (tests enforce this).
const T = (id, label, icon, key, status = "planned", group = "basic") => ({ id, label, icon, key, status, group });
export const TOOLS = Object.freeze([
  T("select", "Selection", "↖", "V", "ready"), T("direct", "Direct Selection", "⬦", "A"),
  T("pen", "Pen", "✒", "P", "ready", "draw"), T("addAnchor", "Add Anchor Point", "+", "=", "planned", "draw"), T("curvature", "Curvature", "∿", "Q", "planned", "draw"),
  T("type", "Type", "T", "T", "ready", "type"), T("line", "Line Segment", "╱", "\\", "planned", "shape"),
  T("rect", "Rectangle", "▭", "R", "ready", "shape"), T("ellipse", "Ellipse", "◯", "E", "ready", "shape"), T("polygon", "Polygon / Star", "⬠", "S", "planned", "shape"),
  T("pencil", "Pencil", "✎", "N", "planned", "draw"), T("brush", "Paintbrush", "🖌", "B", "planned", "draw"), T("eraser", "Eraser", "⌫", "X", "planned", "draw"),
  T("rotate", "Rotate", "⟳", "O", "planned", "transform"), T("scaleTool", "Scale", "⤡", "K", "planned", "transform"), T("shaper", "Shape Builder", "◩", "M", "planned", "transform"),
  T("gradient", "Gradient", "◧", "G", "planned", "paint"), T("eyedropper", "Eyedropper", "⌖", "I", "planned", "paint"),
  T("artboard", "Artboard", "▣", "D", "planned", "view"), T("hand", "Hand", "✋", "H", "ready", "view"), T("zoom", "Zoom", "🔍", "Z", "ready", "view"),
]);
export const toolByKey = (k) => TOOLS.find((t) => t.key === String(k).toUpperCase()) || null;
