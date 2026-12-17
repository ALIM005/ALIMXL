import type { MetadataRoute } from "next";

const SITE = "https://www.alimxl.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/about`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE}/business`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE}/ielts`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/write`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/photo-studio`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/draw`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
