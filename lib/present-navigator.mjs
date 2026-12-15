const SHAPE_NAMES = { rect: "Rectangle", ellipse: "Circle", arrow: "Arrow" };

function matches(text, query) {
  return typeof text === "string" && text.toLowerCase().includes(query);
}

export function slideLabel(slide, index) {
  const name = typeof slide?.name === "string" ? slide.name.trim() : "";
  if (name) return name;
  const title = typeof slide?.title === "string" ? slide.title.trim() : "";
  return title || `Slide ${index + 1}`;
}

export function elementLabel(el) {
  const name = typeof el?.name === "string" ? el.name.trim() : "";
  if (name) return name;
  if (el?.type === "image") {
    const alt = typeof el.alt === "string" ? el.alt.trim() : "";
    return alt || "Picture";
  }
  return Object.hasOwn(SHAPE_NAMES, el?.kind) ? SHAPE_NAMES[el.kind] : "Shape";
}

export function filterSlides(deck, query) {
  const q = String(query ?? "").trim().toLowerCase();
  const out = [];
  deck.slides.forEach((slide, index) => {
    const label = slideLabel(slide, index);
    if (q) {
      const hit =
        matches(label, q) ||
        matches(slide.title, q) ||
        (Array.isArray(slide.body) && slide.body.some((line) => matches(line, q))) ||
        (Array.isArray(slide.more) && slide.more.some((cell) => Array.isArray(cell) && cell.some((line) => matches(line, q)))) ||
        matches(slide.notes, q);
      if (!hit) return;
    }
    out.push({ index, label });
  });
  return out;
}

export function filterElements(slide, query) {
  const q = String(query ?? "").trim().toLowerCase();
  const list = Array.isArray(slide?.elements) ? slide.elements : [];
  const out = [];
  for (const el of list) {
    const label = elementLabel(el);
    if (q && !matches(label, q)) continue;
    out.push({ id: el.id, label, type: el.type });
  }
  return out;
}
