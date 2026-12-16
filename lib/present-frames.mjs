export const FRAME_ROLES = ["title", "body"];
export const MIN_FRAME = 0.05;

const r4 = (v) => Math.round(v * 10000) / 10000;

export function cleanFrame(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { x, y, w, h } = raw;
  if (![x, y, w, h].every((v) => typeof v === "number" && Number.isFinite(v))) return null;
  const fw = Math.min(1, Math.max(MIN_FRAME, w));
  const fh = Math.min(1, Math.max(MIN_FRAME, h));
  const fx = Math.min(1 - fw, Math.max(0, x));
  const fy = Math.min(1 - fh, Math.max(0, y));
  return { x: r4(fx), y: r4(fy), w: r4(fw), h: r4(fh) };
}

export function cleanFrames(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const role of FRAME_ROLES) {
    const frame = cleanFrame(raw[role]);
    if (frame) out[role] = frame;
  }
  return out;
}

export function framesField(raw) {
  const clean = cleanFrames(raw);
  return Object.keys(clean).length ? { frames: clean } : {};
}

function sameFrame(a, b) {
  return !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

export function setSlideFrame(deck, index, role, frame) {
  if (!Number.isInteger(index) || index < 0 || index >= deck.slides.length) return deck;
  if (!FRAME_ROLES.includes(role)) return deck;
  const slide = deck.slides[index];
  const current = cleanFrames(slide.frames);
  const next = { ...current };
  if (frame === null) {
    if (!(role in next)) return deck;
    delete next[role];
  } else {
    const clean = cleanFrame(frame);
    if (!clean || sameFrame(current[role], clean)) return deck;
    next[role] = clean;
  }
  const slides = deck.slides.slice();
  const updated = { ...slide };
  if (Object.keys(next).length) updated.frames = next;
  else delete updated.frames;
  slides[index] = updated;
  return { ...deck, slides };
}

export function resetSlideFrames(deck, index) {
  if (!Number.isInteger(index) || index < 0 || index >= deck.slides.length) return deck;
  if (!deck.slides[index].frames) return deck;
  const slides = deck.slides.slice();
  const updated = { ...slides[index] };
  delete updated.frames;
  slides[index] = updated;
  return { ...deck, slides };
}
