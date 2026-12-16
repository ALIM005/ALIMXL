import type { Slide, Theme } from "./present-model.mjs";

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
}

export interface PlanShape {
  kind: "shape";
  shape: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string; stroke?: string; strokeWidth?: number; opacity?: number; radius?: number;
}

export type PlanElement = PlanText | PlanRect | PlanImage | PlanShape;

export interface SlidePlan {
  background: string;
  elements: PlanElement[];
  notes: string;
}

export function safeFileName(name: string, ext: string): string;
export function planSlide(slide: Slide, theme: Theme, size?: { h: number; inchH: number }): SlidePlan;
