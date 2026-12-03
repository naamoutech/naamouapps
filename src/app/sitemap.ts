import type { MetadataRoute } from "next";
import { categories, tools, toolPath } from "@/lib/tools";

export const dynamic = "force-static";
const base = "https://naamouapps.com";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}/` },
    { url: `${base}/pro/` },
    { url: `${base}/conditions-utilisation/` },
    { url: `${base}/confidentialite/` },
    ...categories.map((c) => ({ url: `${base}/${c.id}/` })),
    ...tools.map((t) => ({ url: `${base}${toolPath(t)}` })),
  ];
}
