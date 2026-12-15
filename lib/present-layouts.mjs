const GAP = 0.02;
const AREA = { x: 0.06, y: 0.27, w: 0.88, h: 0.65 };
const MAIN = { x: 0.06, y: 0.06, w: 0.76, h: 0.86 };

const r4 = (v) => Math.round(v * 10000) / 10000;
const region = (role, x, y, w, h) => ({ role, x: r4(x), y: r4(y), w: r4(w), h: r4(h) });
const TITLE = region("title", 0.06, 0.06, 0.88, 0.16);
const VTITLE = region("vtitle", 0.84, 0.06, 0.1, 0.86);

function cells(cols, rows, box = AREA) {
  const w = (box.w - GAP * (cols - 1)) / cols;
  const h = (box.h - GAP * (rows - 1)) / rows;
  const out = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      out.push(region("body", box.x + c * (w + GAP), box.y + r * (h + GAP), w, h));
    }
  }
  return out;
}

const halfW = (AREA.w - GAP) / 2;
const LEFT = { x: AREA.x, y: AREA.y, w: halfW, h: AREA.h };
const RIGHT = { x: AREA.x + halfW + GAP, y: AREA.y, w: halfW, h: AREA.h };
const halfH = (AREA.h - GAP) / 2;
const TOP = { x: AREA.x, y: AREA.y, w: AREA.w, h: halfH };
const BOTTOM = { x: AREA.x, y: AREA.y + halfH + GAP, w: AREA.w, h: halfH };

const wideW = (AREA.w - GAP) * 0.64;
const sideW = AREA.w - GAP - wideW;
const WIDE_L = { x: AREA.x, y: AREA.y, w: wideW, h: AREA.h };
const SIDE_R = { x: AREA.x + wideW + GAP, y: AREA.y, w: sideW, h: AREA.h };
const SIDE_L = { x: AREA.x, y: AREA.y, w: sideW, h: AREA.h };
const WIDE_R = { x: AREA.x + sideW + GAP, y: AREA.y, w: wideW, h: AREA.h };
const bannerH = (AREA.h - GAP) * 0.55;
const BANNER = { x: AREA.x, y: AREA.y, w: AREA.w, h: bannerH };
const STRIP = { x: AREA.x, y: AREA.y + bannerH + GAP, w: AREA.w, h: AREA.h - GAP - bannerH };

export const LAYOUT_DEFS = [
  { id: "blank", name: "Blank Slide", regions: [] },
  {
    id: "title",
    name: "Title Slide",
    regions: [region("title", 0.1, 0.25, 0.8, 0.28), region("subtitle", 0.1, 0.6, 0.8, 0.2)],
  },
  { id: "content", name: "Title, Content", regions: [TITLE, ...cells(1, 1)] },
  { id: "two-content", name: "Title and 2 Content", regions: [TITLE, ...cells(2, 1)] },
  { id: "title-only", name: "Title Only", regions: [TITLE] },
  { id: "centered", name: "Centered Text", regions: [region("body", 0.1, 0.2, 0.8, 0.6)] },
  {
    id: "two-left-one-right",
    name: "Title, 2 Content and Content",
    regions: [TITLE, ...cells(1, 2, LEFT), ...cells(1, 1, RIGHT)],
  },
  {
    id: "one-left-two-right",
    name: "Title, Content and 2 Content",
    regions: [TITLE, ...cells(1, 1, LEFT), ...cells(1, 2, RIGHT)],
  },
  {
    id: "two-over-one",
    name: "Title, 2 Content over Content",
    regions: [TITLE, ...cells(2, 1, TOP), ...cells(1, 1, BOTTOM)],
  },
  {
    id: "one-over-one",
    name: "Title, Content over Content",
    regions: [TITLE, ...cells(1, 1, TOP), ...cells(1, 1, BOTTOM)],
  },
  { id: "four", name: "Title, 4 Content", regions: [TITLE, ...cells(2, 2)] },
  { id: "six", name: "Title, 6 Content", regions: [TITLE, ...cells(3, 2)] },
  { id: "vtitle-two", name: "Vertical Title, Text, Chart", regions: [VTITLE, ...cells(1, 2, MAIN)] },
  { id: "vtitle-one", name: "Vertical Title, Vertical Text", regions: [VTITLE, ...cells(1, 1, MAIN)] },
  { id: "title-vtext", name: "Title, Vertical Text", regions: [TITLE, ...cells(1, 1)] },
  { id: "title-columns", name: "Title, Vertical Text, Clipart", regions: [TITLE, ...cells(2, 1)] },
  { id: "three", name: "Title, 3 Content", regions: [TITLE, ...cells(3, 1)] },
  { id: "wide-side", name: "Title, Wide Content and Side Content", regions: [TITLE, ...cells(1, 1, WIDE_L), ...cells(1, 1, SIDE_R)] },
  { id: "side-wide", name: "Title, Side Content and Wide Content", regions: [TITLE, ...cells(1, 1, SIDE_L), ...cells(1, 1, WIDE_R)] },
  { id: "one-over-three", name: "Title, Content over 3 Content", regions: [TITLE, ...cells(1, 1, BANNER), ...cells(3, 1, STRIP)] },
  {
    id: "section",
    name: "Section Header",
    hidden: true,
    regions: [region("title", 0.1, 0.3, 0.8, 0.25), region("body", 0.1, 0.62, 0.8, 0.2)],
  },
];

export const GALLERY_LAYOUTS = LAYOUT_DEFS.filter((def) => !def.hidden);

export function getLayoutDef(id) {
  return LAYOUT_DEFS.find((def) => def.id === id) ?? LAYOUT_DEFS.find((def) => def.id === "content");
}

export function bodySlots(id) {
  return getLayoutDef(id).regions.filter((region) => region.role === "body").length;
}
