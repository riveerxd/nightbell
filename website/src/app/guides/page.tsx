import type { Metadata } from "next"
import Link from "next/link"

import { Footer } from "@/components/site/footer"
import { Nav } from "@/components/site/nav"
import { Serif } from "@/components/site/section"
import { GUIDES } from "@/lib/guides"
import { pageMeta } from "@/lib/seo"
import { SITE_URL } from "@/lib/site"
import { breadcrumbLd, JsonLd } from "@/lib/structured"

import { Block, PageActions, PageHero, Prose } from "../vs/_kit"
import { GuideCatalog } from "./catalog"

const TITLE = "Nightbell guides: homelab, Prometheus, WireGuard and comparisons"
const DESCRIPTION =
  "Step-by-step setup guides and honest comparisons for Nightbell on Android: Uptime Kuma, Prometheus Alertmanager, WireGuard, Pi-hole DNS, page changes, IMAP mail and SSL certificates."

export const metadata: Metadata = pageMeta({ path: "/guides", title: TITLE, description: DESCRIPTION })

const COLLECTION = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${SITE_URL}/guides#collection`,
  url: `${SITE_URL}/guides`,
  name: TITLE,
  description: DESCRIPTION,
  inLanguage: "en",
  about: { "@id": `${SITE_URL}/#app` },
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: GUIDES.length,
    itemListElement: GUIDES.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: g.title,
      url: `${SITE_URL}${g.path}`,
    })),
  },
}

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
])

export default function GuidesPage() {
  return (
    <>
      <JsonLd data={COLLECTION} />
      <JsonLd data={CRUMBS} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow={`Guides · ${GUIDES.length} pages`}
          title={
            <>
              Set up the check you actually need, <Serif>and see where a phone stops.</Serif>
            </>
          }
          lede="Every guide here is built against a real service and names what the check can catch and what it cannot. Pick a topic to narrow the list, or read the full reference."
        >
          <GuideCatalog />
        </PageHero>

        <Block id="reference" title="Looking for a setting instead of a walkthrough?">
          <Prose>
            <p>
              The{" "}
              <Link href="/docs" className="text-foreground underline underline-offset-4">
                full reference
              </Link>{" "}
              documents every monitor kind, alert channel, webhook format and background limit in one
              place. If your service writes its own JSON health document, the schema and drop-in writer
              are in the{" "}
              <Link href="/docs/health-format" className="text-foreground underline underline-offset-4">
                health report format
              </Link>
              .
            </p>
          </Prose>
          <PageActions second={{ href: "/docs", label: "Read the reference" }} />
        </Block>
      </main>
      <Footer />
    </>
  )
}
