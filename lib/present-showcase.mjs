const SANS = "Inter, 'Segoe UI', system-ui, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS_FONTS = { title: SANS, body: SANS, titlePptx: "Arial", bodyPptx: "Arial" };
const SERIF_FONTS = { title: SERIF, body: SANS, titlePptx: "Georgia", bodyPptx: "Arial" };

function chrome(o) {
  const font = o.mono ? "mono" : "sans";
  const d = [];
  if (o.grid) {
    for (const f of [0.2, 0.4, 0.6, 0.8]) {
      d.push({ type: "hline", x: 0, y: f, w: 1, sw: 0.08, fill: o.accent, opacity: 0.1 });
      d.push({ type: "box", x: f, y: 0, w: 0.0008, hu: 100, fill: o.accent, opacity: 0.1 });
    }
  }
  if (o.chip) {
    d.push({ type: "chip", only: "title", x: 0.052, y: 0.09, text: o.tag, size: 1.2, padx: 1.6, hu: 4.2, font, weight: 700, ls: o.mono ? 0.06 : 0, fill: o.chip.fill, stroke: o.chip.stroke, opacity: o.chip.opacity ?? 1, textFill: o.chip.text });
  } else {
    d.push({ type: "text", only: "title", x: 0.052, y: 0.12, text: o.tag, size: 1.2, font, weight: 700, ls: o.mono ? 0.08 : 0.04, fill: o.tagColor });
    if (o.topRule) d.push({ type: "hline", only: "title", x: 0.052, y: 0.15, w: 0.896, sw: 0.1, fill: o.topRule });
  }
  d.push({ type: "text", only: "title", x: 0.948, y: 0.12, text: "ALIMXL PRESENT", size: 1.1, font, weight: 600, ls: 0.06, anchor: "end", fill: o.brand });
  d.push({ type: "hline", x: 0.052, y: 0.915, w: 0.896, sw: 0.1, fill: o.footRule });
  d.push({ type: "text", x: 0.052, y: 0.962, text: o.foot, size: 1.1, font, weight: 500, ls: o.mono ? 0.08 : 0.05, fill: o.footColor ?? o.brand });
  return d;
}

function build(o) {
  const [x, y, w, ar] = o.art;
  return {
    id: o.id,
    name: o.name,
    group: "Presentation designs",
    background: o.bg,
    ...(o.grad ? { gradient: o.grad } : {}),
    title: o.title,
    text: o.text,
    sub: o.sub,
    accent: o.accent,
    hero: true,
    fonts: o.serif ? SERIF_FONTS : SANS_FONTS,
    art: { src: "/present-masters/" + o.id + ".webp", x, y, w, ar },
    decor: chrome(o),
  };
}

const LIST = [
  { id: "tech", name: "Technology & Innovation", bg: "#080C14", grad: "radial-gradient(circle at 70% 50%, #101C2E 0%, #080C14 72%)", title: "#FFFFFF", text: "#AEB7C4", sub: "#5BD6E0", accent: "#22D3EE", mono: true, tag: "01 // TECHNOLOGY & INNOVATION", tagColor: "#8FA3B8", topRule: "#243247", brand: "#8FA3B8", foot: "AI & INFRASTRUCTURE", footRule: "#243247", art: [0.52, 0.22, 0.46, 0.709] },
  { id: "corporate-strategy", name: "Corporate Strategy", serif: true, bg: "#F3F5F8", grad: "linear-gradient(135deg, #FFFFFF 0%, #ECEFF4 100%)", title: "#101D33", text: "#374151", sub: "#4B5563", accent: "#C9A227", chip: { fill: "#FFFFFF", stroke: "#CBD5E1", text: "#101D33" }, tag: "02 // CORPORATE STRATEGY & ENTERPRISE", brand: "#101D33", foot: "EXECUTIVE ROADMAP", footColor: "#6B7280", footRule: "#CBD5E1", art: [0.46, 0.23, 0.52, 0.638] },
  { id: "education", name: "Education", bg: "#FBFAF4", grad: "linear-gradient(135deg, #FFFFFF 0%, #F8F4E8 100%)", title: "#101A2C", text: "#374151", sub: "#D9622B", accent: "#F26B3A", chip: { fill: "#FFFFFF", stroke: "#D3DAE6", text: "#101A2C" }, tag: "03 // EDUCATION & INTERACTIVE LEARNING", brand: "#6B7280", foot: "PEDAGOGY & CURRICULUM", footRule: "#CBD5E1", art: [0.5, 0.18, 0.48, 0.75] },
  { id: "healthcare", name: "Healthcare & Biotech", bg: "#F5FAFB", grad: "linear-gradient(135deg, #FFFFFF 0%, #E8F4F6 100%)", title: "#0B2A40", text: "#334155", sub: "#0E8A93", accent: "#14B8C4", chip: { fill: "#EAF6F8", stroke: "#BEE3EA", text: "#0B2A40" }, tag: "04 // HEALTHCARE & BIOTECH", brand: "#64748B", foot: "CLINICAL INNOVATION", footRule: "#C9DEE3", art: [0.5, 0.17, 0.47, 0.826] },
  { id: "music", name: "Music & Arts", serif: true, bg: "#111016", grad: "linear-gradient(100deg, #0F0E13 0%, #16120F 42%, #5A3A10 72%, #6F1038 100%)", title: "#FFFFFF", text: "#D6D3D1", sub: "#F0A04B", accent: "#F0B44C", chip: { fill: "#FFFFFF", opacity: 0.08, stroke: "#4A4448", text: "#F3E7D3" }, tag: "05 // MUSIC & PERFORMING ARTS", brand: "#B8AFA6", foot: "MUSIC & PERFORMANCE", footColor: "#A8A29E", footRule: "#3A3436", art: [0.5, 0.17, 0.5, 0.821] },
  { id: "marketing", name: "Marketing & Brand", bg: "#0E0B24", grad: "radial-gradient(circle at 72% 45%, #1F1450 0%, #0E0B24 70%)", title: "#FFFFFF", text: "#C9C5E0", sub: "#F0368B", accent: "#C6F03A", chip: { fill: "none", stroke: "#E83E8C", text: "#FFFFFF" }, tag: "06 // MARKETING & BRAND STRATEGY", brand: "#9A96B8", foot: "BRAND GROWTH & CAMPAIGNS", footRule: "#2B2650", art: [0.54, 0.2, 0.43, 0.824] },
  { id: "finance", name: "Finance & Economics", serif: true, bg: "#0D241A", grad: "linear-gradient(135deg, #0B1F16 0%, #14402E 62%, #1E4A35 100%)", title: "#FFFFFF", text: "#D5E8DD", sub: "#4FC38A", accent: "#D8B24F", chip: { fill: "#1F5C40", stroke: "none", text: "#FFFFFF" }, tag: "07 // FINANCE & ECONOMIC ANALYSIS", brand: "#8FB5A0", foot: "ECONOMIC FORECAST", footColor: "#9DB8A8", footRule: "#D8B24F", art: [0.49, 0.2, 0.47, 0.766] },
  { id: "science", name: "Science & Research", mono: true, bg: "#060E1B", grad: "radial-gradient(circle at 66% 50%, #0F2A42 0%, #060E1B 70%)", title: "#FFFFFF", text: "#A5B4C4", sub: "#5ED8E8", accent: "#22D3EE", chip: { fill: "#0E1C2E", stroke: "#2A3F55", text: "#7FE3F0" }, tag: "08 // SCIENTIFIC RESEARCH & DISCOVERY", brand: "#8FA3B8", foot: "QUANTUM & PHYSICS RESEARCH", footRule: "#1F3347", art: [0.45, 0.17, 0.52, 0.768] },
  { id: "hr", name: "People & Talent", bg: "#F6F4EA", title: "#1B2A4A", text: "#4A4036", sub: "#B35C3C", accent: "#C8603A", chip: { fill: "#EDE4D3", stroke: "none", text: "#1B2A4A" }, tag: "09 // HUMAN RESOURCES & TALENT MANAGEMENT", brand: "#6B5F52", foot: "TALENT & WORKPLACE CULTURE", footRule: "#D9D2C0", art: [0.48, 0.21, 0.47, 0.802] },
  { id: "environment", name: "Environment", bg: "#F2F9F3", grad: "linear-gradient(135deg, #FFFFFF 0%, #E3F1E6 100%)", title: "#0B3B26", text: "#24402F", sub: "#23864D", accent: "#2E9E5B", chip: { fill: "#D9ECDD", stroke: "#B9D8C1", text: "#0B3B26" }, tag: "10 // ENVIRONMENT & SUSTAINABLE DEVELOPMENT", brand: "#4B6B57", foot: "SUSTAINABILITY & ESG", footRule: "#C5DCCB", art: [0.48, 0.19, 0.48, 0.85] },
  { id: "engineering", name: "Engineering & Cities", mono: true, grid: true, bg: "#0B1A30", grad: "linear-gradient(135deg, #0A1830 0%, #112B4A 100%)", title: "#FFFFFF", text: "#C5D2E3", sub: "#E8EEF6", accent: "#5BC8F5", tag: "11 // ENGINEERING & URBAN PLANNING", tagColor: "#9FB4CC", topRule: "#2B4666", brand: "#9FB4CC", foot: "SMART INFRASTRUCTURE & URBAN DESIGN", footRule: "#2B4666", art: [0.48, 0.19, 0.5, 0.664] },
  { id: "agritech", name: "Agritech & Food", bg: "#F7F4EA", title: "#101410", text: "#2B2B2B", sub: "#3E5A2D", accent: "#2F6B3A", tag: "12 // FOOD SCIENCE & AGRITECH", tagColor: "#2F6B3A", topRule: "#2F6B3A", brand: "#1F2937", foot: "AGRITECH & FOOD INNOVATION", footRule: "#C9D3B9", art: [0.51, 0.24, 0.45, 0.75] },
  { id: "aerospace", name: "Aerospace & Space", mono: true, bg: "#07111D", grad: "linear-gradient(160deg, #060C16 0%, #0B1B33 100%)", title: "#FFFFFF", text: "#B6C4D6", sub: "#C9D6E6", accent: "#38BDF8", tag: "13 // AEROSPACE & SPACE EXPLORATION", tagColor: "#9FB4CC", topRule: "#233A55", brand: "#9FB4CC", foot: "AEROSPACE & ORBITAL RESEARCH", footRule: "#233A55", art: [0.52, 0.18, 0.48, 0.961] },
  { id: "cyber", name: "Cybersecurity", mono: true, bg: "#0A0E18", grad: "radial-gradient(circle at 66% 46%, #12273F 0%, #0A0E18 70%)", title: "#FFFFFF", text: "#A7B0BC", sub: "#A7B0BC", accent: "#4FD1E8", tag: "14 // CYBERSECURITY & NETWORK DEFENSE", tagColor: "#4FD1E8", brand: "#8FA3B8", foot: "CYBER DEFENSE & DATA SECURITY", footRule: "#243247", art: [0.5, 0.19, 0.46, 0.844] },
  { id: "tourism", name: "Tourism & Hospitality", bg: "#F9F5E7", title: "#12213A", text: "#3D4757", sub: "#243247", accent: "#E07A5F", tag: "15 // TOURISM & HOSPITALITY", tagColor: "#12213A", topRule: "#12213A", brand: "#12213A", foot: "GLOBAL TOURISM & HOSPITALITY", footRule: "#C9C2AE", art: [0.51, 0.24, 0.45, 0.775] },
];

export const SHOWCASE_MASTERS = LIST.map(build);
