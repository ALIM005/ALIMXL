// ALIMXL Draw: editing operations. Every function returns a NEW document (or the same one when
// nothing changed), so history and React state comparisons stay cheap and safe.
import { MAX_COORD, MAX_OBJECTS, POINT_TYPES, makeId, normalizeObject, normalizeStyle } from "./draw-model.mjs";

export const ARRANGE_ACTIONS = ["front", "forward", "backward", "back"];
export const ALIGN_ACTIONS = ["left", "center", "right", "top", "middle", "bottom"];

const layerIdsOf = (doc) => doc.layers.map((l) => l.id);
const touch = (doc, objects) => ({ ...doc, objects, updatedAt: Date.now() });
const clampCoord = (n) => Math.min(MAX_COORD, Math.max(-MAX_COORD, n));

export function getObject(doc, id) {
  return doc.objects.find((o) => o.id === id) ?? null;
}

export function getBounds(obj) {
  if (POINT_TYPES.includes(obj.type)) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of obj.points) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  return { x: obj.x, y: obj.y, w: obj.w, h: obj.h };
}

export function selectionBounds(doc, ids) {
  const set = new Set(ids);
  const list = doc.objects.filter((o) => set.has(o.id));
  if (list.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const o of list) {
    const b = getBounds(o);
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w);
    maxY = Math.max(maxY, b.y + b.h);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function translate(obj, dx, dy) {
  if (POINT_TYPES.includes(obj.type)) {
    return { ...obj, points: obj.points.map(([x, y]) => [clampCoord(x + dx), clampCoord(y + dy)]) };
  }
  return { ...obj, x: clampCoord(obj.x + dx), y: clampCoord(obj.y + dy) };
}

export function addObject(doc, obj) {
  if (doc.objects.length >= MAX_OBJECTS) return doc;
  const clean = normalizeObject(obj, layerIdsOf(doc));
  if (!clean || doc.objects.some((o) => o.id === clean.id)) return doc;
  return touch(doc, [...doc.objects, clean]);
}

export function updateObject(doc, id, patch) {
  const at = doc.objects.findIndex((o) => o.id === id);
  if (at < 0 || !patch || typeof patch !== "object") return doc;
  const cur = doc.objects[at];
  const rest = { ...patch };
  delete rest.id;
  delete rest.type;
  const merged = { ...cur, ...rest, id: cur.id, type: cur.type };
  if (rest.style) merged.style = normalizeStyle({ ...cur.style, ...rest.style }, cur.style);
  const clean = normalizeObject(merged, layerIdsOf(doc));
  if (!clean) return doc;
  const objects = doc.objects.slice();
  objects[at] = clean;
  return touch(doc, objects);
}

export function removeObjects(doc, ids) {
  const set = new Set(ids);
  const objects = doc.objects.filter((o) => !set.has(o.id) || o.locked);
  return objects.length === doc.objects.length ? doc : touch(doc, objects);
}

export function moveObjects(doc, ids, dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || (dx === 0 && dy === 0)) return doc;
  const set = new Set(ids);
  let changed = false;
  const objects = doc.objects.map((o) => {
    if (!set.has(o.id) || o.locked) return o;
    changed = true;
    return translate(o, dx, dy);
  });
  return changed ? touch(doc, objects) : doc;
}

// Fit the object into new bounds. Point-based objects are scaled around their own box.
export function resizeObject(doc, id, bounds) {
  const obj = getObject(doc, id);
  if (!obj || obj.locked || !bounds) return doc;
  const x = Number(bounds.x), y = Number(bounds.y), w = Math.max(0, Number(bounds.w)), h = Math.max(0, Number(bounds.h));
  if (![x, y, w, h].every(Number.isFinite)) return doc;
  if (POINT_TYPES.includes(obj.type)) {
    const b = getBounds(obj);
    const sx = b.w === 0 ? 1 : w / b.w;
    const sy = b.h === 0 ? 1 : h / b.h;
    const points = obj.points.map(([px, py]) => [x + (px - b.x) * sx, y + (py - b.y) * sy]);
    return updateObject(doc, id, { points });
  }
  return updateObject(doc, id, { x, y, w, h });
}

export function reorderObject(doc, id, action) {
  if (!ARRANGE_ACTIONS.includes(action)) return doc;
  const list = doc.objects;
  const at = list.findIndex((o) => o.id === id);
  if (at < 0) return doc;
  const to = action === "front" ? list.length - 1 : action === "back" ? 0 : action === "forward" ? Math.min(list.length - 1, at + 1) : Math.max(0, at - 1);
  if (to === at) return doc;
  const objects = list.slice();
  const [moved] = objects.splice(at, 1);
  objects.splice(to, 0, moved);
  return touch(doc, objects);
}

export function duplicateObjects(doc, ids, offset = 24) {
  const set = new Set(ids);
  const copies = [];
  for (const o of doc.objects) {
    if (!set.has(o.id)) continue;
    if (doc.objects.length + copies.length >= MAX_OBJECTS) break;
    copies.push(translate({ ...o, id: makeId("o"), locked: false }, offset, offset));
  }
  if (copies.length === 0) return { doc, ids: [] };
  return { doc: touch(doc, [...doc.objects, ...copies]), ids: copies.map((c) => c.id) };
}

// how: left | center | right | top | middle | bottom. frame: "page" or "selection".
export function alignObjects(doc, ids, how, frame = "page") {
  if (!ALIGN_ACTIONS.includes(how)) return doc;
  const box = frame === "selection" ? selectionBounds(doc, ids) : { x: 0, y: 0, w: doc.page.width, h: doc.page.height };
  if (!box) return doc;
  const set = new Set(ids);
  let changed = false;
  const objects = doc.objects.map((o) => {
    if (!set.has(o.id) || o.locked) return o;
    const b = getBounds(o);
    let dx = 0, dy = 0;
    if (how === "left") dx = box.x - b.x;
    else if (how === "center") dx = box.x + box.w / 2 - (b.x + b.w / 2);
    else if (how === "right") dx = box.x + box.w - (b.x + b.w);
    else if (how === "top") dy = box.y - b.y;
    else if (how === "middle") dy = box.y + box.h / 2 - (b.y + b.h / 2);
    else dy = box.y + box.h - (b.y + b.h);
    if (dx === 0 && dy === 0) return o;
    changed = true;
    return translate(o, dx, dy);
  });
  return changed ? touch(doc, objects) : doc;
}

function distToSegment(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len2));
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}

// Topmost visible, unlocked-layer object under the point, or null.
export function hitTest(doc, x, y, tolerance = 4) {
  const layers = new Map(doc.layers.map((l) => [l.id, l]));
  for (let i = doc.objects.length - 1; i >= 0; i -= 1) {
    const o = doc.objects[i];
    const layer = layers.get(o.layer);
    if (o.hidden || (layer && (!layer.visible || layer.locked))) continue;
    if (POINT_TYPES.includes(o.type)) {
      const reach = Math.max(tolerance, o.style.strokeWidth / 2 + tolerance);
      for (let k = 0; k < o.points.length - 1; k += 1) {
        if (distToSegment(x, y, o.points[k], o.points[k + 1]) <= reach) return o;
      }
      continue;
    }
    // un-rotate the point around the object's centre
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    const rad = (-o.rotation * Math.PI) / 180;
    const rx = cx + (x - cx) * Math.cos(rad) - (y - cy) * Math.sin(rad);
    const ry = cy + (x - cx) * Math.sin(rad) + (y - cy) * Math.cos(rad);
    if (o.type === "ellipse") {
      const a = o.w / 2 + tolerance, b = o.h / 2 + tolerance;
      if (a > 0 && b > 0 && ((rx - cx) / a) ** 2 + ((ry - cy) / b) ** 2 <= 1) return o;
    } else if (rx >= o.x - tolerance && rx <= o.x + o.w + tolerance && ry >= o.y - tolerance && ry <= o.y + o.h + tolerance) {
      return o;
    }
  }
  return null;
}

// ---- history (undo / redo) ----
export function createHistory(doc, limit = 100) {
  return { past: [], present: doc, future: [], limit };
}

export function commit(history, doc) {
  if (doc === history.present) return history;
  const past = [...history.past, history.present];
  while (past.length > history.limit) past.shift();
  return { ...history, past, present: doc, future: [] };
}

export function undo(history) {
  if (history.past.length === 0) return history;
  const past = history.past.slice();
  const present = past.pop();
  return { ...history, past, present, future: [history.present, ...history.future] };
}

export function redo(history) {
  if (history.future.length === 0) return history;
  const [present, ...future] = history.future;
  return { ...history, past: [...history.past, history.present], present, future };
}

export const canUndo = (h) => h.past.length > 0;
export const canRedo = (h) => h.future.length > 0;
