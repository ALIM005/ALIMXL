const SIDES = [
  { id: "left", label: "From left" },
  { id: "right", label: "From right" },
  { id: "top", label: "From top" },
  { id: "bottom", label: "From bottom" },
];
const ORIENT = [
  { id: "horizontal", label: "Horizontal" },
  { id: "vertical", label: "Vertical" },
];

function def(id, label, variants = []) {
  return { id, label, variants };
}

export const TRANSITIONS = [
  def("none", "None"),
  def("wipe", "Wipe", SIDES),
  def("wheel", "Wheel", [{ id: "clockwise", label: "Clockwise" }, { id: "counter", label: "Counterclockwise" }]),
  def("uncover", "Uncover", SIDES),
  def("bars", "Bars", [{ id: "vertical", label: "Vertical bars" }, { id: "horizontal", label: "Horizontal bars" }]),
  def("checkers", "Checkers", [{ id: "across", label: "Across" }, { id: "down", label: "Down" }]),
  def("shape", "Shape", [{ id: "circle", label: "Circle" }, { id: "diamond", label: "Diamond" }]),
  def("box", "Box"),
  def("wedge", "Wedge"),
  def("venetian", "Venetian", [{ id: "horizontal", label: "Horizontal blinds" }, { id: "vertical", label: "Vertical blinds" }]),
  def("fade", "Fade", [{ id: "smooth", label: "Fade smoothly" }, { id: "black", label: "Fade through black" }]),
  def("cut", "Cut", [{ id: "plain", label: "Cut" }, { id: "black", label: "Cut through black" }]),
  def("cover", "Cover", SIDES),
  def("dissolve", "Dissolve"),
  def("random", "Random"),
  def("comb", "Comb", ORIENT),
  def("push", "Push", [{ id: "right", label: "From right" }, { id: "left", label: "From left" }, { id: "bottom", label: "From bottom" }, { id: "top", label: "From top" }]),
  def("split", "Split", ORIENT),
  def("diagonal", "Diagonal", [
    { id: "tl", label: "From top left" },
    { id: "tr", label: "From top right" },
    { id: "bl", label: "From bottom left" },
    { id: "br", label: "From bottom right" },
  ]),
  def("tiles", "Tiles"),
  def("cube", "Cube", [
    { id: "right", label: "From right" },
    { id: "left", label: "From left" },
    { id: "bottom", label: "From bottom" },
    { id: "top", label: "From top" },
  ]),
  def("circles", "Circles"),
  def("helix", "Helix"),
  def("fall", "Fall"),
  def("turnaround", "Turn Around"),
  def("iris", "Iris"),
  def("turndown", "Turn Down"),
  def("rochade", "Rochade"),
  def("venetian3d", "3D Venetian", ORIENT),
  def("static", "Static"),
  def("finedissolve", "Fine Dissolve"),
  def("vortex", "Vortex"),
  def("ripple", "Ripple"),
  def("glitter", "Glitter"),
  def("honeycomb", "Honeycomb"),
  def("newsflash", "Newsflash"),
];

export const TRANSITION_IDS = TRANSITIONS.map((t) => t.id);

export function findTransition(id) {
  return TRANSITIONS.find((t) => t.id === id);
}

export function defaultVariant(id) {
  const t = findTransition(id);
  return t && t.variants.length ? t.variants[0].id : null;
}

export function validVariant(id, variant) {
  const t = findTransition(id);
  return !!t && typeof variant === "string" && t.variants.some((v) => v.id === variant);
}

const SPEED_SECONDS = { slow: 1.4, medium: 0.7, fast: 0.35 };

export function speedSeconds(speed) {
  return SPEED_SECONDS[speed] ?? SPEED_SECONDS.medium;
}

export function transitionMs(transition) {
  if (transition && Number.isFinite(transition.duration)) return Math.round(transition.duration * 1000);
  return Math.round(speedSeconds(transition?.speed) * 1000);
}

const r1 = (n) => Math.round(n * 10) / 10;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pathOf(parts) {
  return "path('" + parts.join("") + "')";
}

function rectPart(x, y, w, h) {
  return "M" + r1(x) + " " + r1(y) + "h" + r1(w) + "v" + r1(h) + "h" + r1(-w) + "z";
}

function circlePart(cx, cy, r) {
  return "M" + r1(cx - r) + " " + r1(cy) + "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(2 * r) + " 0a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-2 * r) + " 0z";
}

function hexPart(cx, cy, r) {
  const pts = [];
  for (let k = 0; k < 6; k += 1) {
    const a = (Math.PI / 180) * (60 * k - 30);
    pts.push(r1(cx + r * Math.cos(a)) + " " + r1(cy + r * Math.sin(a)));
  }
  return "M" + pts.join("L") + "z";
}

function cellFrames({ cols, rows, w, h, thr, shape = "rect", grow = 0.3, steps = 10, bleed = 1 }) {
  const cw = w / cols;
  const ch = h / rows;
  const frames = [];
  for (let s = 0; s <= steps; s += 1) {
    const p = s / steps;
    const parts = [];
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const f = clamp01((p - thr(i, j) * (1 - grow)) / grow);
        const cx = (i + 0.5) * cw;
        const cy = (j + 0.5) * ch;
        if (shape === "circle") parts.push(circlePart(cx, cy, f * (Math.hypot(cw, ch) / 2) * 1.08));
        else if (shape === "dot") parts.push(circlePart(cx, cy, f * Math.max(cw, ch) * 0.75));
        else parts.push(rectPart(cx - (f * (cw + bleed)) / 2, cy - (f * (ch + bleed)) / 2, f * (cw + bleed), f * (ch + bleed)));
      }
    }
    frames.push({ clipPath: pathOf(parts) });
  }
  return frames;
}

function stripFrames({ count, vertical, w, h, alternate = false, stagger = false, steps = 2 }) {
  const frames = [];
  const size = (vertical ? w : h) / count;
  for (let s = 0; s <= steps; s += 1) {
    const p = s / steps;
    const parts = [];
    for (let k = 0; k < count; k += 1) {
      const t = stagger && count > 1 ? k / (count - 1) : 0;
      const f = stagger ? clamp01((p - t * 0.6) / 0.4) : p;
      const fromEnd = alternate && k % 2 === 1;
      if (vertical) {
        const len = f * (size + 1);
        parts.push(rectPart(fromEnd ? (k + 1) * size - len : k * size, 0, len, h));
      } else {
        const len = f * (size + 1);
        parts.push(rectPart(0, fromEnd ? (k + 1) * size - len : k * size, w, len));
      }
    }
    frames.push({ clipPath: pathOf(parts) });
  }
  return frames;
}

function combFrames({ count, vertical, w, h, steps = 2 }) {
  const frames = [];
  const size = (vertical ? w : h) / count;
  for (let s = 0; s <= steps; s += 1) {
    const f = s / steps;
    const parts = [];
    for (let k = 0; k < count; k += 1) {
      const fromEnd = k % 2 === 1;
      if (vertical) {
        const len = f * h;
        parts.push(rectPart(k * size, fromEnd ? h - len : 0, size + 1, len));
      } else {
        const len = f * w;
        parts.push(rectPart(fromEnd ? w - len : 0, k * size, len, size + 1));
      }
    }
    frames.push({ clipPath: pathOf(parts) });
  }
  return frames;
}

function boundaryPoint(angle) {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const tx = Math.abs(dx) > 1e-9 ? 50 / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-9 ? 50 / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return [50 + dx * t, 50 + dy * t];
}

function clockFrames(counter) {
  const frames = [];
  for (let s = 0; s <= 16; s += 1) {
    const theta = (s / 16) * 360;
    const pts = ["50% 50%"];
    for (let k = 0; k <= 8; k += 1) {
      const ang = Math.min(theta, k * 45);
      const [x, y] = boundaryPoint(counter ? (360 - ang) % 360 : ang);
      pts.push(r1(x) + "% " + r1(y) + "%");
    }
    frames.push({ clipPath: "polygon(" + pts.join(",") + ")" });
  }
  return frames;
}

const FROM = {
  left: { x: -100, y: 0 },
  right: { x: 100, y: 0 },
  top: { x: 0, y: -100 },
  bottom: { x: 0, y: 100 },
};

const INSET_FROM = {
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  top: "inset(0% 0% 100% 0%)",
  bottom: "inset(100% 0% 0% 0%)",
};

const FULL_INSET = "inset(0% 0% 0% 0%)";

function slideFrom(side) {
  const f = FROM[side] ?? FROM.left;
  return [{ transform: "translate(" + f.x + "%," + f.y + "%)" }, { transform: "translate(0%,0%)" }];
}

function cubeFrames(side) {
  const map = {
    right: ["rotateY(90deg)", "left center", "rotateY(0deg)"],
    left: ["rotateY(-90deg)", "right center", "rotateY(0deg)"],
    bottom: ["rotateX(-90deg)", "center top", "rotateX(0deg)"],
    top: ["rotateX(90deg)", "center bottom", "rotateX(0deg)"],
  };
  const [from, origin, to] = map[side] ?? map.right;
  return [
    { transform: "perspective(1500px) " + from, transformOrigin: origin },
    { transform: "perspective(1500px) " + to, transformOrigin: origin },
  ];
}

const CORNERS = {
  tl: ["polygon(0% 0%,0% 0%,0% 0%)", "polygon(0% 0%,200% 0%,0% 200%)"],
  tr: ["polygon(100% 0%,100% 0%,100% 0%)", "polygon(100% 0%,-100% 0%,100% 200%)"],
  bl: ["polygon(0% 100%,0% 100%,0% 100%)", "polygon(0% 100%,200% 100%,0% -100%)"],
  br: ["polygon(100% 100%,100% 100%,100% 100%)", "polygon(100% 100%,-100% 100%,100% -100%)"],
};

export function transitionFrames(id, variant, width, height) {
  const w = Number.isFinite(width) && width > 0 ? width : 1280;
  const h = Number.isFinite(height) && height > 0 ? height : 720;
  const v = validVariant(id, variant) ? variant : defaultVariant(id);
  const random = rng(id.length * 7919 + w);
  switch (id) {
    case "wipe":
      return [{ clipPath: INSET_FROM[v] }, { clipPath: FULL_INSET }];
    case "uncover": {
      const f = FROM[v] ?? FROM.left;
      return [
        { clipPath: INSET_FROM[v], transform: "translate(" + f.x * 0.18 + "%," + f.y * 0.18 + "%)" },
        { clipPath: FULL_INSET, transform: "translate(0%,0%)" },
      ];
    }
    case "cover":
    case "push":
      return slideFrom(v);
    case "fade":
      return v === "black" ? [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }];
    case "cut":
      return v === "black" ? [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }];
    case "wheel":
      return clockFrames(v === "counter");
    case "bars":
      return stripFrames({ count: 10, vertical: v === "vertical", w, h, alternate: true });
    case "checkers":
      return cellFrames({ cols: 8, rows: 6, w, h, grow: 0.5, steps: 6, thr: (i, j) => ((i + j + (v === "down" ? 1 : 0)) % 2 === 0 ? 0 : 1) });
    case "shape":
      return v === "diamond"
        ? [{ clipPath: "polygon(50% 50%,50% 50%,50% 50%,50% 50%)" }, { clipPath: "polygon(50% -50%,150% 50%,50% 150%,-50% 50%)" }]
        : [{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }];
    case "iris":
      return [{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }];
    case "box":
      return [{ clipPath: "inset(50% 50% 50% 50%)" }, { clipPath: FULL_INSET }];
    case "wedge":
      return [{ clipPath: "polygon(50% 0%,50% 0%,50% 0%)" }, { clipPath: "polygon(50% 0%,500% 300%,-400% 300%)" }];
    case "venetian":
      return stripFrames({ count: 8, vertical: v === "vertical", w, h });
    case "venetian3d": {
      const strips = stripFrames({ count: 8, vertical: v === "vertical", w, h });
      const axis = v === "vertical" ? "rotateY" : "rotateX";
      return strips.map((f, k) => ({ ...f, transform: "perspective(900px) " + axis + "(" + (k === strips.length - 1 ? 0 : 16) + "deg)", opacity: k === strips.length - 1 ? 1 : 0.6 }));
    }
    case "dissolve": {
      const cells = [];
      for (let k = 0; k < 16 * 9; k += 1) cells.push(random());
      return cellFrames({ cols: 16, rows: 9, w, h, grow: 0.2, steps: 10, thr: (i, j) => cells[j * 16 + i] });
    }
    case "finedissolve": {
      const cells = [];
      for (let k = 0; k < 32 * 18; k += 1) cells.push(random());
      return cellFrames({ cols: 32, rows: 18, w, h, grow: 0.15, steps: 8, thr: (i, j) => cells[j * 32 + i] });
    }
    case "static": {
      const cells = [];
      for (let k = 0; k < 48 * 27; k += 1) cells.push(random());
      return cellFrames({ cols: 48, rows: 27, w, h, grow: 0.12, steps: 6, thr: (i, j) => cells[j * 48 + i] });
    }
    case "glitter": {
      const cells = [];
      for (let k = 0; k < 22 * 13; k += 1) cells.push(random());
      return cellFrames({ cols: 22, rows: 13, w, h, shape: "dot", grow: 0.25, steps: 10, thr: (i, j) => cells[j * 22 + i] });
    }
    case "honeycomb": {
      const radius = w / 14;
      const stepX = Math.sqrt(3) * radius;
      const stepY = 1.5 * radius;
      const cols = Math.ceil(w / stepX) + 2;
      const rows = Math.ceil(h / stepY) + 2;
      const cells = [];
      for (let k = 0; k < cols * rows; k += 1) cells.push(random());
      const frames = [];
      for (let s = 0; s <= 10; s += 1) {
        const p = s / 10;
        const parts = [];
        for (let j = 0; j < rows; j += 1) {
          for (let i = 0; i < cols; i += 1) {
            const f = clamp01((p - cells[j * cols + i] * 0.75) / 0.25);
            parts.push(hexPart((i - 0.5) * stepX + (j % 2 ? stepX / 2 : 0), (j - 0.5) * stepY, f * radius * 1.12));
          }
        }
        frames.push({ clipPath: pathOf(parts) });
      }
      return frames;
    }
    case "comb":
      return combFrames({ count: 12, vertical: v === "vertical", w, h });
    case "split":
      return v === "vertical"
        ? [{ clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: FULL_INSET }]
        : [{ clipPath: "inset(0% 50% 0% 50%)" }, { clipPath: FULL_INSET }];
    case "diagonal": {
      const [from, to] = CORNERS[v] ?? CORNERS.tl;
      return [{ clipPath: from }, { clipPath: to }];
    }
    case "tiles":
      return cellFrames({ cols: 8, rows: 5, w, h, grow: 0.35, steps: 10, thr: (i, j) => (i + j) / (8 + 5 - 2) });
    case "circles":
      return cellFrames({ cols: 6, rows: 4, w, h, shape: "circle", grow: 0.5, steps: 10, thr: (i, j) => (i + j) / (6 + 4 - 2) });
    case "helix":
      return stripFrames({ count: 10, vertical: true, w, h, stagger: true, steps: 12 });
    case "cube":
      return cubeFrames(v);
    case "fall":
      return [
        { transform: "translateY(-110%) rotate(-6deg)", transformOrigin: "left top" },
        { transform: "translateY(0%) rotate(0deg)", transformOrigin: "left top" },
      ];
    case "turnaround":
      return [{ transform: "perspective(1400px) rotateY(-180deg)" }, { transform: "perspective(1400px) rotateY(0deg)" }];
    case "turndown":
      return [
        { transform: "rotate(-90deg)", transformOrigin: "top left", opacity: 0 },
        { transform: "rotate(0deg)", transformOrigin: "top left", opacity: 1 },
      ];
    case "rochade":
      return [{ transform: "translateX(-70%) scale(0.5)" }, { transform: "translateX(0%) scale(1)" }];
    case "vortex":
      return [{ transform: "rotate(-540deg) scale(0)", opacity: 0 }, { transform: "rotate(0deg) scale(1)", opacity: 1 }];
    case "ripple":
      return [{ clipPath: "circle(0% at 50% 50%)", transform: "scale(1.15)" }, { clipPath: "circle(75% at 50% 50%)", transform: "scale(1)" }];
    case "newsflash":
      return [{ transform: "rotate(720deg) scale(0)", opacity: 0 }, { transform: "rotate(0deg) scale(1)", opacity: 1 }];
    case "random":
      return [{ opacity: 0 }, { opacity: 1 }];
    default:
      return [];
  }
}

const PREVIEW = {
  wipe: { clipPath: "inset(0% 45% 0% 0%)" },
  uncover: { clipPath: "inset(0% 45% 0% 0%)" },
  cover: { transform: "translate(35%,0%)" },
  push: { transform: "translate(35%,0%)" },
  fade: { opacity: 0.5 },
  shape: { clipPath: "circle(30% at 50% 50%)" },
  iris: { clipPath: "circle(30% at 50% 50%)" },
  box: { clipPath: "inset(25% 25% 25% 25%)" },
  wedge: { clipPath: "polygon(50% 0%,100% 0%,50% 100%,0% 0%)" },
  split: { clipPath: "inset(0% 30% 0% 30%)" },
  diagonal: { clipPath: "polygon(0% 0%,100% 0%,0% 100%)" },
  cube: { transform: "perspective(120px) rotateY(40deg)", transformOrigin: "left center" },
  fall: { transform: "translateY(-30%) rotate(-4deg)" },
  turnaround: { transform: "perspective(120px) rotateY(-55deg)" },
  turndown: { transform: "rotate(-30deg)", transformOrigin: "top left" },
  rochade: { transform: "translateX(-25%) scale(0.7)" },
  vortex: { transform: "rotate(-120deg) scale(0.6)" },
  ripple: { clipPath: "circle(30% at 50% 50%)" },
  newsflash: { transform: "rotate(200deg) scale(0.6)" },
  random: { opacity: 0.6 },
};

const previewCache = new Map();

export function transitionPreviewStyle(id) {
  if (id === "none" || !findTransition(id)) return {};
  if (PREVIEW[id]) return PREVIEW[id];
  if (previewCache.has(id)) return previewCache.get(id);
  const frames = transitionFrames(id, undefined, 44, 28);
  const mid = frames[Math.floor((frames.length - 1) / 2)] ?? {};
  const style = {};
  for (const [key, value] of Object.entries(mid)) if (key !== "offset") style[key] = value;
  previewCache.set(id, style);
  return style;
}

const EASING = { fall: "cubic-bezier(0.3, 1.5, 0.6, 1)", cut: "linear", cover: "ease-out", uncover: "ease-out" };

export function pickRandomTransition(random = Math.random) {
  const pool = TRANSITION_IDS.filter((id) => id !== "none" && id !== "random");
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

export function runTransition(el, transition) {
  if (!el || typeof el.animate !== "function" || !transition || transition.type === "none") return () => {};
  const rect = el.getBoundingClientRect();
  const type = transition.type === "random" ? pickRandomTransition() : transition.type;
  const variant = transition.type === "random" ? undefined : transition.variant;
  let ms = transitionMs(transition);
  if (type === "cut") ms = (variant ?? defaultVariant("cut")) === "black" ? Math.max(ms, 400) : 1;
  const options = { duration: ms, easing: EASING[type] ?? "ease-in-out" };
  try {
    const anim = el.animate(transitionFrames(type, variant, rect.width, rect.height), options);
    return () => anim.cancel();
  } catch {
    try {
      const anim = el.animate([{ opacity: 0 }, { opacity: 1 }], options);
      return () => anim.cancel();
    } catch {
      return () => {};
    }
  }
}
