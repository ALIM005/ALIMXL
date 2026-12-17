// ALIMXL Draw: pure helpers for the drawing screen (shape from a drag, resize math, text sizing).
// Kept out of the React component so they can be tested without a browser.
import { createObject } from "./draw-model.mjs";

export const TOOLS = ["select", "rect", "ellipse", "line", "arrow", "pencil", "text"];
export const MIN_DRAG = 3;
export const TOOL_KEYS = { v: "select", r: "rect", e: "ellipse", l: "line", a: "arrow", p: "pencil", t: "text" };

export function fitText(text, fontSize) {
  const lines = String(text).split(/\r\n|\r|\n/);
  let longest = 1;
  for (const line of lines) if (line.length > longest) longest = line.length;
  return {
    w: Math.max(40, Math.round(longest * fontSize * 0.6)),
    h: Math.round(lines.length * fontSize * 1.25 + fontSize * 0.25),
  };
}

// Snap the end point so the line leaves the start at a multiple of 45 degrees.
export function snapAngle(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len === 0) return [b[0], b[1]];
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(dy, dx) / step) * step;
  return [a[0] + Math.cos(angle) * len, a[1] + Math.sin(angle) * len];
}

function strokeStyle(d) {
  return { fill: d.fill, stroke: d.stroke, strokeWidth: d.strokeWidth, dash: d.dash, opacity: d.opacity };
}

// Build the object a drag would create. Returns null when the input cannot make a valid object.
export function shapeFromDrag(tool, a, b, points, shift, defaults) {
  const style = strokeStyle(defaults);
  if (tool === "rect" || tool === "ellipse") {
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    if (shift) {
      const m = Math.max(Math.abs(dx), Math.abs(dy));
      dx = (dx < 0 ? -1 : 1) * m;
      dy = (dy < 0 ? -1 : 1) * m;
    }
    return createObject(tool, { x: Math.min(a[0], a[0] + dx), y: Math.min(a[1], a[1] + dy), w: Math.abs(dx), h: Math.abs(dy), style });
  }
  if (tool === "line" || tool === "arrow") {
    const end = shift ? snapAngle(a, b) : b;
    return createObject("line", { points: [a, end], arrowEnd: tool === "arrow", style: { ...style, fill: "none" } });
  }
  if (tool === "pencil") {
    return createObject("pencil", { points, style: { ...style, fill: "none" } });
  }
  return null;
}

export function isTooSmall(obj) {
  if (!obj) return true;
  if (obj.type === "rect" || obj.type === "ellipse") return obj.w < MIN_DRAG && obj.h < MIN_DRAG;
  if (obj.type === "line") return Math.hypot(obj.points[1][0] - obj.points[0][0], obj.points[1][1] - obj.points[0][1]) < MIN_DRAG;
  if (obj.type === "pencil") {
    if (obj.points.length < 2) return true;
    const xs = obj.points.map((p) => p[0]);
    const ys = obj.points.map((p) => p[1]);
    return Math.max(...xs) - Math.min(...xs) < MIN_DRAG && Math.max(...ys) - Math.min(...ys) < MIN_DRAG;
  }
  return false;
}

// New bounds while dragging one corner; the opposite corner stays where it is.
export function resizeFromCorner(box, corner, p, keepRatio = false) {
  const ax = corner.includes("w") ? box.x + box.w : box.x;
  const ay = corner.includes("n") ? box.y + box.h : box.y;
  let dx = p[0] - ax;
  let dy = p[1] - ay;
  if (keepRatio && box.w > 0 && box.h > 0) {
    const ratio = box.w / box.h;
    if (Math.abs(dx) / ratio > Math.abs(dy)) dy = (dy < 0 ? -1 : 1) * (Math.abs(dx) / ratio);
    else dx = (dx < 0 ? -1 : 1) * (Math.abs(dy) * ratio);
  }
  return { x: Math.min(ax, ax + dx), y: Math.min(ay, ay + dy), w: Math.abs(dx), h: Math.abs(dy) };
}

export function newTextObject(p, defaults) {
  const size = defaults.fontSize;
  const text = "Text";
  const fit = fitText(text, size);
  return createObject("text", {
    x: p[0],
    y: p[1],
    w: fit.w,
    h: fit.h,
    text,
    style: {
      fill: defaults.stroke === "none" ? "#1B1450" : defaults.stroke,
      stroke: "none",
      strokeWidth: 0,
      opacity: defaults.opacity,
      fontSize: size,
      fontFamily: defaults.fontFamily,
      bold: defaults.bold,
      italic: defaults.italic,
      align: defaults.align,
    },
  });
}
