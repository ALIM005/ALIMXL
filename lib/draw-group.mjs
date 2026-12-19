// Draw: group / ungroup / rotate. Pure functions on a DrawDocument.
// Objects that belong together share the same `groupId`.
import { makeId } from "./draw-model.mjs";

const POINT_KINDS = ["line", "pencil"];

function round2(n) {
  return Math.round(n * 100) / 100;
}

function usable(o) {
  return o && !o.locked;
}

export function groupOf(doc, id) {
  const o = doc.objects.find((x) => x.id === id);
  return o && o.groupId ? o.groupId : null;
}

// Selecting one member of a group selects the whole group.
export function expandSelection(doc, ids) {
  const groups = new Set();
  ids.forEach((id) => {
    const g = groupOf(doc, id);
    if (g) groups.add(g);
  });
  if (groups.size === 0) return [...ids];
  const out = new Set(ids);
  doc.objects.forEach((o) => {
    if (o.groupId && groups.has(o.groupId)) out.add(o.id);
  });
  return doc.objects.filter((o) => out.has(o.id)).map((o) => o.id);
}

export function canGroup(doc, ids) {
  const chosen = doc.objects.filter((o) => ids.includes(o.id) && usable(o));
  if (chosen.length < 2) return false;
  const first = chosen[0].groupId;
  return !(first && chosen.every((o) => o.groupId === first) && doc.objects.filter((o) => o.groupId === first).length === chosen.length);
}

export function canUngroup(doc, ids) {
  return doc.objects.some((o) => ids.includes(o.id) && o.groupId && usable(o));
}

export function groupObjects(doc, ids) {
  if (!canGroup(doc, ids)) return { doc, groupId: null };
  const target = new Set(doc.objects.filter((o) => ids.includes(o.id) && usable(o)).map((o) => o.id));
  const groupId = makeId("g");
  const objects = doc.objects.map((o) => (target.has(o.id) ? { ...o, groupId } : o));
  return { doc: { ...doc, objects }, groupId };
}

export function ungroupObjects(doc, ids) {
  const groups = new Set();
  doc.objects.forEach((o) => {
    if (ids.includes(o.id) && o.groupId && usable(o)) groups.add(o.groupId);
  });
  if (groups.size === 0) return doc;
  const objects = doc.objects.map((o) => {
    if (!o.groupId || !groups.has(o.groupId) || o.locked) return o;
    const rest = { ...o };
    delete rest.groupId;
    return rest;
  });
  return { ...doc, objects };
}

function centreOf(o) {
  if (POINT_KINDS.includes(o.type) && o.points && o.points.length) {
    const xs = o.points.map((p) => p[0]);
    const ys = o.points.map((p) => p[1]);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }
  return { x: o.x + o.w / 2, y: o.y + o.h / 2 };
}

function turn(px, py, cx, cy, deg) {
  const r = (deg * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
}

export function selectionCentre(doc, ids) {
  const chosen = doc.objects.filter((o) => ids.includes(o.id));
  if (chosen.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  chosen.forEach((o) => {
    if (POINT_KINDS.includes(o.type) && o.points) {
      o.points.forEach(([x, y]) => {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
    } else {
      minX = Math.min(minX, o.x); maxX = Math.max(maxX, o.x + o.w);
      minY = Math.min(minY, o.y); maxY = Math.max(maxY, o.y + o.h);
    }
  });
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

// Rotate every chosen object by `deg` around the centre of the whole selection.
export function rotateObjects(doc, ids, deg) {
  const all = expandSelection(doc, ids);
  const centre = selectionCentre(doc, all);
  const delta = Number(deg);
  if (!centre || !Number.isFinite(delta) || delta === 0) return doc;
  const set = new Set(all);
  const objects = doc.objects.map((o) => {
    if (!set.has(o.id) || o.locked) return o;
    if (POINT_KINDS.includes(o.type) && o.points) {
      const points = o.points.map(([x, y]) => {
        const p = turn(x, y, centre.x, centre.y, delta);
        return [round2(p.x), round2(p.y)];
      });
      return { ...o, points };
    }
    const c = centreOf(o);
    const moved = turn(c.x, c.y, centre.x, centre.y, delta);
    return {
      ...o,
      x: round2(moved.x - o.w / 2),
      y: round2(moved.y - o.h / 2),
      rotation: (((round2((o.rotation || 0) + delta)) % 360) + 360) % 360,
    };
  });
  return { ...doc, objects };
}

// Set the absolute angle of one box-type object around its own centre.
export function setRotation(doc, id, angle) {
  const a = Number(angle);
  if (!Number.isFinite(a)) return doc;
  const objects = doc.objects.map((o) => {
    if (o.id !== id || o.locked || POINT_KINDS.includes(o.type)) return o;
    return { ...o, rotation: ((a % 360) + 360) % 360 };
  });
  return { ...doc, objects };
}

export function snapAngle(angle, step = 15) {
  const s = step > 0 ? step : 15;
  return ((Math.round(angle / s) * s) % 360 + 360) % 360;
}
