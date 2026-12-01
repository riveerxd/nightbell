import type { Metadata } from "next"
import Link from "next/link"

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

const TITLE = "Nightbell vs PagerDuty for solo developers"
const DESCRIPTION =
  "PagerDuty coordinates on-call teams, rotations and escalation chains. Nightbell is a free open-source personal pager on Android with no server, no account and a full-screen alarm."

export const metadata: Metadata = pageMeta({
  path: "/vs/pagerduty",
  title: TITLE,
  description: DESCRIPTION,
  ogImage: "/media/og-vs-pagerduty.jpg",
  ogImageAlt: "Nightbell vs PagerDuty: an on-call pager with no seat or bill.",
})

const ARTICLE = comparisonArticle({
  path: "/vs/pagerduty",
  headline: TITLE,
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "Nightbell vs PagerDuty", path: "/vs/pagerduty" },
])

/*
  Structural rows only: no dollar prices or tier limits that move without
  notice. Every difference here is architectural.
*/
const QUESTIONS: QA[] = [
  {
    q: "Can Nightbell replace PagerDuty for a team?",
    a: "No. PagerDuty exists to rotate on-call shifts across people, escalate to a backup engineer when the primary does not answer, and keep a shared incident audit trail. Nightbell has no accounts, no server and no schedules. It can post outages to Slack, Teams, Discord, Google Chat, ntfy, Gotify or Telegram, which is useful for visibility, not for multi-person escalation.",
  },
  {
    q: "Why would a solo developer pick Nightbell over PagerDuty?",
    a: "Because a solo developer has one person on call: themselves. Standing up an incident platform, wiring webhooks from a separate monitoring tool, and managing seats or SMS/call quotas is a lot of moving parts when the whole requirement is 'wake me up if my API, database or homelab dies'. Nightbell does both the checking and the looping DND-bypassing alarm on the phone you already carry.",
  },
  {
    q: "Can Nightbell receive arbitrary incoming webhooks like PagerDuty?",
    a: "No. There is no cloud inbox or server listening for webhooks. Instead, Nightbell polls your HTTP endpoints, your service's own JSON health report, Prometheus, Alertmanager, Uptime Kuma's /metrics, TCP/UDP ports, or an IMAP mailbox. If your alerting tool already exposes a metrics, Alertmanager or status endpoint, Nightbell reads it directly.",
  },
  {
    q: "What if my phone is turned off or has no signal?",
    a: "Then Nightbell cannot check and cannot page you. PagerDuty receives alerts from your external monitoring and can fall back to SMS or a voice phone call over the cellular voice network. If you need guaranteed 24/7 coverage while your handset is dead or offline, keep a hosted incident service in the loop.",
  },
]

const ROWS: [string, string, string][] = [
  ["Built for", "Engineering teams with rotations and escalation policies.", "One person who wants their own phone to wake them up."],
  ["How alerts arrive", "Pushed in from external monitors, cloud services or webhooks.", "Polled directly from your phone: HTTP, Prometheus, Alertmanager, health reports, TCP/UDP, ping."],
  ["Wake-up mechanism", "Push app with DND override, SMS and automated voice phone calls.", "Full-screen red page with a looping local alarm over the lock screen (DND bypass once granted)."],
  ["On-call schedules & backup", "Shift calendars, handoffs and automatic escalation to person #2.", "None. One phone, plus optional webhooks to team chat or push channels."],
  ["Server & account", "Hosted cloud account and integrations to maintain.", "None. Apache 2.0 APK from F-Droid or GitHub."],
  ["While your phone is off", "Escalates to SMS, voice or the next person on call.", "Not checking. Honest cost of running locally."],
  ["Where credentials live", "Integration keys live in their cloud.", "API keys, headers and tokens stay encrypted on your phone."],
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/vs/pagerduty#faq", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Comparison"
          title={
            <>
              PagerDuty is for a team on rotation. <Serif>Nightbell is for one person on call.</Serif>
            </>
          }
          lede="When you are the only engineer behind a side project, SaaS or homelab, an enterprise incident router is mostly machinery you do not use. Here is where each tool belongs."
        >
          <Verdict
            items={[
              {
                lead: (
                  <>
                    Pick <Pick>PagerDuty</Pick> if more than one person shares the pager.
                  </>
                ),
                body: "If an unacknowledged alert has to escalate to a secondary engineer, or if you need voice-call fallback over the phone network, SLA reporting and webhook intake from twenty cloud tools, PagerDuty solves a real problem Nightbell does not attempt.",
              },
              {
                lead: (
                  <>
                    Pick <Pick>Nightbell</Pick> if you are the whole on-call team.
                  </>
                ),
                body: "No account, no subscription, no separate prober to glue onto a pager. One Android app watches your endpoints, Prometheus or Alertmanager directly and rings like an incoming call until you acknowledge it.",
              },
            ]}
          />
        </PageHero>

        <Block
          id="side-by-side"
          title="Two completely different architectures."
          lede="Structural differences only. Nothing here depends on pricing tiers or promotional limits."
        >
          <CompareTable
            label="PagerDuty and Nightbell compared"
            caption="PagerDuty and Nightbell compared across seven architectural aspects"
            them={{ name: "PagerDuty", eg: "hosted incident platform" }}
            rows={ROWS}
          />
        </Block>

        <Block id="solo" tone="brand" title="Why solo developers end up without a pager at all.">
          <Prose>
            <p>
              Most solo founders and indie developers do not fail to get paged because they cannot
              configure software. They fail because setting up a hosted monitor, connecting it to a
              paging service, configuring escalation rules and paying per seat for a one-person project
              feels disproportionate. So they fall back to email or a Discord webhook, and then sleep
              straight through a 3am outage.
            </p>
            <p>
              Nightbell collapses the prober and the pager into one app on Android. Add your checkout
              API, your{" "}
              <Link href="/prometheus-alertmanager-android" className="text-foreground underline underline-offset-4">
                Alertmanager instance
              </Link>
              , or a{" "}
              <Link href="/docs/health-format" className="text-foreground underline underline-offset-4">
                JSON health endpoint
              </Link>
              , mark it urgent, grant the four Android permissions once, and you have a looping
              full-screen alarm with zero monthly overhead.
            </p>
          </Prose>
        </Block>

        <Block id="honest" tone="degraded" title="Where Nightbell stops being enough.">
          <Prose>
            <p>
              <strong>The moment a second engineer joins the rotation.</strong> Sharing one phone is not
              an escalation policy. Nightbell can post every down, recovery and acknowledgement event to
              Slack, Microsoft Teams, Discord, Google Chat, ntfy, Gotify or Telegram, which lets a small
              team see what broke and who acked it, but it will not wake Engineer B when Engineer A
              sleeps through an alarm.
            </p>
            <p>
              <strong>The moment you need voice-network fallback.</strong> If your handset loses data
              coverage in a basement or runs out of battery, local polling stops. PagerDuty&apos;s
              external intake plus SMS and voice call fallback survives a dead data connection.
            </p>
          </Prose>
        </Block>

        <Block id="faq" title="The four questions that decide it.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/guides", label: "All guides" }} />
          <Related
            links={[
              {
                href: "/prometheus-alertmanager-android",
                title: "Prometheus & Alertmanager",
                note: "Polling Alertmanager directly from Android so critical alerts wake you without a relay.",
              },
              {
                href: "/vs/uptimerobot",
                title: "Against UptimeRobot",
                note: "The hosted uptime monitor comparison, and why running both covers opposite failures.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
