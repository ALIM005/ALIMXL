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
  background?: boolean;
  stroke?: string;
  strokeWidth?: number;
}
export interface CustomTheme {
  id: string;
  label: string;
  items: GalleryItem[];
}
export const GALLERY_GROUPS: GalleryGroup[];
export const GALLERY_ITEMS: GalleryItem[];
export const MAX_CUSTOM_THEMES: number;
export const MAX_THEME_ITEMS: number;
export function galleryGeometry(entry: GalleryItem, size: { w: number; h: number }): { x: number; y: number; w: number; h: number };
export function filterGallery(items: GalleryItem[], options?: { theme?: string; query?: string }): GalleryItem[];
export function captureGalleryItem(
  element: { type: string; kind?: string; fill?: string; stroke?: string; strokeWidth?: number; w: number; h: number } | null | undefined,
  label: string,
  id: string,
  theme: string,
): GalleryItem | null;
export function cleanCustomThemes(raw: unknown): CustomTheme[];
