import type { Metadata } from "next"
import Link from "next/link"

import { Footer } from "@/components/site/footer"
import { Nav } from "@/components/site/nav"
import { Serif } from "@/components/site/section"
import { pageMeta } from "@/lib/seo"
import { breadcrumbLd, guideArticle } from "@/lib/structured"

import {
  Block,
  faqLd,
  JsonLd,
  Outcomes,
  PageActions,
  PageHero,
  Prose,
  type QA,
  Questions,
  Related,
  Shots,
  Steps,
} from "../vs/_kit"

const TITLE = "Monitor website changes on Android, open source"
const DESCRIPTION =
  "Watch any element on a rendered web page from your Android phone. Tap elements in a live WebView, pass cookie banners once, and keep mobile data low with built-in caching."

export const metadata: Metadata = pageMeta({
  path: "/monitor-website-changes-android",
  title: TITLE,
  description: DESCRIPTION,
  ogImage: "/media/og-website-changes.jpg",
  ogImageAlt: "Watch one element on any real web page from Android in Nightbell.",
})

const ARTICLE = guideArticle({
  path: "/monitor-website-changes-android",
  headline: "Monitor website changes on Android without a cloud account",
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
  image: "/screens/detail.png",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "Monitor website changes", path: "/monitor-website-changes-android" },
])

const QUESTIONS: QA[] = [
  {
    q: "Does it work on JavaScript-rendered pages?",
    a: "Yes. Page element monitors load the page in Android's real WebView rather than fetching raw HTML, so content rendered by client-side scripts is visible to both the picker and every scheduled check.",
  },
  {
    q: "What if the page has a cookie banner or an age gate?",
    a: "In the live preview, leave tap-to-select off while you dismiss the banner or pass the gate, then turn tap-to-select on and pick the element. Nightbell stores the resulting cookies and localStorage for that monitor and restores them before every check. That captured session is treated as a credential and excluded from exports unless you include secrets.",
  },
  {
    q: "Will a small layout tweak on the site break the selector?",
    a: "Usually not. Nightbell does not store a single fragile CSS path. It stores a five-step fallback signature: id, stable data attribute, shortest unique CSS path, absolute XPath, and a text fingerprint. Each check resolves them in order.",
  },
  {
    q: "How much mobile data do WebView checks use?",
    a: "With Data saver on (the default), page checks load from cache, skip fonts, media, video/map embeds and tracker/ad hosts while still asking the server for the document on every check. Settings shows an estimate of monthly data usage with Data saver on and off, and you can also turn on Wi-Fi only.",
  },
  {
    q: "Can I watch more than one element on the same page?",
    a: "Yes. All elements on a page monitor are evaluated against a single page load, so watching four fields costs roughly the same as watching one. Each element gets its own expectation and optional nickname, and the alert names the exact element that changed.",
  },
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/monitor-website-changes-android#questions", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Guide"
          title={
            <>
              Watch one piece of a web page, <Serif>straight from your phone.</Serif>
            </>
          }
          lede="Most Android website change monitors either sit behind Play Store subscriptions, send your URLs to a remote cloud, or have stopped being maintained. Nightbell loads the real page on your phone, lets you tap the exact element you care about, and is Apache 2.0 on F-Droid."
        />

        <Block id="expectations" title="Six ways to judge an element, plus any attribute.">
          <Prose>
            <p>
              Whether you are checking a status banner, a price, an out-of-stock label, a release link
              or a government portal notice, you do not want an alert every time an unrelated sidebar
              timestamp moves. Tap the exact DOM node and tell Nightbell what healthy or unchanged looks
              like.
            </p>
          </Prose>
          <Outcomes
            label="Element expectations in Nightbell"
            rows={[
              {
                seen: "Text unchanged",
                says: "snapshot diff",
                tone: "up",
                means: "Records the exact text on setup and alerts the moment it changes. Useful for restock notices, appointment dates or release versions.",
              },
              {
                seen: "Text contains / equals",
                says: "value match",
                tone: "up",
                means: "Ignores letter case and collapses extra whitespace. Alerts when the wording leaves what you expect.",
              },
              {
                seen: "Element exists / is gone",
                says: "presence check",
                tone: "degraded",
                means: "Passes only while a banner, button or warning node is present (or absent) in the rendered DOM.",
              },
              {
                seen: "HTML attribute",
                says: "href, value, data-*",
                tone: "up",
                means: "Compare an element's attribute instead of its visible text, for example a download link href or a data-state flag.",
              },
            ]}
          />
        </Block>

        <Block id="setup" tone="brand" title="Picking an element takes thirty seconds.">
          <Steps
            items={[
              {
                title: "Choose Page element and enter the URL",
                body: (
                  <p>
                    You do not need to type <code>https://</code>. If the site lives behind Tor or I2P,
                    Nightbell can route both the live preview and scheduled WebView checks through your
                    SOCKS5 proxy without leaking DNS.
                  </p>
                ),
              },
              {
                title: "Open live preview and pass any banner",
                body: (
                  <p>
                    Browse normally with tap-to-select off. Dismiss cookie dialogs or click past an age
                    gate so the page shows the real content. Nightbell remembers the cookies and
                    localStorage from that session for future checks.
                  </p>
                ),
              },
              {
                title: "Switch on tap-to-select and tap the node",
                body: (
                  <p>
                    Tap one or more elements on the page. Every element is checked during the same page
                    load, so watching several fields on one page does not multiply battery or data use.
                  </p>
                ),
              },
              {
                title: "Pick the expectation and alert level",
                body: (
                  <p>
                    Leave ordinary notifications on for things like price or stock updates, or mark a
                    production checkout page Urgent so a missing button wakes you up.
                  </p>
                ),
              },
            ]}
          />
          <Shots
            shots={[
              {
                src: "/screens/detail.png",
                alt: "Nightbell's detail screen for a Page element monitor showing the watched DOM element, recent check results and response timing.",
                caption: "A saved Page element monitor showing its history and the exact element it checks.",
              },
            ]}
          />
        </Block>

        <Block id="data" title="Built not to burn through your mobile data.">
          <Prose>
            <p>
              Running an embedded browser on a schedule used to be expensive: ten page monitors every
              fifteen minutes can easily burn gigabytes in a month if every check re-downloads fonts,
              videos and analytics scripts.
            </p>
            <p>
              Nightbell&apos;s <strong>Data saver</strong> (Settings, Checks, on by default) keeps
              stylesheets and asks the server for the fresh document every check, while serving cached
              assets and skipping fonts, media, video or map embeds, and ad or tracker hosts. Once a day
              each page monitor does one uncached load so a broken asset cannot hide behind cache.
              Settings displays your real estimated monthly data with Data saver on and off, right next
              to a <strong>Wi-Fi only</strong> toggle.
            </p>
          </Prose>
        </Block>

        <Block id="limits" tone="degraded" title="What a WebView check cannot do.">
          <Prose>
            <p>
              <strong>It is the heaviest monitor kind.</strong> Booting a WebView uses more battery and
              time than an HTTP status check. If an API endpoint or raw HTML substring can answer your
              question, use Request and response instead.
            </p>
            <p>
              <strong>Short-lived logins expire.</strong> Captured cookies work well for cookie banners
              and simple gates, but sites with rotating 10 minute sessions or aggressive bot challenges
              will eventually ask for a human again. When a page times out, Nightbell names the exact
              stage that stalled (document load, element wait, DNS or TLS) so you know why.
            </p>
            <p>
              <strong>15 minute default floor.</strong> Background checks follow Android&apos;s
              WorkManager floor unless you turn on strict foreground monitoring. See{" "}
              <Link href="/android-background-limits" className="text-foreground underline underline-offset-4">
                Android background limits
              </Link>
              .
            </p>
          </Prose>
        </Block>

        <Block id="questions" title="Questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#assertions-and-element-expectations", label: "Element check reference" }} />
          <Related
            links={[
              {
                href: "/android-background-limits",
                title: "Why fifteen minutes",
                note: "What Android lets a background app run on a schedule, and what strict mode costs.",
              },
              {
                href: "/ssl-certificate-expiry-monitor-android",
                title: "SSL certificate expiry",
                note: "How page element monitors opt in to daily TLS certificate expiry checks too.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
