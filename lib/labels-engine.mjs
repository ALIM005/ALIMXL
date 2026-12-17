// Grid layout engine for Labels and Business Cards.
// Pure millimetre geometry: paper, margins, gutters and per-page item slots.
// Both /labels and /business-cards read from here so one fix serves both.

export const PAPER_SIZES = Object.freeze({
  a4: Object.freeze({ id: "a4", label: "A4", widthMm: 210, heightMm: 297 }),
  letter: Object.freeze({ id: "letter", label: "Letter", widthMm: 215.9, heightMm: 279.4 }),
  a5: Object.freeze({ id: "a5", label: "A5", widthMm: 148, heightMm: 210 }),
});

export const LABEL_PRESETS = Object.freeze([
  Object.freeze({ id: "avery-l7160", label: "Avery L7160 (3 x 7)", paper: "a4", columns: 3, rows: 7,
    marginTopMm: 12.9, marginLeftMm: 4.65, widthMm: 63.5, heightMm: 38.1, gapXMm: 2.5, gapYMm: 0 }),
  Object.freeze({ id: "avery-l7163", label: "Avery L7163 (2 x 7)", paper: "a4", columns: 2, rows: 7,
    marginTopMm: 12.9, marginLeftMm: 4.65, widthMm: 99.1, heightMm: 38.1, gapXMm: 2.5, gapYMm: 0 }),
  Object.freeze({ id: "avery-l7651", label: "Avery L7651 (5 x 13)", paper: "a4", columns: 5, rows: 13,
    marginTopMm: 10.7, marginLeftMm: 4.65, widthMm: 38.1, heightMm: 21.2, gapXMm: 2.5, gapYMm: 0 }),
  Object.freeze({ id: "business-card-85x54", label: "Business card 85 x 54 (2 x 5)", paper: "a4", columns: 2, rows: 5,
    marginTopMm: 13.5, marginLeftMm: 10, widthMm: 85, heightMm: 54, gapXMm: 10, gapYMm: 0 }),
  Object.freeze({ id: "business-card-90x50", label: "Business card 90 x 50 (2 x 5)", paper: "a4", columns: 2, rows: 5,
    marginTopMm: 15, marginLeftMm: 10, widthMm: 90, heightMm: 50, gapXMm: 10, gapYMm: 0 }),
]);

export function paperFor(id) {
  const paper = PAPER_SIZES[String(id || "").toLowerCase()];
  if (!paper) throw new Error(`Unknown paper size: ${id}`);
  return paper;
}

export function presetFor(id) {
  const preset = LABEL_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown label preset: ${id}`);
  return preset;
}

// Axis slots: start at margin, step width + gap, keep only slots that fit on the page.
function axisSlots(startMm, sizeMm, gapMm, count, limitMm) {
  const slots = [];
  for (let i = 0; i < count; i += 1) {
    const offset = startMm + i * (sizeMm + gapMm);
    if (offset + sizeMm > limitMm + 0.01) break;
    slots.push(offset);
  }
  return slots;
}

export function layoutSlots(preset) {
  const paper = paperFor(preset.paper);
  const xs = axisSlots(preset.marginLeftMm, preset.widthMm, preset.gapXMm, preset.columns, paper.widthMm);
  const ys = axisSlots(preset.marginTopMm, preset.heightMm, preset.gapYMm, preset.rows, paper.heightMm);
  const slots = [];
  ys.forEach((y, row) => {
    xs.forEach((x, column) => {
      slots.push(Object.freeze({
        index: slots.length, row, column, xMm: x, yMm: y,
        widthMm: preset.widthMm, heightMm: preset.heightMm,
      }));
    });
  });
  return Object.freeze({ paper, slots: Object.freeze(slots), perPage: slots.length });
}

export function pageCount(itemCount, perPage) {
  if (!Number.isFinite(itemCount) || itemCount < 0) throw new Error("itemCount must be a non-negative number");
  if (!perPage) throw new Error("perPage must be positive");
  return Math.ceil(itemCount / perPage);
}

// Build the sheets for a print run. An optional startSlot lets a partly used
// sheet continue where the previous run stopped (LibreOffice-style).
export function buildSheets(items, preset, options = {}) {
  const { startSlot = 0 } = options;
  const { slots, perPage, paper } = layoutSlots(preset);
  const list = Array.isArray(items) ? items : [];
  if (!Number.isInteger(startSlot) || startSlot < 0 || startSlot >= perPage) {
    throw new Error(`startSlot must be an integer from 0 to ${perPage - 1}`);
  }
  const sheets = [];
  let cursor = 0;
  let firstSlot = startSlot;
  while (cursor < list.length) {
    const offset = sheets.length === 0 ? firstSlot : 0;
    const capacity = perPage - offset;
    const chunk = list.slice(cursor, cursor + capacity);
    const used = chunk.map((item, k) => Object.freeze({ ...slots[offset + k], item }));
    sheets.push(Object.freeze({ paper, slots: Object.freeze(used), number: sheets.length + 1 }));
    cursor += chunk.length;
    firstSlot = 0;
  }
  return Object.freeze(sheets);
}

export function millimetresToPoints(mm) {
  return (mm * 72) / 25.4;
}

export function sheetSizePoints(preset) {
  const { paper } = layoutSlots(preset);
  return Object.freeze({
    width: millimetresToPoints(paper.widthMm),
    height: millimetresToPoints(paper.heightMm),
    marginTop: millimetresToPoints(preset.marginTopMm),
    marginLeft: millimetresToPoints(preset.marginLeftMm),
    slotWidth: millimetresToPoints(preset.widthMm),
    slotHeight: millimetresToPoints(preset.heightMm),
    gapX: millimetresToPoints(preset.gapXMm),
    gapY: millimetresToPoints(preset.gapYMm),
  });
}
