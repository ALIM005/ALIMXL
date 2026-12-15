const r1 = (v) => Math.round(v * 10) / 10;

function pts(list) {
  return "M" + list.map(([x, y]) => r1(x) + "," + r1(y)).join(" L") + " Z";
}

function circle(cx, cy, r) {
  return "M" + (cx - r) + "," + cy + " A" + r + "," + r + " 0 1,0 " + (cx + r) + "," + cy + " A" + r + "," + r + " 0 1,0 " + (cx - r) + "," + cy + " Z";
}

function fit(list) {
  const xs = list.map((p) => p[0]);
  const ys = list.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return list.map(([x, y]) => [((x - x0) / (x1 - x0)) * 100, ((y - y0) / (y1 - y0)) * 100]);
}

function starPath(n, inner) {
  const list = [];
  for (let i = 0; i < n * 2; i += 1) {
    const r = i % 2 === 0 ? 1 : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    list.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts(fit(list));
}

function sunPath() {
  const parts = [];
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    const d = Math.PI / 13;
    parts.push(
      pts([
        [50 + Math.cos(a - d) * 34, 50 + Math.sin(a - d) * 34],
        [50 + Math.cos(a) * 50, 50 + Math.sin(a) * 50],
        [50 + Math.cos(a + d) * 34, 50 + Math.sin(a + d) * 34],
      ]),
    );
  }
  parts.push(circle(50, 50, 25));
  return parts.join(" ");
}

function gearPath(n) {
  const list = [];
  const step = (2 * Math.PI) / n;
  for (let k = 0; k < n; k += 1) {
    const a = k * step - Math.PI / 2;
    for (const [f, r] of [[-0.3, 40], [-0.14, 50], [0.14, 50], [0.3, 40]]) {
      const t = a + f * step;
      list.push([50 + Math.cos(t) * r, 50 + Math.sin(t) * r]);
    }
  }
  return pts(list) + " " + circle(50, 50, 14);
}

function def(cat, id, label, pptx, path, size, extra = {}) {
  return { id, label, pptx, path, size, cat, ...extra };
}

const DISK = "M0,12 C0,0 100,0 100,12 V88 C100,100 0,100 0,88 Z";

export const SHAPE_CATEGORIES = [
  { id: "lines", label: "Lines and Arrows" },
  { id: "basic", label: "Basic Shapes" },
  { id: "symbols", label: "Symbol Shapes" },
  { id: "arrows", label: "Block Arrows" },
  { id: "flow", label: "Flowchart" },
  { id: "callouts", label: "Callouts" },
  { id: "stars", label: "Stars" },
];

export const SHAPES = [
  def("basic", "rect", "Rectangle", "rect", "M0,0 H100 V100 H0 Z", [320, 216]),
  def("basic", "ellipse", "Circle", "ellipse", "M0,50 A50,50 0 1,0 100,50 A50,50 0 1,0 0,50 Z", [320, 216]),
  def("arrows", "arrow", "Arrow", "rightArrow", "M0,30 L62,30 L62,0 L100,50 L62,100 L62,70 L0,70 Z", [384, 100.8]),
  def("lines", "line", "Line", "line", "M0,50 H100", [384, 24], { line: true }),
  def("basic", "triangle", "Triangle", "triangle", "M50,0 L100,100 L0,100 Z", [260, 240]),
  def("basic", "rtriangle", "Right triangle", "rtTriangle", "M0,0 L100,100 L0,100 Z", [260, 240]),
  def("basic", "diamond", "Diamond", "diamond", "M50,0 L100,50 L50,100 L0,50 Z", [260, 240]),
  def("basic", "pentagon", "Pentagon", "pentagon", "M50,0 L100,38 L81,100 L19,100 L0,38 Z", [240, 240]),
  def("basic", "hexagon", "Hexagon", "hexagon", "M25,0 L75,0 L100,50 L75,100 L25,100 L0,50 Z", [240, 240]),
  def("stars", "star", "Star", "star5", "M50,0 L61,35 L98,36 L68,57 L79,92 L50,71 L21,92 L32,57 L2,36 L39,35 Z", [240, 240]),
  def("symbols", "heart", "Heart", "heart", "M50,30 C50,15 40,0 25,0 C10,0 0,12 0,28 C0,60 35,80 50,100 C65,80 100,60 100,28 C100,12 90,0 75,0 C60,0 50,15 50,30 Z", [260, 240]),
  def("basic", "plus", "Plus", "plus", "M25,0 L75,0 L75,25 L100,25 L100,75 L75,75 L75,100 L25,100 L25,75 L0,75 L0,25 L25,25 Z", [200, 200]),
  def("arrows", "chevron", "Chevron", "chevron", "M0,0 L50,0 L100,50 L50,100 L0,100 L50,50 Z", [200, 200]),
  def("callouts", "callout", "Callout", "wedgeRectCallout", "M0,0 H100 V100 H41.67 L29.17,112.5 L16.67,100 H0 Z", [360, 200]),

  def("lines", "dashline", "Dashed line", "line", "M0,50 H100", [384, 24], { line: true, dash: "dash" }),
  def("lines", "dotline", "Dotted line", "line", "M0,50 H100", [384, 24], { line: true, dash: "dot" }),
  def("lines", "linearrow", "Line with arrow", "line", "M92,0 L100,50 L92,100 Z", [384, 24], { line: true, heads: "end" }),
  def("lines", "linearrow2", "Double arrow line", "line", "M92,0 L100,50 L92,100 Z M8,0 L0,50 L8,100 Z", [384, 24], { line: true, heads: "both" }),

  def("basic", "roundrect", "Rounded rectangle", "roundRect", "M16,0 H84 Q100,0 100,16 V84 Q100,100 84,100 H16 Q0,100 0,84 V16 Q0,0 16,0 Z", [320, 216]),
  def("basic", "octagon", "Octagon", "octagon", "M29.3,0 H70.7 L100,29.3 V70.7 L70.7,100 H29.3 L0,70.7 V29.3 Z", [240, 240]),
  def("basic", "trapezoid", "Trapezoid", "trapezoid", "M20,0 H80 L100,100 H0 Z", [300, 200]),
  def("basic", "parallelogram", "Parallelogram", "parallelogram", "M25,0 H100 L75,100 H0 Z", [300, 200]),
  def("basic", "frame", "Frame", "frame", "M0,0 H100 V100 H0 Z M12.5,12.5 V87.5 H87.5 V12.5 Z", [320, 216], { evenodd: true }),
  def("basic", "donut", "Ring", "donut", circle(50, 50, 50) + " " + circle(50, 50, 25), [240, 240], { evenodd: true }),
  def("basic", "cylinder", "Cylinder", "can", DISK, [200, 260]),
  def("basic", "blockarc", "Block arc", "blockArc", "M0,50 A50,50 0 0,1 100,50 L75,50 A25,25 0 0,0 25,50 Z", [320, 160]),

  def("symbols", "smiley", "Smiley face", "smileyFace", circle(50, 50, 50) + " " + circle(33, 38, 6) + " " + circle(67, 38, 6) + " M24,60 Q50,92 76,60 Q50,78 24,60 Z", [240, 240], { evenodd: true }),
  def("symbols", "sun", "Sun", "sun", sunPath(), [240, 240]),
  def("symbols", "moon", "Moon", "moon", "M100,0 C45,0 0,22 0,50 C0,78 45,100 100,100 C65,85 50,70 50,50 C50,30 65,15 100,0 Z", [160, 240]),
  def("symbols", "bolt", "Lightning bolt", "lightningBolt", "M40,0 L75,0 L55,35 L90,35 L25,100 L42,55 L10,55 Z", [200, 260]),
  def("symbols", "gear", "Gear", "gear6", gearPath(6), [240, 240], { evenodd: true }),
  def("symbols", "cloud", "Cloud", "cloud", "M25,72 C8,72 0,57 10,47 C5,31 20,22 33,27 C38,10 62,6 70,21 C84,13 99,30 91,45 C99,56 94,73 80,72 C75,86 52,89 46,77 C38,86 25,83 25,72 Z", [300, 200]),
  def("symbols", "nosmoking", "No symbol", "noSmoking", circle(50, 50, 50) + " " + circle(50, 50, 40) + " " + pts([[26.3, 17.8], [82.2, 73.7], [73.7, 82.2], [17.8, 26.3]]), [240, 240], { evenodd: true }),

  def("stars", "star4", "4-point star", "star4", starPath(4, 0.38), [240, 240]),
  def("stars", "star6", "6-point star", "star6", starPath(6, 0.58), [240, 240]),
  def("stars", "star8", "8-point star", "star8", starPath(8, 0.72), [240, 240]),

  def("arrows", "leftarrow", "Left arrow", "leftArrow", "M100,30 L38,30 L38,0 L0,50 L38,100 L38,70 L100,70 Z", [384, 100.8]),
  def("arrows", "uparrow", "Up arrow", "upArrow", "M30,100 L30,38 L0,38 L50,0 L100,38 L70,38 L70,100 Z", [160, 288]),
  def("arrows", "downarrow", "Down arrow", "downArrow", "M30,0 L70,0 L70,62 L100,62 L50,100 L0,62 L30,62 Z", [160, 288]),
  def("arrows", "leftrightarrow", "Left-right arrow", "leftRightArrow", "M0,50 L25,0 L25,30 L75,30 L75,0 L100,50 L75,100 L75,70 L25,70 L25,100 Z", [384, 120]),
  def("arrows", "updownarrow", "Up-down arrow", "upDownArrow", "M50,0 L100,25 L70,25 L70,75 L100,75 L50,100 L0,75 L30,75 L30,25 L0,25 Z", [160, 288]),
  def("arrows", "quadarrow", "Four-way arrow", "quadArrow", "M50,0 L68,18 L58,18 L58,42 L82,42 L82,32 L100,50 L82,68 L82,58 L58,58 L58,82 L68,82 L50,100 L32,82 L42,82 L42,58 L18,58 L18,68 L0,50 L18,32 L18,42 L42,42 L42,18 L32,18 Z", [240, 240]),
  def("arrows", "bentarrow", "Bent arrow", "bentArrow", "M0,100 V45 C0,30 10,25 25,25 H65 V0 L100,35 L65,70 V50 H30 C26,50 25,52 25,56 V100 Z", [260, 240]),
  def("arrows", "homeplate", "Pentagon arrow", "homePlate", "M0,0 H70 L100,50 L70,100 H0 Z", [300, 160]),
  def("arrows", "notchedarrow", "Notched arrow", "notchedRightArrow", "M0,30 H62 V0 L100,50 L62,100 V70 H0 L18,50 Z", [384, 100.8]),
  def("arrows", "arrowcallout", "Arrow callout", "rightArrowCallout", "M0,0 H60 V25 H80 V10 L100,50 L80,90 V75 H60 V100 H0 Z", [384, 160]),

  def("flow", "fc_process", "Process", "flowChartProcess", "M0,0 H100 V100 H0 Z", [300, 180]),
  def("flow", "fc_altprocess", "Alternate process", "flowChartAlternateProcess", "M16,0 H84 Q100,0 100,16 V84 Q100,100 84,100 H16 Q0,100 0,84 V16 Q0,0 16,0 Z", [300, 180]),
  def("flow", "fc_decision", "Decision", "flowChartDecision", "M50,0 L100,50 L50,100 L0,50 Z", [260, 200]),
  def("flow", "fc_data", "Data", "flowChartInputOutput", "M20,0 H100 L80,100 H0 Z", [300, 180]),
  def("flow", "fc_predefined", "Predefined process", "flowChartPredefinedProcess", "M0,0 H100 V100 H0 Z M10,0 H12.5 V100 H10 Z M87.5,0 H90 V100 H87.5 Z", [300, 180], { evenodd: true }),
  def("flow", "fc_document", "Document", "flowChartDocument", "M0,0 H100 V86 C75,72 70,72 50,86 C30,100 25,100 0,86 Z", [300, 180]),
  def("flow", "fc_terminator", "Terminator", "flowChartTerminator", "M25,0 H75 A25,50 0 0,1 75,100 H25 A25,50 0 0,1 25,0 Z", [300, 120]),
  def("flow", "fc_preparation", "Preparation", "flowChartPreparation", "M20,0 H80 L100,50 L80,100 H20 L0,50 Z", [300, 160]),
  def("flow", "fc_manualinput", "Manual input", "flowChartManualInput", "M0,20 L100,0 V100 H0 Z", [300, 180]),
  def("flow", "fc_manualop", "Manual operation", "flowChartManualOperation", "M0,0 H100 L80,100 H20 Z", [300, 180]),
  def("flow", "fc_connector", "Connector", "flowChartConnector", circle(50, 50, 50), [140, 140]),
  def("flow", "fc_offpage", "Off-page connector", "flowChartOffpageConnector", "M0,0 H100 V75 L50,100 L0,75 Z", [180, 200]),
  def("flow", "fc_collate", "Collate", "flowChartCollate", "M0,0 L100,0 L50,50 L100,100 L0,100 L50,50 Z", [180, 220]),
  def("flow", "fc_merge", "Merge", "flowChartMerge", "M0,0 H100 L50,100 Z", [220, 200]),
  def("flow", "fc_extract", "Extract", "flowChartExtract", "M50,0 L100,100 H0 Z", [220, 200]),
  def("flow", "fc_delay", "Delay", "flowChartDelay", "M0,0 H50 A50,50 0 0,1 50,100 H0 Z", [260, 180]),
  def("flow", "fc_display", "Display", "flowChartDisplay", "M0,50 L17,0 H80 A20,50 0 0,1 80,100 H17 Z", [300, 180]),
  def("flow", "fc_disk", "Stored data (disk)", "flowChartMagneticDisk", DISK, [200, 240]),
  def("flow", "fc_internal", "Internal storage", "flowChartInternalStorage", "M0,0 H100 V100 H0 Z M12,0 H14.5 V100 H12 Z M0,12 H100 V14.5 H0 Z", [260, 200], { evenodd: true }),
  def("flow", "fc_punchedcard", "Card", "flowChartPunchedCard", "M20,0 H100 V100 H0 V20 Z", [300, 180]),

  def("callouts", "roundcallout", "Rounded callout", "wedgeRoundRectCallout", "M16,0 H84 Q100,0 100,16 V84 Q100,100 84,100 H41.67 L29.17,112.5 L16.67,100 H16 Q0,100 0,84 V16 Q0,0 16,0 Z", [360, 200]),
  def("callouts", "ellipsecallout", "Oval callout", "wedgeEllipseCallout", "M17.9,88.3 A50,50 0 1,1 41.3,99.2 L29.2,112.5 Z", [360, 200]),
];

export function findShape(kind) {
  return SHAPES.find((shape) => shape.id === kind);
}

export function getShape(kind) {
  return findShape(kind) ?? SHAPES[0];
}
