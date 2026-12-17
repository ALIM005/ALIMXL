import type { CSSProperties } from "react";
import { Database, FileSpreadsheet, FileText, Globe, PenTool, Presentation } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// One icon map for every New menu (Write, Spreadsheet, Present).
// Keys come from lib/document-types.mjs. Keys not listed here use the generic document icon.
const ICONS: Record<string, LucideIcon> = {
  text: FileText,
  sheet: FileSpreadsheet,
  slides: Presentation,
  draw: PenTool,
  database: Database,
  html: Globe,
};

export function DocumentTypeIcon({ icon, size = 16 }: { icon: string; size?: number }) {
  const Icon = ICONS[icon] ?? FileText;
  return <Icon size={size} />;
}

const SOON_STYLE: CSSProperties = {
  marginLeft: "auto",
  paddingLeft: 10,
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
  color: "#8A8886",
  whiteSpace: "nowrap",
};

export function SoonBadge() {
  return (
    <span style={SOON_STYLE} title="Coming soon">
      Soon
    </span>
  );
}
