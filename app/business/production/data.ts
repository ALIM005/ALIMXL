export interface Mat {
  id: string;
  name: string;
  unit: string;
  stock: number;
  reorder: number;
  dailyUse: number;
  unitCost: number;
  supplier: string;
}

export interface BomLine {
  mat: string;
  qty: number;
}

export interface Bom {
  id: string;
  product: string;
  lines: BomLine[];
}

export const MAT_KEY = "alimxl.production.materials.v1";
export const BOM_KEY = "alimxl.production.bom.v1";
export const WO_KEY = "alimxl.production.workorders.v1";
export const OEE_KEY = "alimxl.production.oee.v1";

export const seedMaterials = (): Mat[] => [
  { id: "RM-1001", name: "Steel Sheets", unit: "kg", stock: 1500, reorder: 400, dailyUse: 220, unitCost: 1.2, supplier: "Global Steel Ltd" },
  { id: "RM-1002", name: "Aluminium Coils", unit: "pcs", stock: 45, reorder: 80, dailyUse: 35, unitCost: 28, supplier: "MetalWorks Inc" },
  { id: "RM-1003", name: "Industrial Bolts", unit: "box", stock: 0, reorder: 120, dailyUse: 55, unitCost: 6.5, supplier: "FastenCorp" },
  { id: "RM-1004", name: "Copper Wiring", unit: "m", stock: 620, reorder: 200, dailyUse: 90, unitCost: 0.9, supplier: "ElectroLine" },
];

export const seedBom = (): Bom[] => [
  {
    id: "BOM-1001",
    product: "Industrial Motor",
    lines: [
      { mat: "RM-1001", qty: 2.5 },
      { mat: "RM-1004", qty: 6 },
      { mat: "RM-1003", qty: 0.1 },
    ],
  },
  {
    id: "BOM-1002",
    product: "Hydraulic Valve",
    lines: [
      { mat: "RM-1001", qty: 0.8 },
      { mat: "RM-1002", qty: 1 },
      { mat: "RM-1003", qty: 0.2 },
    ],
  },
];
