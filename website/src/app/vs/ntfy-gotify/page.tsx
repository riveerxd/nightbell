import type { Metadata } from "next"

import { Footer } from "@/components/site/footer"
import { Nav } from "@/components/site/nav"
import { Serif } from "@/components/site/section"
import { pageMeta } from "@/lib/seo"
import { breadcrumbLd, comparisonArticle } from "@/lib/structured"

import {
  Block,
  CompareTable,
  faqLd,
  JsonLd,
  PageActions,
  PageHero,
  Pick,
  Prose,
  Questions,
  Related,
  Verdict,
  type QA,
} from "../_kit"

const TITLE = "Nightbell vs ntfy and Gotify, and using them together"
const DESCRIPTION =
  "ntfy and Gotify relay push notifications from a server to your phone. Nightbell runs the checks on the phone itself with a full-screen alarm, and can also push to ntfy or Gotify."

export const metadata: Metadata = pageMeta({ path: "/vs/ntfy-gotify", title: TITLE, description: DESCRIPTION })

const ARTICLE = comparisonArticle({
  path: "/vs/ntfy-gotify",
  headline: TITLE,
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "Nightbell vs ntfy and Gotify", path: "/vs/ntfy-gotify" },
])

const QUESTIONS: QA[] = [
  {
    q: "Does Nightbell replace ntfy or Gotify?",
    a: "Only for uptime checks and alarms on your own phone. ntfy and Gotify are general-purpose push relays: any backup script, cron job, Home Assistant automation or CI run can POST a message to them and get it on your phone instantly. Nightbell does not accept incoming pushes because it has no server.",
  },
  {
    q: "Can Nightbell send alerts to my ntfy or Gotify server?",
    a: "Yes. Both are built-in webhook formats under Settings, Alerts, Webhooks. Nightbell posts JSON straight from your phone with severity priorities mapped automatically (ntfy priority 5 for down, 4 for warning, 3 otherwise; Gotify 8, 5, 4 and 2). It even supports self-signed certificates and SOCKS5 routing for a private server.",
  },
  {
    q: "Why would I add Nightbell if Uptime Kuma already pushes to ntfy?",
    a: "Two reasons. First, an ordinary push notification can be swiped away or slept through, whereas Nightbell's urgent alert opens a full-screen red page and loops its alarm until you acknowledge it. Second, if the server running Kuma or Gotify goes down, nothing pushes at all. One Nightbell monitor watching that box closes the blind spot.",
  },
  {
    q: "Can Nightbell watch my Gotify or ntfy server itself?",
    a: "Yes. Point a Status check at your ntfy or Gotify health URL from outside your LAN and mark it urgent. If your push infrastructure dies, your phone still knows.",
  },
]

const ROWS: [string, string, string][] = [
  ["What it is", "A push notification broker you host (or use hosted ntfy.sh).", "An on-device uptime checker and local pager."],
  ["Trigger model", "Push: any script, cron job or monitor POSTs a message to it.", "Pull: the phone checks URLs, ports, Prometheus, health endpoints or IMAP on a schedule."],
  ["Delivery chain", "Monitor -> broker server -> UnifiedPush / WebSocket / FCM -> phone.", "No middle hop for your alarm: the checker and the alarm are the same app."],
  ["At 3am you get", "A high-priority push notification (depends on client settings and DND).", "A full-screen red page over the lock screen with a looping alarm until acknowledged."],
  ["When the server dies", "A self-hosted broker on that box cannot deliver its own outage.", "The phone is a separate device on another network and alarms immediately."],
  ["Using both together", "Receives webhooks from Nightbell so other devices or teammates hear too.", "Watches your ntfy/Gotify server and wakes you up for critical services."],
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/vs/ntfy-gotify#faq", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Comparison"
          title={
            <>
              ntfy and Gotify carry pushes. <Serif>Nightbell runs the check and rings the alarm.</Serif>
            </>
          }
          lede="Self-hosters often ask how Nightbell compares to ntfy or Gotify. They solve different halves of the problem, and Nightbell ships native webhook support for both."
        >
          <Verdict
            items={[
              {
                lead: (
                  <>
                    Keep <Pick>ntfy or Gotify</Pick> for scripts, cron jobs and instant push events.
                  </>
                ),
                body: "When a backup finishes, a container restarts or a webhook fires from a backend job, a push broker is the right tool. Any command that can run curl can reach your phone in under a second.",
              },
              {
                lead: (
                  <>
                    Add <Pick>Nightbell</Pick> when a push is not loud enough or the server itself can die.
                  </>
                ),
                body: "No broker to keep alive, no UnifiedPush or WebSocket hop to drop in Doze, and a full-screen looping alarm that will not disappear with one sleepy swipe.",
              },
            ]}
          />
        </PageHero>

        <Block
          id="side-by-side"
          title="Push broker versus on-device prober."
          lede="Structural differences only. Each covers a failure mode the other cannot."
        >
          <CompareTable
            label="ntfy, Gotify and Nightbell compared"
            caption="ntfy, Gotify and Nightbell compared across six aspects"
            them={{ name: "ntfy / Gotify", eg: "push notification brokers" }}
            rows={ROWS}
          />
        </Block>

        <Block id="together" tone="brand" title="Using Nightbell with ntfy or Gotify.">
          <Prose>
            <p>
              Under <strong>Settings, Alerts, Webhooks</strong>, both ntfy and Gotify are first-class
              targets. Point Nightbell at your ntfy topic URL or your Gotify server URL with its app
              token (or <code>X-Gotify-Key</code> header) and pick which monitors and events to forward:
              Down, Still down, Back up, Slow, Certificate expiring, GitHub activity, or Urgent page
              answered.
            </p>
            <p>
              Nightbell sets native priorities automatically: <code>5</code> for down, <code>4</code>{" "}
              for warnings and <code>3</code> otherwise on ntfy; <code>8</code>, <code>5</code>,{" "}
              <code>4</code> and <code>2</code> on Gotify. Each target can follow or ignore your
              phone&apos;s quiet hours, accept a self-signed certificate on a homelab box, and retry if
              the receiver is briefly down.
            </p>
            <p>
              And in the other direction, point one urgent Status check in Nightbell at your Gotify or
              ntfy server&apos;s health endpoint. That way, when your push server is the thing that
              broke, you still find out.
            </p>
          </Prose>
        </Block>

        <Block id="faq" title="Common questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#webhooks", label: "Webhook reference" }} />
          <Related
            links={[
              {
                href: "/vs/uptime-kuma",
                title: "Nightbell vs Uptime Kuma",
                note: "Why self-hosted monitoring still needs an outside watcher on another network.",
              },
              {
                href: "/uptime-kuma-on-android",
                title: "Uptime Kuma on Android",
                note: "Skip push relays for critical Kuma monitors by reading /metrics straight into an alarm.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
