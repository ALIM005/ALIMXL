// ALIMXL Creative: snapping, smart guides and alignment. Pure functions, mm units.
// Snap candidates come from: artboard edges/centre, trim/safe lines, other objects (edges + centres), grid.

export function candidatesFor(doc, artboard, excludeIds = []) {
  const xs = [artboard.x, artboard.x + artboard.w / 2, artboard.x + artboard.w];
  const ys = [artboard.y, artboard.y + artboard.h / 2, artboard.y + artboard.h];
  if (artboard.safe) { xs.push(artboard.x + artboard.safe, artboard.x + artboard.w - artboard.safe); ys.push(artboard.y + artboard.safe, artboard.y + artboard.h - artboard.safe); }
  for (const l of doc.layers) {
    if (!l.visible) continue;
    for (const o of l.objects) {
      if (excludeIds.includes(o.id)) continue;
      xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h);
    }
  }
  return { xs, ys };
}

function bestSnap(points, cands, tol) {
  let best = null;
  for (const p of points) for (const c of cands) {
    const d = c - p;
    if (Math.abs(d) <= tol && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d, at: c };
  }
  return best;
}

// Snap a moving box. Returns the correction (dx, dy) and guide lines to draw.
export function snapBox(box, cands, tol = 1.5, grid = 0) {
  const px = [box.x, box.x + box.w / 2, box.x + box.w], py = [box.y, box.y + box.h / 2, box.y + box.h];
  let sx = bestSnap(px, cands.xs, tol), sy = bestSnap(py, cands.ys, tol);
  if (!sx && grid) { const g = Math.round(box.x / grid) * grid - box.x; if (Math.abs(g) <= tol) sx = { d: g, at: box.x + g }; }
  if (!sy && grid) { const g = Math.round(box.y / grid) * grid - box.y; if (Math.abs(g) <= tol) sy = { d: g, at: box.y + g }; }
  return { dx: sx ? sx.d : 0, dy: sy ? sy.d : 0, guides: [...(sx ? [{ axis: "x", at: sx.at }] : []), ...(sy ? [{ axis: "y", at: sy.at }] : [])] };
}

// Align objects: mode = left | hcenter | right | top | vcenter | bottom. `to` is a box (selection bounds or artboard).
export function alignDeltas(objs, mode, to) {
  return objs.map((o) => {
    let dx = 0, dy = 0;
    if (mode === "left") dx = to.x - o.x;
    if (mode === "hcenter") dx = to.x + to.w / 2 - (o.x + o.w / 2);
    if (mode === "right") dx = to.x + to.w - (o.x + o.w);
    if (mode === "top") dy = to.y - o.y;
    if (mode === "vcenter") dy = to.y + to.h / 2 - (o.y + o.h / 2);
    if (mode === "bottom") dy = to.y + to.h - (o.y + o.h);
    return { id: o.id, dx, dy };
  });
}
// Distribute 3+ objects with equal gaps (axis "x" or "y").
export function distributeDeltas(objs, axis) {
  if (objs.length < 3) return objs.map((o) => ({ id: o.id, dx: 0, dy: 0 }));
  const k = axis === "x" ? "x" : "y", s = axis === "x" ? "w" : "h";
  const sorted = [...objs].sort((a, b) => a[k] - b[k]);
  const first = sorted[0], last = sorted[sorted.length - 1];
  const total = sorted.reduce((t, o) => t + o[s], 0);
  const gap = (last[k] + last[s] - first[k] - total) / (sorted.length - 1);
  let pos = first[k] + first[s] + gap;
  return sorted.map((o, i) => {
    if (i === 0 || i === sorted.length - 1) return { id: o.id, dx: 0, dy: 0 };
    const d = pos - o[k]; pos += o[s] + gap;
    return { id: o.id, dx: axis === "x" ? d : 0, dy: axis === "y" ? d : 0 };
  });
}
export const selectionBounds = (objs) => {
  const x = Math.min(...objs.map((o) => o.x)), y = Math.min(...objs.map((o) => o.y));
  return { x, y, w: Math.max(...objs.map((o) => o.x + o.w)) - x, h: Math.max(...objs.map((o) => o.y + o.h)) - y };
};
