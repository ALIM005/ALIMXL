export interface GalleryGroup {
  id: string;
  label: string;
}
export interface GalleryItem {
  group: string;
  id: string;
  label: string;
  kind: string;
  fill: string;
  w: number;
  h: number;
  yf?: number;
  full?: boolean;
}
export const GALLERY_GROUPS: GalleryGroup[];
export const GALLERY_ITEMS: GalleryItem[];
export function galleryGeometry(entry: GalleryItem, size: { w: number; h: number }): { x: number; y: number; w: number; h: number };
