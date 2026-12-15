export const SHAPES = [
  { id: "rect", label: "Rectangle", pptx: "rect", path: "M0,0 H100 V100 H0 Z", size: [320, 216] },
  { id: "ellipse", label: "Circle", pptx: "ellipse", path: "M0,50 A50,50 0 1,0 100,50 A50,50 0 1,0 0,50 Z", size: [320, 216] },
  { id: "arrow", label: "Arrow", pptx: "rightArrow", path: "M0,30 L62,30 L62,0 L100,50 L62,100 L62,70 L0,70 Z", size: [384, 100.8] },
  { id: "line", label: "Line", pptx: "line", path: "M0,50 H100", line: true, size: [384, 24] },
  { id: "triangle", label: "Triangle", pptx: "triangle", path: "M50,0 L100,100 L0,100 Z", size: [260, 240] },
  { id: "rtriangle", label: "Right triangle", pptx: "rtTriangle", path: "M0,0 L100,100 L0,100 Z", size: [260, 240] },
  { id: "diamond", label: "Diamond", pptx: "diamond", path: "M50,0 L100,50 L50,100 L0,50 Z", size: [260, 240] },
  { id: "pentagon", label: "Pentagon", pptx: "pentagon", path: "M50,0 L100,38 L81,100 L19,100 L0,38 Z", size: [240, 240] },
  { id: "hexagon", label: "Hexagon", pptx: "hexagon", path: "M25,0 L75,0 L100,50 L75,100 L25,100 L0,50 Z", size: [240, 240] },
  { id: "star", label: "Star", pptx: "star5", path: "M50,0 L61,35 L98,36 L68,57 L79,92 L50,71 L21,92 L32,57 L2,36 L39,35 Z", size: [240, 240] },
  { id: "heart", label: "Heart", pptx: "heart", path: "M50,30 C50,15 40,0 25,0 C10,0 0,12 0,28 C0,60 35,80 50,100 C65,80 100,60 100,28 C100,12 90,0 75,0 C60,0 50,15 50,30 Z", size: [260, 240] },
  { id: "plus", label: "Plus", pptx: "plus", path: "M25,0 L75,0 L75,25 L100,25 L100,75 L75,75 L75,100 L25,100 L25,75 L0,75 L0,25 L25,25 Z", size: [200, 200] },
  { id: "chevron", label: "Chevron", pptx: "chevron", path: "M0,0 L50,0 L100,50 L50,100 L0,100 L50,50 Z", size: [200, 200] },
  { id: "callout", label: "Callout", pptx: "wedgeRectCallout", path: "M0,0 H100 V100 H41.67 L29.17,112.5 L16.67,100 H0 Z", size: [360, 200] },
];

export function findShape(kind) {
  return SHAPES.find((shape) => shape.id === kind);
}

export function getShape(kind) {
  return findShape(kind) ?? SHAPES[0];
}
