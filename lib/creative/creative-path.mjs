// ALIMXL Creative: Bezier path helpers (pen tool + node editing). Pure functions.
import { createNode } from "./creative-model.mjs";

const hasH = (n) => "hix" in n;

// SVG path data from nodes. Straight segment when neither side has a handle.
export function pathToD(nodes, closed = false) {
  if (!nodes.length) return "";
  const f = (v) => +v.toFixed(3);
  let d = `M${f(nodes[0].x)} ${f(nodes[0].y)}`;
  const seg = (a, b) => {
    const out = hasH(a) && (a.hox !== a.x || a.hoy !== a.y), inn = hasH(b) && (b.hix !== b.x || b.hiy !== b.y);
    if (!out && !inn) return ` L${f(b.x)} ${f(b.y)}`;
    return ` C${f(out ? a.hox : a.x)} ${f(out ? a.hoy : a.y)} ${f(inn ? b.hix : b.x)} ${f(inn ? b.hiy : b.y)} ${f(b.x)} ${f(b.y)}`;
  };
  for (let i = 1; i < nodes.length; i++) d += seg(nodes[i - 1], nodes[i]);
  if (closed && nodes.length > 2) d += seg(nodes[nodes.length - 1], nodes[0]) + " Z";
  return d;
}

// Pen tool: click = corner node; click-drag = smooth node (handle mirrored).
export function penPoint(x, y, dragX = null, dragY = null) {
  if (dragX === null) return createNode(x, y);
  return createNode(x, y, { hox: dragX, hoy: dragY, hix: 2 * x - dragX, hiy: 2 * y - dragY });
}
export const closeHit = (nodes, x, y, tol = 2) => nodes.length > 2 && Math.hypot(nodes[0].x - x, nodes[0].y - y) <= tol;

export const moveNode = (nodes, i, x, y) => nodes.map((n, k) => {
  if (k !== i) return n;
  const dx = x - n.x, dy = y - n.y, m = { ...n, x, y };
  if (hasH(n)) Object.assign(m, { hix: n.hix + dx, hiy: n.hiy + dy, hox: n.hox + dx, hoy: n.hoy + dy });
  return m;
});
export const deleteNode = (nodes, i) => (nodes.length > 2 ? nodes.filter((_, k) => k !== i) : nodes);
export const toggleSmooth = (nodes, i) => nodes.map((n, k) => {
  if (k !== i) return n;
  if (hasH(n)) { const rest = { ...n }; delete rest.hix; delete rest.hiy; delete rest.hox; delete rest.hoy; return rest; }
  const p = nodes[(i - 1 + nodes.length) % nodes.length], q = nodes[(i + 1) % nodes.length];
  const tx = (q.x - p.x) / 6, ty = (q.y - p.y) / 6;
  return { ...n, hix: n.x - tx, hiy: n.y - ty, hox: n.x + tx, hoy: n.y + ty };
});
// Insert node at the middle (t=0.5) of segment i -> i+1 (de Casteljau for curves).
export function insertNodeAt(nodes, i, closed = false) {
  const a = nodes[i], b = nodes[(i + 1) % nodes.length];
  if (!closed && i >= nodes.length - 1) return nodes;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const curved = hasH(a) || hasH(b);
  let node;
  if (!curved) { const [x, y] = mid([a.x, a.y], [b.x, b.y]); node = createNode(x, y); }
  else {
    const p0 = [a.x, a.y], p1 = [a.hox ?? a.x, a.hoy ?? a.y], p2 = [b.hix ?? b.x, b.hiy ?? b.y], p3 = [b.x, b.y];
    const a1 = mid(p0, p1), m = mid(p1, p2), c1 = mid(p2, p3), a2 = mid(a1, m), c2 = mid(m, c1), p = mid(a2, c2);
    node = createNode(p[0], p[1], { hix: a2[0], hiy: a2[1], hox: c2[0], hoy: c2[1] });
  }
  const out = [...nodes]; out.splice(i + 1, 0, node); return out;
}
// Bounding box of anchors and handles (control-polygon box; exact curve bounds: planned).
export function pathBounds(nodes) {
  if (!nodes.length) return { x: 0, y: 0, w: 0, h: 0 };
  const xs = [], ys = [];
  for (const n of nodes) { xs.push(n.x); ys.push(n.y); }
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
