// ALIMXL Creative: viewport maths. scale = screen px per mm; (tx, ty) = screen px offset of world origin.
export const ZOOM = Object.freeze({ min: 0.05, max: 64 });
export const createView = () => ({ scale: 3.78, tx: 40, ty: 40 });
export const toWorld = (v, sx, sy) => ({ x: (sx - v.tx) / v.scale, y: (sy - v.ty) / v.scale });
export const toScreen = (v, x, y) => ({ x: x * v.scale + v.tx, y: y * v.scale + v.ty });
export function zoomAt(v, sx, sy, factor) {
  const scale = Math.min(ZOOM.max, Math.max(ZOOM.min, v.scale * factor));
  const k = scale / v.scale;
  return { scale, tx: sx - (sx - v.tx) * k, ty: sy - (sy - v.ty) * k };
}
export const panBy = (v, dx, dy) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy });
export function fitBox(v, box, vw, vh, pad = 40) {
  const scale = Math.min((vw - pad * 2) / box.w, (vh - pad * 2) / box.h);
  return { scale, tx: (vw - box.w * scale) / 2 - box.x * scale, ty: (vh - box.h * scale) / 2 - box.y * scale };
}
