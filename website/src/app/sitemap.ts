import type { MetadataRoute } from "next"

import changelog from "@/lib/changelog.json"
import { GUIDES } from "@/lib/guides"
import { SITE_URL } from "@/lib/site"

export const dynamic = "force-static"

const LATEST_RELEASE_DATE = changelog[0]?.date ?? "2026-11-16"

// Explicit editorial dates per route, never build time, so a rebuild with no
// copy change does not tell crawlers every page was edited today.
const CORE: { path: string; lastModified: string }[] = [
  { path: "/", lastModified: "2026-11-30" },
  { path: "/guides", lastModified: "2026-11-30" },
  { path: "/faq", lastModified: "2026-11-16" },
  { path: "/docs", lastModified: LATEST_RELEASE_DATE },
  { path: "/changelog", lastModified: LATEST_RELEASE_DATE },
  { path: "/docs/health-format", lastModified: "2026-11-01" },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = [
    ...CORE,
    ...GUIDES.map((g) => ({ path: g.path, lastModified: g.dateModified })),
  ]
  return entries.map((e) => ({
    url: e.path === "/" ? SITE_URL : `${SITE_URL}${e.path}`,
    lastModified: e.lastModified,
  }))
}
