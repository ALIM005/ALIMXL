// Single source of truth for the "New" document types (LibreOffice-style).
// To add or enable a module: edit ONE entry here. Every New menu reads this list.
// `path` decides availability: a string means the module exists, null means "soon".

const RAW = [
  { id: "text", label: "Text Document", color: "#1687E8", icon: "text", path: "/write?new=1" },
  { id: "spreadsheet", label: "Spreadsheet", color: "#159447", icon: "sheet", path: "/", shortcut: "Ctrl+N" },
  { id: "presentation", label: "Presentation", color: "#F07826", icon: "slides", path: "/present?new=1" },
  { id: "drawing", label: "Drawing", color: "#DFA600", icon: "draw", path: "/draw?new=1" },
  { id: "formula", label: "Formula", color: "#E74747", icon: "formula", path: "/formula?new=1" },
  { id: "database", label: "Database", color: "#B53FD1", icon: "database", path: "/database?new=1" },
  { id: "html", label: "HTML Document", color: "#079BC6", icon: "html", path: "/html?new=1" },
  { id: "xml-form", label: "XML Form Document", color: "#1595CF", icon: "form", path: "/xml-form?new=1" },
  { id: "labels", label: "Labels", color: "#1687E8", icon: "labels", path: "/labels?new=1" },
  { id: "business-cards", label: "Business Cards", color: "#1687E8", icon: "cards", path: "/business-cards?new=1" },
  { id: "master", label: "Master Document", color: "#505050", icon: "master", path: "/master?new=1" },
];

export const DEFAULT_DOCUMENT_COLOR = "#697586";

export const DOCUMENT_TYPES = Object.freeze(
  RAW.map((d) =>
    Object.freeze({
      id: d.id,
      label: d.label,
      color: d.color,
      icon: d.icon,
      path: d.path,
      shortcut: d.shortcut,
      status: d.path ? "available" : "soon",
    }),
  ),
);

export const TEMPLATES_ENTRY = Object.freeze({
  label: "Templates...",
  color: DEFAULT_DOCUMENT_COLOR,
  shortcut: "Ctrl+Shift+N",
});

export function documentColorFor(label) {
  const hit = DOCUMENT_TYPES.find((d) => d.label === label);
  return hit ? hit.color : DEFAULT_DOCUMENT_COLOR;
}

export function documentIconFor(label) {
  const hit = DOCUMENT_TYPES.find((d) => d.label === label);
  return hit ? hit.icon : "text";
}
