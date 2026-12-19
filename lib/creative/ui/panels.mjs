// ALIMXL Creative - Floor 4 (Interface): dockable panel registry. status "ready" panels are rendered by CreativeEditor.
export const PANELS = Object.freeze([
  { id: "layers", title: "Layers", status: "ready", open: true },
  { id: "properties", title: "Properties & Transform", status: "ready", open: true },
  { id: "align", title: "Pathfinder & Align", status: "ready", open: true },
  { id: "swatches", title: "Color & Swatches", status: "ready", open: true },
  { id: "templates", title: "ALIMXL Templates", status: "ready", open: true },
  { id: "typography", title: "Fonts / Typography", status: "ready", open: true },
  { id: "artboards", title: "Artboards", status: "planned", open: false },
  { id: "stroke", title: "Stroke (caps, joins, dashes)", status: "planned", open: false },
  { id: "gradient", title: "Gradient", status: "planned", open: false },
  { id: "appearance", title: "Appearance", status: "planned", open: false },
  { id: "symbols", title: "Symbols", status: "planned", open: false },
  { id: "brushes", title: "Brushes", status: "planned", open: false },
  { id: "links", title: "Links (placed images)", status: "planned", open: false },
  { id: "separations", title: "Separations Preview", status: "planned", open: false },
]);
