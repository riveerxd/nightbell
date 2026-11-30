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
  Output,
  PageActions,
  PageHero,
  Prose,
  type QA,
  Questions,
  Related,
  Shots,
  Steps,
} from "../vs/_kit"

const TITLE = "Monitor Pi-hole and AdGuard Home from Android"
const DESCRIPTION =
  "Check whether Pi-hole or AdGuard Home is actually resolving DNS on UDP port 53, not just answering ping, and watch the admin web UI from your Android phone."

export const metadata: Metadata = pageMeta({
  path: "/monitor-pihole-adguard-android",
  title: TITLE,
  description: DESCRIPTION,
})

const ARTICLE = guideArticle({
  path: "/monitor-pihole-adguard-android",
  headline: "Monitor Pi-hole and AdGuard Home DNS from an Android phone",
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
  image: "/screens/homelab-hosts.webp",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "Pi-hole and AdGuard DNS", path: "/monitor-pihole-adguard-android" },
])

const DIG_CHECK = [
  { text: "$ dig @192.168.1.20 example.com A +short" },
  { text: ";; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 4821", tone: "up" as const },
  { text: "93.184.215.14" },
]

const QUESTIONS: QA[] = [
  {
    q: "Why check UDP port 53 with a DNS probe instead of just pinging the Pi?",
    a: "A Raspberry Pi or container can answer ping and even serve the admin web UI while pihole-FTL or AdGuard's DNS resolver has crashed or is returning SERVFAIL. Nightbell's UDP DNS probe sends a real DNS query for the hostname and record type you pick and inspects the response code.",
  },
  {
    q: "What happens to a LAN Pi-hole check when I leave home Wi-Fi?",
    a: "A check pointed at 192.168.1.20 will fail once your phone leaves home Wi-Fi unless your phone stays connected over WireGuard or Tailscale. Keep LAN-only monitors on ordinary notifications (not Urgent) if you do not run an always-on home VPN, or group them and pause when away.",
  },
  {
    q: "Does Nightbell work if Pi-hole or AdGuard runs on a non-standard port?",
    a: "Yes. Tapping the DNS chip fills in port 53 and picks the DNS probe, and you can edit the port field to whatever port your resolver listens on (for example 5353 or 5335 for Unbound).",
  },
  {
    q: "Can I group DNS, ping and the admin UI into one card?",
    a: "Yes. Select those monitors on the dashboard and group them into a single 'Home DNS' card. The group's verdict is decided by its worst member, and tapping it expands every check inside.",
  },
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/monitor-pihole-adguard-android#questions", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Guide"
          title={
            <>
              When home DNS breaks, <Serif>the whole house looks offline.</Serif>
            </>
          }
          lede="Pi-hole and AdGuard Home are silent until nobody can load a page. Nightbell sends a real DNS query over UDP port 53 directly from your Android phone, checks the answer code, and pairs it with ping and the admin UI on the same host."
        />

        <Block id="dns" title="A real DNS query, not just an open port.">
          <Prose>
            <p>
              UDP has no handshake, so checking whether a DNS resolver works means speaking DNS.
              Nightbell&apos;s UDP port monitor includes a native DNS probe: it sends a real query for a
              domain and record type you choose and judges the response header rather than guessing.
            </p>
          </Prose>
          <Output
            label="What the DNS probe verifies on port 53"
            lines={DIG_CHECK}
            note="Unlike a raw port scan, a resolver that is alive on port 53 but broken upstream returns SERVFAIL and gets flagged immediately."
          />
          <Outcomes
            label="How Nightbell reads each DNS response code"
            rows={[
              {
                seen: "NOERROR or NXDOMAIN",
                says: "up",
                tone: "up",
                means: "The resolver answered cleanly. Nightbell records the round-trip latency and answer count.",
              },
              {
                seen: "SERVFAIL",
                says: "degraded",
                tone: "degraded",
                means: "Pi-hole or AdGuard is running, but its upstream (such as Unbound or DoH) failed to resolve the name.",
              },
              {
                seen: "REFUSED, closed port or no reply",
                says: "down",
                tone: "down",
                means: "The resolver refused the query, stopped listening on 53, or the host is unreachable.",
              },
            ]}
          />
        </Block>

        <Block id="setup" tone="brand" title="Setting up DNS, admin UI and ping together.">
          <Steps
            items={[
              {
                title: "Add a UDP port monitor and tap the DNS chip",
                body: (
                  <p>
                    Enter your Pi-hole or AdGuard Home IP address (for example{" "}
                    <code>192.168.1.20</code> or its Tailscale/WireGuard IP). Tapping the DNS chip sets
                    port <code>53</code> and picks the DNS probe automatically.
                  </p>
                ),
              },
              {
                title: "Pick a domain to query and tap Test now",
                body: (
                  <p>
                    Query a real external domain (or a local record your resolver owns). Test now shows
                    the exact result, such as <code>NOERROR, 1 answer, 0.41 ms</code>.
                  </p>
                ),
              },
              {
                title: "Add a Ping and a Status check on the same host",
                body: (
                  <p>
                    From the saved DNS monitor screen, tap Add a check on this host to add Ping, and add
                    a Status check for the admin UI (plain <code>http://</code> on your LAN or{" "}
                    <code>https://</code> with Pinned key). Nightbell&apos;s This host card compares them
                    so you immediately see whether the Pi died or only DNS stopped.
                  </p>
                ),
              },
              {
                title: "Group them into one card on the dashboard",
                body: (
                  <p>
                    Long-press the monitors to group them into a single card. One glance tells you
                    whether all three are operational or which one broke.
                  </p>
                ),
              },
            ]}
          />
          <Shots
            shots={[
              {
                src: "/screens/homelab-hosts.webp",
                alt: "Nightbell dashboard showing a DNS UDP probe reading NOERROR alongside a Ping and SSH check on the same lab server.",
                caption: "A live UDP DNS probe returning NOERROR right next to Ping and SSH checks.",
              },
              {
                src: "/screens/homelab-dashboard.webp",
                alt: "Nightbell dashboard with web UI monitors over HTTPS self-signed and plain HTTP on a home network.",
                caption: "Pair the DNS check with the admin web UI over plain HTTP or a self-signed HTTPS certificate.",
              },
            ]}
          />
        </Block>

        <Block id="away" tone="degraded" title="Leaving home Wi-Fi without false alarms.">
          <Prose>
            <p>
              Because checks run from your phone, a LAN IP like <code>192.168.1.20</code> stops
              answering as soon as you walk out of Wi-Fi range. Two setups avoid false alarms:
            </p>
            <p>
              <strong>Over a home VPN:</strong> if your phone stays connected to WireGuard or Tailscale,
              checks follow the tunnel and keep passing anywhere. You can also monitor the WireGuard
              endpoint itself from outside using{" "}
              <Link href="/wireguard-server-monitoring" className="text-foreground underline underline-offset-4">
                silent UDP mode
              </Link>
              .
            </p>
            <p>
              <strong>Without an always-on VPN:</strong> keep LAN-only DNS checks as ordinary
              notifications rather than Urgent, or pair Nightbell with an off-box monitor. See the full{" "}
              <Link href="/homelab-monitoring-on-android" className="text-foreground underline underline-offset-4">
                homelab monitoring guide
              </Link>{" "}
              for details.
            </p>
          </Prose>
        </Block>

        <Block id="questions" title="Questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#udp-port", label: "UDP probes reference" }} />
          <Related
            links={[
              {
                href: "/homelab-monitoring-on-android",
                title: "Homelab monitoring",
                note: "Ping, SSH, self-signed web UIs and how Nightbell separates a dead host from a dead service.",
              },
              {
                href: "/wireguard-server-monitoring",
                title: "WireGuard server monitoring",
                note: "Watching the VPN tunnel back into your LAN from outside the house.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
