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

const TITLE = "Prometheus and Alertmanager alarms on Android"
const DESCRIPTION =
  "Poll Alertmanager /api/v2/alerts, a PromQL query or an exporter directly from your Android phone, with a full-screen alarm that bypasses Do Not Disturb."

export const metadata: Metadata = pageMeta({
  path: "/prometheus-alertmanager-android",
  title: TITLE,
  description: DESCRIPTION,
  ogImage: "/media/og-alertmanager.jpg",
  ogImageAlt: "Prometheus and Alertmanager alarms on Android in Nightbell.",
})

const ARTICLE = guideArticle({
  path: "/prometheus-alertmanager-android",
  headline: "Prometheus and Alertmanager alarms on Android, without a paid relay",
  description: DESCRIPTION,
  dependencies: "Prometheus or Alertmanager v2 API and Android 8.0 or later",
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
  image: "/screens/detail-prometheus.webp",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "Prometheus and Alertmanager", path: "/prometheus-alertmanager-android" },
])

const ALERTMANAGER_OUT = [
  { text: '$ curl -s "https://alerts.example.net/api/v2/alerts?active=true&silenced=false&inhibited=false"' },
  { text: "[" },
  { text: '  { "labels": { "alertname": "CheckoutErrorsHigh", "severity": "critical", "instance": "api-2" },', tone: "down" as const },
  { text: '    "annotations": { "summary": "5xx rate above 5% for 3m" },' },
  { text: '    "status": { "state": "active" } }' },
  { text: "]" },
]

const QUESTIONS: QA[] = [
  {
    q: "Do I have to configure a webhook receiver in alertmanager.yml?",
    a: "No. Nightbell polls Alertmanager's /api/v2/alerts endpoint over HTTP. Nothing changes in alertmanager.yml, and there is no third-party relay between your server and your phone.",
  },
  {
    q: "What happens to silenced or inhibited alerts?",
    a: "They stay out by default. Nightbell asks Alertmanager for active alerts only and filters silenced and inhibited states again locally, because some proxies ignore query parameters. You can turn Count silenced alerts or Count inhibited alerts back on if you want them.",
  },
  {
    q: "Does it work with Grafana Cloud, Mimir or a reverse proxy?",
    a: "Yes. Basic auth is built in for Grafana Cloud, Mimir and reverse proxies, and custom headers handle bearer tokens or tenant headers such as X-Scope-OrgID. Credentials stay in the phone's encrypted keystore vault.",
  },
  {
    q: "How fast does an Alertmanager alert wake the phone?",
    a: "On Android's default WorkManager schedule, checks run every 15 minutes or later. Turn on strict foreground monitoring in Settings, Checks to poll down to every 1 minute for the price of a permanent notification and extra battery.",
  },
  {
    q: "What if Alertmanager returns an alert with no severity label?",
    a: "An alert carrying a severity Nightbell cannot rank, or no severity label at all, passes every severity floor. Hiding an unlabelled alert to keep a filter tidy would hide real outages.",
  },
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/prometheus-alertmanager-android#questions", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Guide"
          title={
            <>
              Alertmanager already knows what is firing. <Serif>Let your phone read it and ring.</Serif>
            </>
          }
          lede="Getting a Prometheus alert through Do Not Disturb on Android usually means paying for an on-call SaaS or chaining webhooks into automation apps. Nightbell polls Alertmanager, PromQL or any exporter directly from your phone and raises a full-screen alarm when something fires."
        />

        <Block id="sources" title="Three Prometheus sources, one monitor kind.">
          <Prose>
            <p>
              Metrics, PromQL and Alertmanager differ only in the path fetched and how the body is
              judged. Nightbell treats all three as one Prometheus monitor kind, so sign-in, TLS trust,
              label filters and urgent paging work the same way across all of them.
            </p>
          </Prose>
          <Outcomes
            label="How each Prometheus source decides healthy"
            rows={[
              {
                seen: "Alerts (Alertmanager)",
                says: "appends /api/v2/alerts",
                tone: "down",
                means: "Healthy when no active alert past your severity floor and label filter is firing. Silenced and inhibited alerts are excluded by default.",
              },
              {
                seen: "PromQL",
                says: "appends /api/v1/query",
                tone: "degraded",
                means: "Healthy when the query returns no series (the way Prometheus alerting rules work), returns something, or every value passes your threshold.",
              },
              {
                seen: "Metrics (exporter)",
                says: "reads the URL as typed",
                tone: "up",
                means: "Healthy when every matching series satisfies your comparison. A missing metric or NaN fails the check instead of passing silently.",
              },
            ]}
          />
          <Output
            label="What Nightbell reads from Alertmanager v2"
            lines={ALERTMANAGER_OUT}
            note="Nightbell requests active alerts only and filters silenced and inhibited rows again locally. If Alertmanager itself goes unreachable, the check fails and alarms like any other outage."
          />
        </Block>

        <Block id="setup" tone="brand" title="Wiring Alertmanager or PromQL in four steps.">
          <Steps
            items={[
              {
                title: "Pick Prometheus and choose Alerts, PromQL or Metrics",
                body: (
                  <p>
                    For Alertmanager, enter its base URL (Nightbell appends <code>/api/v2/alerts</code>).
                    For PromQL, enter Prometheus&apos;s base URL (Nightbell appends{" "}
                    <code>/api/v1/query</code>). For an exporter or Uptime Kuma, pick Metrics and give
                    the full path.
                  </p>
                ),
              },
              {
                title: "Add sign-in or tenant headers if needed",
                body: (
                  <p>
                    Use HTTP basic auth for a reverse proxy, Grafana Cloud or Mimir, or add custom
                    headers such as <code>Authorization: Bearer ...</code> and{" "}
                    <code>X-Scope-OrgID</code>. Passwords stay on the device and are stripped from
                    backups unless you ask for secrets.
                  </p>
                ),
              },
              {
                title: "Set the severity floor and label filters",
                body: (
                  <p>
                    On Alerts, pick a severity floor (Any, Info, Warning or Critical) and filter with
                    PromQL matcher syntax such as <code>env=&quot;prod&quot;, service!=&quot;staging&quot;</code>.
                    On Metrics, tap Browse this endpoint to list exposed metrics and pick one without
                    typing.
                  </p>
                ),
              },
              {
                title: "Switch on Urgent and grant Do Not Disturb access",
                body: (
                  <p>
                    Mark the monitor Urgent on the cadence step so a firing alert opens a full-screen
                    red page with a looping alarm until acknowledged. Keep non-critical warning monitors
                    on ordinary notifications.
                  </p>
                ),
              },
            ]}
          />
          <Shots
            shots={[
              {
                src: "/screens/detail-prometheus.webp",
                alt: "A Prometheus monitor detail screen in Nightbell reading a query, showing the last read value, response time chart and configuration.",
                caption: "A live Prometheus monitor showing the last value it read alongside its response history.",
              },
              {
                src: "/screens/urgent-alarm.webp",
                alt: "Nightbell's full-screen red urgent alert over a locked screen, with Acknowledge and Re-check now buttons.",
                caption: "When a critical alert fires, an urgent monitor opens over the lock screen and loops until acknowledged.",
              },
            ]}
          />
        </Block>

        <Block id="reading" title="What you see when alerts are firing.">
          <Prose>
            <p>
              Firing alerts are sorted worst first and oldest first inside each severity. The shade
              shows up to seven alerts and counts the rest; the dashboard card names the first three;
              the detail screen lists up to fifty rows, each with its severity colour, distinguishing
              label, summary annotation and duration.
            </p>
            <p>
              Tap any alert row on the detail screen to read its <code>description</code> annotation,
              start time and up to twelve Alertmanager labels without opening a laptop. If Prometheus
              returns HTTP 200 with <code>status: &quot;error&quot;</code> on a bad PromQL expression,
              Nightbell reports a configuration problem naming what the server said instead of crying
              wolf.
            </p>
          </Prose>
        </Block>

        <Block id="limits" tone="degraded" title="Honest limits compared to a push pager.">
          <Prose>
            <p>
              <strong>Polling is not push.</strong> Alertmanager does not push to Nightbell; your phone
              asks on its schedule. Default Android background checks run every 15 minutes or later. If
              you need 1 minute detection, turn on strict foreground monitoring and accept the permanent
              notification and battery cost. See{" "}
              <Link href="/android-background-limits" className="text-foreground underline underline-offset-4">
                Android background limits
              </Link>
              .
            </p>
            <p>
              <strong>Your phone has to reach the endpoint.</strong> If Alertmanager sits on a private
              network, your phone needs a VPN (such as WireGuard or Tailscale) or an authenticated
              reverse proxy. Remember that while the phone is off or out of signal, no checks run.
            </p>
            <p>
              <strong>One person, not an on-call rotation.</strong> Nightbell pages your phone and can
              fan out to team webhooks (Slack, Teams, Discord, ntfy, Gotify, Telegram), but it has no
              shift schedules or multi-person escalation chains. For team rotations, see{" "}
              <Link href="/vs/pagerduty" className="text-foreground underline underline-offset-4">
                Nightbell vs PagerDuty
              </Link>
              .
            </p>
          </Prose>
        </Block>

        <Block id="questions" title="Questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#prometheus-promql-and-alertmanager", label: "Prometheus reference" }} />
          <Related
            links={[
              {
                href: "/uptime-kuma-on-android",
                title: "Uptime Kuma on Android",
                note: "Using the same Prometheus monitor kind against Uptime Kuma's /metrics endpoint.",
              },
              {
                href: "/vs/pagerduty",
                title: "Nightbell vs PagerDuty",
                note: "When a free personal pager on your phone is enough, and when you need a real on-call platform.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
