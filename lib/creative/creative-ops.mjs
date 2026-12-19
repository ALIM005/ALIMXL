// ALIMXL Creative: edit operations. Every function returns a NEW document (never mutates). Includes undo/redo history.
import { createLayer, createObject, uid, LIMITS } from "./creative-model.mjs";

const mapObjects = (doc, fn) => ({ ...doc, layers: doc.layers.map((l) => ({ ...l, objects: l.objects.map((o) => fn(o, l)) })) });
export const findObject = (doc, id) => { for (const l of doc.layers) { const o = l.objects.find((x) => x.id === id); if (o) return { object: o, layer: l }; } return null; };
export const activeLayer = (doc) => doc.layers.find((l) => l.id === doc.activeLayerId) || doc.layers[0];

export function addObject(doc, obj, layerId) {
  const target = layerId || activeLayer(doc).id;
  const count = doc.layers.reduce((s, l) => s + l.objects.length, 0);
  if (count >= LIMITS.objects) return doc;
  return { ...doc, layers: doc.layers.map((l) => (l.id === target && !l.locked ? { ...l, objects: [...l.objects, obj] } : l)) };
}
export const updateObject = (doc, id, patch) => mapObjects(doc, (o, l) => (o.id === id && !l.locked ? { ...o, ...patch } : o));
export const moveObjects = (doc, ids, dx, dy) => mapObjects(doc, (o, l) => {
  if (!ids.includes(o.id) || l.locked) return o;
  const moved = { ...o, x: o.x + dx, y: o.y + dy };
  if (o.type === "path") moved.nodes = o.nodes.map((n) => shift(n, dx, dy));
  return moved;
});
function shift(n, dx, dy) {
  const m = { ...n, x: n.x + dx, y: n.y + dy };
  if ("hix" in n) Object.assign(m, { hix: n.hix + dx, hiy: n.hiy + dy, hox: n.hox + dx, hoy: n.hoy + dy });
  return m;
}
export const deleteObjects = (doc, ids) => ({ ...doc, layers: doc.layers.map((l) => (l.locked ? l : { ...l, objects: l.objects.filter((o) => !ids.includes(o.id)) })) });
export function duplicateObjects(doc, ids, offset = 5) {
  return { ...doc, layers: doc.layers.map((l) => ({ ...l, objects: l.objects.flatMap((o) => (ids.includes(o.id) && !l.locked ? [o, { ...moveObjects({ layers: [{ locked: false, objects: [o] }] }, [o.id], offset, offset).layers[0].objects[0], id: uid() }] : [o])) })) };
}
export function reorder(doc, id, dir) {
  return { ...doc, layers: doc.layers.map((l) => {
    const i = l.objects.findIndex((o) => o.id === id); if (i < 0 || l.locked) return l;
    const j = dir === "front" ? l.objects.length - 1 : dir === "back" ? 0 : Math.max(0, Math.min(l.objects.length - 1, i + (dir === "up" ? 1 : -1)));
    const objs = [...l.objects]; const [o] = objs.splice(i, 1); objs.splice(j, 0, o); return { ...l, objects: objs };
  }) };
}

// Layers
export function addLayer(doc, name) {
  if (doc.layers.length >= LIMITS.layers) return doc;
  const layer = createLayer(name || `Layer ${doc.layers.length + 1}`);
  return { ...doc, layers: [...doc.layers, layer], activeLayerId: layer.id };
}
export const setLayer = (doc, id, patch) => ({ ...doc, layers: doc.layers.map((l) => (l.id === id ? { ...l, ...patch, id: l.id, objects: l.objects } : l)) });
export function removeLayer(doc, id) {
  if (doc.layers.length <= 1) return doc;
  const layers = doc.layers.filter((l) => l.id !== id);
  return { ...doc, layers, activeLayerId: doc.activeLayerId === id ? layers[layers.length - 1].id : doc.activeLayerId };
}
export function moveLayer(doc, id, dir) {
  const i = doc.layers.findIndex((l) => l.id === id), j = i + (dir === "up" ? 1 : -1);
  if (i < 0 || j < 0 || j >= doc.layers.length) return doc;
  const layers = [...doc.layers]; [layers[i], layers[j]] = [layers[j], layers[i]]; return { ...doc, layers };
}

// Hit test, top-most first. Returns object id or null. (Rotation/path fill hit-testing: planned.)
export function hitTest(doc, x, y, tol = 1) {
  for (let li = doc.layers.length - 1; li >= 0; li--) {
    const l = doc.layers[li]; if (!l.visible || l.locked) continue;
    for (let oi = l.objects.length - 1; oi >= 0; oi--) {
      const o = l.objects[oi];
      if (x >= o.x - tol && x <= o.x + o.w + tol && y >= o.y - tol && y <= o.y + o.h + tol) return o.id;
    }
  }
  return null;
}

// History: { past, present, future } with a cap.
export const createHistory = (doc) => ({ past: [], present: doc, future: [] });
export const commit = (h, doc, cap = 100) => (doc === h.present ? h : { past: [...h.past, h.present].slice(-cap), present: doc, future: [] });
export const undo = (h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h);
export const redo = (h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h);
export { createObject };
