// The site-wide structured data, ported from website/src/layouts/Base.astro so
// the entities and their @ids are what search engines already have on record.
import media from "@/lib/media.json"
import { CHANNELS, MEDIA, RELEASE, REPO, SEO, SITE_URL, APK_MB } from "@/lib/site"

const abs = (p: string) => new URL(p, SITE_URL).href

export const softwareApplication = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": abs("/#app"),
  name: "Nightbell",
  applicationCategory: "DeveloperApplication",
  applicationSubCategory: "Uptime monitoring",
  operatingSystem: `Android ${RELEASE.minAndroid}+`,
  softwareVersion: RELEASE.version,
  fileSize: `${APK_MB} MB`,
  installUrl: REPO.latestRelease,
  downloadUrl: RELEASE.apkUrl,
  license: "https://www.apache.org/licenses/LICENSE-2.0",
  isAccessibleForFree: true,
  url: SITE_URL,
  // "nightbell" on its own belongs to a horror game, an iOS sleepwalking alarm
  // and a Roblox item. These are the listings that say which Nightbell this is.
  sameAs: [CHANNELS.fdroid.url, REPO.url],
  description: SEO.description,
  softwareHelp: REPO.reference,
  codeRepository: REPO.url,
  programmingLanguage: "Kotlin",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  screenshot: [
    abs("/screens/monitors.webp"),
    abs("/screens/urgent-alarm.webp"),
    abs("/screens/detail-prometheus.webp"),
    abs("/screens/homelab-dashboard.webp"),
    abs("/screens/grants-setup.webp"),
  ],
  featureList: [
    "HTTP status checks with exact, any 2xx, range and any-response matching",
    "Request and response monitors with custom method, headers, body and body assertions",
    "Page-element monitors that resolve DOM nodes in a real WebView",
    "Health endpoint monitors that read a JSON health report and judge each part of it",
    "Prometheus monitors that read a metrics endpoint, a PromQL query or an Alertmanager",
    "GitHub repository monitors for stars, issues, pull requests, comments, releases and downloads",
    "Ping monitors over IPv4 or IPv6 with latency and packet loss, no root needed",
    "TCP port monitors that connect and hang up, for databases, SSH or VPN endpoints",
    "UDP port monitors that send a real DNS, NTP, STUN, SNMP, SIP, QUIC or game server query and check the reply",
    "Mailbox monitors over IMAP that announce new mail, louder for the senders or subjects you name",
    "Webhooks to Slack, Teams, Discord, Google Chat, ntfy, Gotify, Telegram or any URL",
    "Full-screen urgent alert with a looping alarm until acknowledged",
    "Latency budgets with a separate degraded alert track",
    "Home-screen widget, worst monitor first",
    "On-device checks with no account and no server",
  ],
}

export const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": abs("/#website"),
  url: SITE_URL,
  name: "Nightbell",
  description: SEO.description,
  inLanguage: "en",
  publisher: { "@id": abs("/#author") },
  about: { "@id": abs("/#app") },
}

export const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": abs("/#author"),
  name: "river",
  url: `https://github.com/${REPO.owner}`,
}

export const promoVideo = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "@id": abs("/#promo"),
  name: MEDIA.promoName,
  description: MEDIA.promoDescription,
  thumbnailUrl: [abs(MEDIA.promoPoster)],
  contentUrl: abs(media.promo.file),
  uploadDate: MEDIA.promoUploaded,
  duration: `PT${Math.round(media.promo.seconds)}S`,
  width: media.promo.width,
  height: media.promo.height,
  inLanguage: "en",
  isFamilyFriendly: true,
  license: "https://www.apache.org/licenses/LICENSE-2.0",
  creator: { "@id": abs("/#author") },
  about: { "@id": abs("/#app") },
}

export const docsArticle = ({
  path,
  headline,
  description,
  sections,
  datePublished = "2026-10-12",
  dateModified = "2026-11-30",
}: {
  path: string
  headline: string
  description: string
  sections: { text: string; id: string }[]
  datePublished?: string
  dateModified?: string
}) => ({
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "@id": abs(`${path}#article`),
  mainEntityOfPage: { "@type": "WebPage", "@id": abs(path) },
  headline,
  description,
  image: abs(SEO.ogImage),
  datePublished,
  dateModified,
  inLanguage: "en",
  dependencies: `Android ${RELEASE.minAndroid} and later`,
  version: RELEASE.version,
  author: { "@id": abs("/#author") },
  publisher: { "@id": abs("/#author") },
  about: { "@id": abs("/#app") },
  isAccessibleForFree: true,
  license: "https://www.apache.org/licenses/LICENSE-2.0",
  hasPart: sections.map((s) => ({ "@type": "WebPageElement", name: s.text, url: abs(`${path}#${s.id}`) })),
})

export const guideArticle = ({
  path,
  headline,
  description,
  datePublished,
  dateModified,
  dependencies = `Android ${RELEASE.minAndroid} or later`,
  proficiencyLevel,
  image = SEO.ogImage,
}: {
  path: string
  headline: string
  description: string
  datePublished: string
  dateModified: string
  dependencies?: string
  proficiencyLevel?: string
  image?: string
}) => ({
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "@id": abs(`${path}#article`),
  mainEntityOfPage: { "@type": "WebPage", "@id": abs(path) },
  headline,
  description,
  image: abs(image),
  datePublished,
  dateModified,
  inLanguage: "en",
  ...(proficiencyLevel && { proficiencyLevel }),
  dependencies,
  author: { "@id": abs("/#author") },
  publisher: { "@id": abs("/#author") },
  about: { "@id": abs("/#app") },
  isAccessibleForFree: true,
  license: "https://www.apache.org/licenses/LICENSE-2.0",
})

export const comparisonArticle = ({
  path,
  headline,
  description,
  datePublished,
  dateModified,
  image = SEO.ogImage,
}: {
  path: string
  headline: string
  description: string
  datePublished: string
  dateModified: string
  image?: string
}) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  "@id": abs(`${path}#article`),
  mainEntityOfPage: { "@type": "WebPage", "@id": abs(path) },
  headline,
  description,
  image: abs(image),
  datePublished,
  dateModified,
  inLanguage: "en",
  author: { "@id": abs("/#author") },
  publisher: { "@id": abs("/#author") },
  about: { "@id": abs("/#app") },
  isAccessibleForFree: true,
  license: "https://www.apache.org/licenses/LICENSE-2.0",
})

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: item.path === "/" ? SITE_URL : abs(item.path),
  })),
})

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}
