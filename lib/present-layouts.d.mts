export type LayoutRole = "title" | "subtitle" | "vtitle" | "body";

export interface LayoutRegion {
  role: LayoutRole;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutDef {
  id: string;
  name: string;
  hidden?: boolean;
  regions: LayoutRegion[];
}

export const LAYOUT_DEFS: LayoutDef[];
export const GALLERY_LAYOUTS: LayoutDef[];
export function getLayoutDef(id: string): LayoutDef;
export function bodySlots(id: string): number;
