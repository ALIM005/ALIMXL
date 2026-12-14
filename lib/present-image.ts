import { MAX_IMAGE_CHARS } from "./present-model.mjs";

export interface PictureData {
  src: string;
  width: number;
  height: number;
}

export async function fileToPicture(file: File): Promise<PictureData> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
    throw new Error("Please choose a PNG, JPEG, WebP or GIF picture.");
  }
  if (file.size > 25 * 1024 * 1024) throw new Error("This picture is too large (over 25 MB).");
  const bitmap = await createImageBitmap(file);
  try {
    const attempts = [
      { max: 1600, type: file.type === "image/png" ? "image/png" : "image/jpeg", quality: 0.85 },
      { max: 1280, type: "image/jpeg", quality: 0.8 },
      { max: 960, type: "image/jpeg", quality: 0.75 },
      { max: 640, type: "image/jpeg", quality: 0.7 },
    ];
    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.max / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("This browser cannot process pictures.");
      if (attempt.type === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(bitmap, 0, 0, width, height);
      const src = canvas.toDataURL(attempt.type, attempt.quality);
      if (src.length <= MAX_IMAGE_CHARS) return { src, width, height };
    }
    throw new Error("This picture is too detailed to store. Try a smaller picture.");
  } finally {
    bitmap.close();
  }
}
