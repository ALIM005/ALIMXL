export const DOCK_PANELS = [
  { id: "properties", label: "Properties", ready: true },
  { id: "styles", label: "Styles", ready: false },
  { id: "gallery", label: "Gallery", ready: false },
  { id: "navigator", label: "Navigator", ready: false },
  { id: "shapes", label: "Shapes", ready: false },
  { id: "transition", label: "Slide Transition", ready: true },
  { id: "animation", label: "Animation", ready: false },
  { id: "master", label: "Master Slides", ready: false },
];

export const DEFAULT_PANEL = "properties";

export function readyPanels() {
  return DOCK_PANELS.filter((panel) => panel.ready);
}

export function normalizePanel(id) {
  return typeof id === "string" && readyPanels().some((panel) => panel.id === id) ? id : DEFAULT_PANEL;
}

export function nextPanel(current, delta) {
  const list = readyPanels();
  const at = list.findIndex((panel) => panel.id === current);
  const from = at < 0 ? 0 : at;
  const step = delta < 0 ? -1 : 1;
  return list[(from + step + list.length) % list.length].id;
}
