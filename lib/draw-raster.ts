import { documentToSvg } from "./draw-svg.mjs";
import { EMBED_MAX_SIDE, contentBox, cropSvg, embedAltText, rasterSize } from "./draw-embed.mjs";
import type { DrawDocument } from "./draw-model.mjs";

export interface EmbedImage {
  dataUrl: string;
  width: number;
  height: number;
  name: string;
}

// Turn a drawing into a transparent PNG (as a data URL) that any editor can insert as a picture.
export function renderDrawingPng(doc: DrawDocument, maxSide: number = EMBED_MAX_SIDE): Promise<EmbedImage> {
  const box = contentBox(doc);
  const size = rasterSize(box.w, box.h, maxSide);
  const svg = cropSvg(documentToSvg(doc), box, size);
  return new Promise<EmbedImage>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not prepare the picture."));
        return;
      }
      ctx.drawImage(img, 0, 0, size.width, size.height);
      resolve({ dataUrl: canvas.toDataURL("image/png"), width: size.width, height: size.height, name: embedAltText(doc) });
    };
    img.onerror = () => reject(new Error("Could not prepare the picture."));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}
