import type { Slide, Theme } from "./present-model.mjs";
import type { FooterText } from "./present-master-view.mjs";

export const PPTX_WIDTH: number;
export const PPTX_HEIGHT: number;

export interface PlanText {
  vert?: "vert";
  kind: "text";
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  fontSize: number;
  fontFace?: string;
  bold: boolean;
  italic?: boolean;
  underline?: boolean;
  color: string;
  align: "left" | "center" | "right" | "justify";
  valign: "top" | "middle" | "bottom";
  bullet: boolean;
  bulletType?: "number";
  indent?: number;
  strike?: boolean;
  textShadow?: boolean;
  charSpacing?: number;
  script?: "super" | "sub";
  lineSpacingMultiple?: number;
  paraSpaceAfter?: number;
  rtl?: boolean;
  fillColor?: string;
  rotate?: number;
}

export interface PlanRect {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface PlanImage {
  kind: "image";
  x: number;
  y: number;
  w: number;
  h: number;
  data: string;
  src?: string;
  alt: string;
  opacity?: number;
  rotate?: number;
  flipH?: boolean;
  flipV?: boolean;
}

export interface PlanShape {
  kind: "shape";
  shape: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  radius?: number;
  rotate?: number;
  flipH?: boolean;
  flipV?: boolean;
  shadow?: boolean;
}

export type PlanElement = PlanText | PlanRect | PlanImage | PlanShape;

export interface SlidePlan {
  background: string;
  backgroundGradient?: { from: string; to: string; angle: number };
  backgroundImage?: string;
  elements: PlanElement[];
  notes: string;
}

export function safeFileName(name: string, ext: string): string;
export function planSlide(slide: Slide, theme: Theme, size?: { h: number; inchH: number }, ctx?: { footer?: FooterText }): SlidePlan;
