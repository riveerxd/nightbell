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

const TITLE = "SSL certificate expiry monitoring on Android"
const DESCRIPTION =
  "Track TLS certificate expiration days automatically on every HTTPS and IMAP monitor in Nightbell. Open source on F-Droid, with pinned-key and custom CA support."

export const metadata: Metadata = pageMeta({
  path: "/ssl-certificate-expiry-monitor-android",
  title: TITLE,
  description: DESCRIPTION,
})

const ARTICLE = guideArticle({
  path: "/ssl-certificate-expiry-monitor-android",
  headline: "SSL and TLS certificate expiry monitoring on Android, built into every HTTPS check",
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
  image: "/screens/homelab-dashboard.webp",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "SSL certificate expiry", path: "/ssl-certificate-expiry-monitor-android" },
])

const QUESTIONS: QA[] = [
  {
    q: "Do I have to create a separate monitor just for SSL expiry?",
    a: "No. Every HTTPS monitor (Status check, Request and response, Prometheus, Health endpoint) and every TLS/STARTTLS Mailbox monitor reads the certificate's expiry date directly from the handshake it already makes. Page element monitors cannot read the certificate from WebView, so they have an opt-in Watch certificate expiry toggle that performs one lightweight HEAD request a day.",
  },
  {
    q: "Will an expiring certificate wake me up at 3am?",
    a: "Never. Certificate expiry runs on its own alert track, measured in days rather than minutes. A site whose certificate expires in ten days is still up tonight, so expiry notices post at most once per threshold and once a day, respect quiet hours and mute, and never trigger the urgent full-screen alarm. If the certificate actually lapses and the TLS handshake fails, that is a real outage and pages normally.",
  },
  {
    q: "Can I monitor self-signed certificates or a private homelab CA?",
    a: "Yes. System CAs (the default) already trusts any user CA installed on Android. For a NAS, router or Proxmox box with a self-signed certificate, choose Pinned key: Nightbell records the server's public key on the first good check and fails if that key ever changes, with a Trust the new key button when you rotate it intentionally.",
  },
  {
    q: "Can expiring certificates also post to Slack, Discord, ntfy or Telegram?",
    a: "Yes. Enable Certificate expiring under Settings, Alerts, Webhooks on any target, and Nightbell sends a message such as 'Payments API's certificate expires in 3 days. Issued by R11.'",
  },
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/ssl-certificate-expiry-monitor-android#questions", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Guide"
          title={
            <>
              A certificate about to expire <Serif>is the one outage you can see coming.</Serif>
            </>
          }
          lede="The expiry date arrives free with every TLS handshake Nightbell already performs. It tracks it on a separate calm schedule measured in days, supports self-signed pinned keys and custom CAs, and ships open source on F-Droid."
        />

        <Block id="track" title="How the certificate track behaves.">
          <Prose>
            <p>
              A certificate expiring next Tuesday is not an outage tonight. Mixing expiry warnings into
              your down alert track trains you to ignore urgent alerts, so Nightbell keeps TLS expiry
              completely separate.
            </p>
            <p>
              Settings, Alerts, TLS certificates controls two thresholds: <strong>Start warning</strong>{" "}
              (default 14 days, range 1 to 90) and <strong>Urgent below</strong> (default 2 days, range
              0 to 30). Warnings post once when each threshold is crossed and then at most once a day,
              and never wake you during quiet hours.
            </p>
          </Prose>
          <Outcomes
            label="Certificate tags shown on monitor cards"
            rows={[
              {
                seen: "Inside warning window",
                says: "cert 9d",
                tone: "degraded",
                means: "Shown on the dashboard card and detail screen once remaining days drop under your warning threshold.",
              },
              {
                seen: "Final day before expiry",
                says: "cert today",
                tone: "down",
                means: "Posted once when crossing the urgent-below threshold (default 2 days) and daily until renewed.",
              },
              {
                seen: "Expired or key changed",
                says: "cert expired / TLS failed",
                tone: "down",
                means: "Once the handshake itself fails, the monitor enters the ordinary down track and pages per your alert policy.",
              },
            ]}
          />
        </Block>

        <Block id="trust" tone="brand" title="Three trust modes for public and private servers.">
          <Prose>
            <p>
              Public sites, Let&apos;s Encrypt endpoints, internal CAs and self-signed boxes all have
              different trust models. Every HTTPS and IMAP monitor lets you pick the right one without
              blindly disabling verification across the app.
            </p>
          </Prose>
          <Steps
            items={[
              {
                title: "System CAs (default)",
                body: (
                  <p>
                    Trusts Android&apos;s system store plus any user certificate authority you installed
                    on the phone yourself. Ideal for public HTTPS domains and homelabs running their own
                    internal CA.
                  </p>
                ),
              },
              {
                title: "Pinned key (TOFU)",
                body: (
                  <p>
                    Records the server&apos;s exact public key on the next successful check and requires
                    that key on every check afterwards. Built for a NAS, Proxmox UI, self-signed box or
                    hidden service. When you renew and rotate keys, tap Trust the new key on the monitor
                    screen.
                  </p>
                ),
              },
              {
                title: "Any certificate (marked in rose)",
                body: (
                  <p>
                    Skips certificate validation altogether. Nightbell highlights this setting in rose
                    on the monitor screen on every check so an insecure exception is never forgotten.
                  </p>
                ),
              },
            ]}
          />
          <Shots
            shots={[
              {
                src: "/screens/homelab-dashboard.webp",
                alt: "Nightbell dashboard showing an Admin UI monitored over HTTPS with a self-signed certificate alongside plain HTTP services.",
                caption: "An HTTPS admin UI with a self-signed certificate watched next to plain HTTP services.",
              },
            ]}
          />
        </Block>

        <Block id="webview" title="Watching certificates on Page element monitors too.">
          <Prose>
            <p>
              Android&apos;s WebView does not expose the peer certificate chain to the app after a page
              load. For Page element monitors, switch on <strong>Watch certificate expiry</strong> in the
              monitor&apos;s setup: Nightbell performs one extra <code>HEAD</code> request per day to
              read the certificate and feed the same expiry track.
            </p>
            <p>
              Want certificate expiry reminders in team chat? Turn on <strong>Certificate expiring</strong>{" "}
              under{" "}
              <Link href="/docs#webhooks" className="text-foreground underline underline-offset-4">
                Settings, Alerts, Webhooks
              </Link>{" "}
              to forward them to Slack, Microsoft Teams, Discord, ntfy, Gotify or Telegram.
            </p>
          </Prose>
        </Block>

        <Block id="questions" title="Questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#certificates-and-trust", label: "Certificates reference" }} />
          <Related
            links={[
              {
                href: "/homelab-monitoring-on-android",
                title: "Homelab monitoring",
                note: "Watching Proxmox, NAS interfaces, SSH and DNS from your phone with pinned keys.",
              },
              {
                href: "/monitor-website-changes-android",
                title: "Monitor website changes",
                note: "Using Page element monitors with opt-in daily certificate expiry checks.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
