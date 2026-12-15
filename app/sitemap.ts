import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// No lastModified: Cache Components forbid reading the clock while prerendering.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/test`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/metodo`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/llms.txt`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
