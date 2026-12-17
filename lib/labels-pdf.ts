import { jsPDF } from "jspdf";

import type { Sheet } from "./labels-engine.mjs";

export type LabelStyle = {
  nameSizeMm: number;
  detailSizeMm: number;
  align: "left" | "center" | "right";
  color: string;
  accent: string;
  bold: boolean;
  guides: boolean;
  fontFamily: string;
};

export type PdfOptions = {
  dpi?: number;
  logo?: { dataUrl: string; widthMm: number } | null;
  quality?: number;
};

const MM_PER_INCH = 25.4;

function mmToPx(mm: number, dpi: number) {
  return (mm / MM_PER_INCH) * dpi;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "\u2026";
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(text.slice(0, mid) + ellipsis).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo) + ellipsis;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Logo could not be read"));
    img.src = src;
  });
}

export async function renderSheetCanvas(
  sheet: Sheet<string[]>,
  style: LabelStyle,
  options: PdfOptions = {},
) {
  const dpi = options.dpi ?? 200;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(mmToPx(sheet.paper.widthMm, dpi));
  canvas.height = Math.round(mmToPx(sheet.paper.heightMm, dpi));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const logo = options.logo ? await loadImage(options.logo.dataUrl) : null;
  const font = style.fontFamily || "Arial, sans-serif";
  const px = (mm: number) => mmToPx(mm, dpi);

  for (const slot of sheet.slots) {
    const x = px(slot.xMm);
    const y = px(slot.yMm);
    const w = px(slot.widthMm);
    const h = px(slot.heightMm);
    const padX = px(2.6);
    const padY = px(2);

    if (style.guides) {
      ctx.strokeStyle = "#D7DEE8";
      ctx.lineWidth = Math.max(1, px(0.2));
      ctx.setLineDash([px(1.2), px(1.2)]);
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.setLineDash([]);
    }

    let textX = x + padX;
    let textW = w - padX * 2;

    if (logo && options.logo) {
      const logoW = px(options.logo.widthMm);
      const logoH = (logo.height / logo.width) * logoW;
      const drawH = Math.min(logoH, h - padY * 2);
      const drawW = (logo.width / logo.height) * drawH;
      ctx.drawImage(logo, x + padX, y + (h - drawH) / 2, drawW, drawH);
      textX += drawW + padX * 0.8;
      textW -= drawW + padX * 0.8;
    }

    const [name, ...rest] = slot.item;
    const namePx = px(style.nameSizeMm);
    const detailPx = px(style.detailSizeMm);
    const lineGap = px(0.7);
    const totalH = namePx * 1.18 + rest.length * (detailPx * 1.22 + lineGap);
    let cursorY = y + Math.max(padY, (h - totalH) / 2);

    ctx.textAlign = style.align === "center" ? "center" : style.align === "right" ? "right" : "left";
    const anchorX = style.align === "center" ? textX + textW / 2 : style.align === "right" ? textX + textW : textX;

    ctx.fillStyle = style.color;
    ctx.font = `${style.bold ? "700 " : "500 "}${namePx}px ${font}`;
    ctx.textBaseline = "top";
    ctx.fillText(truncate(ctx, name || "", textW), anchorX, cursorY);
    cursorY += namePx * 1.18;

    rest.forEach((line, i) => {
      ctx.fillStyle = i === rest.length - 1 ? style.accent : "#475569";
      ctx.font = `400 ${detailPx}px ${font}`;
      ctx.fillText(truncate(ctx, line, textW), anchorX, cursorY);
      cursorY += detailPx * 1.22 + lineGap;
    });
  }

  return canvas;
}

export async function exportLabelsPdf(
  sheets: readonly Sheet<string[]>[],
  style: LabelStyle,
  options: PdfOptions = {},
) {
  if (sheets.length === 0) throw new Error("There is nothing to export yet");
  const first = sheets[0];
  const doc = new jsPDF({
    unit: "mm",
    format: [first.paper.widthMm, first.paper.heightMm],
    orientation: first.paper.widthMm > first.paper.heightMm ? "landscape" : "portrait",
    compress: true,
  });

  for (let i = 0; i < sheets.length; i += 1) {
    if (i > 0) doc.addPage([sheets[i].paper.widthMm, sheets[i].paper.heightMm]);
    const canvas = await renderSheetCanvas(sheets[i], style, options);
    doc.addImage(
      canvas.toDataURL("image/jpeg", options.quality ?? 0.92),
      "JPEG",
      0,
      0,
      sheets[i].paper.widthMm,
      sheets[i].paper.heightMm,
      undefined,
      "FAST",
    );
  }

  doc.save(`labels-${new Date().toISOString().slice(0, 10)}.pdf`);
}
