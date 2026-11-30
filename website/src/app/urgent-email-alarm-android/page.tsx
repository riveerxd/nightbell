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
  Steps,
} from "../vs/_kit"

const TITLE = "IMAP mailbox alerts on Android for senders that matter"
const DESCRIPTION =
  "Watch an IMAP inbox read-only from your Android phone without marking messages read. Route named senders or subjects to a louder alert channel and detect mail server outages."

export const metadata: Metadata = pageMeta({
  path: "/urgent-email-alarm-android",
  title: TITLE,
  description: DESCRIPTION,
})

const ARTICLE = guideArticle({
  path: "/urgent-email-alarm-android",
  headline: "IMAP mailbox alerts on Android, read-only and on your own phone",
  description: DESCRIPTION,
  datePublished: "2026-11-30",
  dateModified: "2026-11-30",
})

const CRUMBS = breadcrumbLd([
  { name: "Nightbell", path: "/" },
  { name: "Guides", path: "/guides" },
  { name: "IMAP mailbox alerts", path: "/urgent-email-alarm-android" },
])

const IMAP_FLOW = [
  { text: "> LOGIN / AUTHENTICATE PLAIN (TLS 993 or STARTTLS 143 only)" },
  { text: '> STATUS "INBOX" (MESSAGES UNSEEN UIDNEXT UIDVALIDITY)' },
  { text: "< * STATUS INBOX (MESSAGES 412 UNSEEN 3 UIDNEXT 1904 UIDVALIDITY 17201)", tone: "up" as const },
  { text: "> EXAMINE INBOX   # read-only, only when UIDNEXT moved" },
  { text: "> FETCH 1901:1903 (UID FLAGS ENVELOPE)   # headers only, never bodies" },
  { text: "> LOGOUT" },
]

const QUESTIONS: QA[] = [
  {
    q: "Does a matching email bypass Do Not Disturb?",
    a: "No, and that is worth knowing up front. Messages matching your sender or subject terms post on the dedicated Mail alert channel with the monitor's own sound, separate from ordinary mail notifications, even when Every new message is off. Like repository news, new-mail notifications honour mute and quiet hours and do not bypass Do Not Disturb. An unreachable mail server, however, goes through the down track and can use Urgent mode.",
  },
  {
    q: "Will Nightbell mark my emails as read or download attachments?",
    a: "No. Nightbell checks UIDNEXT with STATUS first, and only opens the folder with EXAMINE (read-only) when new mail arrived. It fetches only the message envelopes (sender, subject, date, flags) for up to the newest 20 arrivals. Bodies and attachments are never downloaded, and nothing is ever marked read.",
  },
  {
    q: "Which mail providers work, and which do not?",
    a: "Anything that supports standard IMAP with a username and password or app password works: Dovecot, Stalwart, Courier, Cyrus, Roundcube backends, Gmail, iCloud, Fastmail, Yahoo, Zoho, GMX and Seznam. Outlook, Hotmail and Microsoft 365 require Microsoft OAuth over IMAP, and Proton and Tuta do not expose IMAP to Android, so those cannot be monitored.",
  },
  {
    q: "Where is my IMAP password stored?",
    a: "In AndroidKeyStore-backed encrypted credential storage on the phone, separate from your monitor JSON file. It is never written to logs, webhooks or ordinary backups, and Nightbell refuses plain unencrypted IMAP so credentials never cross the network in clear text.",
  },
  {
    q: "What if I already read a message on my laptop before the check runs?",
    a: "Skip messages already read is on by default. Nightbell tracks arrivals by IMAP UID rather than unread count, so a message you already opened elsewhere appears in the Inbox card as read already and does not ring your phone.",
  },
]

export default function Page() {
  return (
    <>
      <JsonLd data={ARTICLE} />
      <JsonLd data={CRUMBS} />
      <JsonLd data={faqLd("/urgent-email-alarm-android#questions", QUESTIONS)} />
      <Nav />
      <main id="main">
        <PageHero
          eyebrow="Guide"
          title={
            <>
              Watch an IMAP inbox <Serif>for the senders you cannot miss.</Serif>
            </>
          }
          lede="If a server, client or Roundcube mailbox sends alerts to an inbox you do not keep open all day, Nightbell checks the folder over TLS or STARTTLS, never marks anything read, and separates important senders onto their own louder channel."
        />

        <Block id="how" title="Read-only checks that stay out of your mail client's way.">
          <Prose>
            <p>
              Nightbell is not trying to replace your email client. It connects over TLS on port 993 or
              STARTTLS on port 143 (never plain IMAP), asks the server for the folder&apos;s{" "}
              <code>UIDNEXT</code>, and logs straight back out if nothing new arrived.
            </p>
            <p>
              Only when <code>UIDNEXT</code> moves does it open the folder with <code>EXAMINE</code>{" "}
              and fetch the envelopes of up to twenty new messages. Bodies never cross the wire,
              nothing is marked seen, and a tap on the notification can jump straight to your webmail
              URL.
            </p>
          </Prose>
          <Output
            label="One Nightbell IMAP check on the wire"
            lines={IMAP_FLOW}
            note="If the server refuses the password, Nightbell stops scheduled sign-ins until you edit the password so it never trips a server's fail2ban or brute-force lockout."
          />
          <Outcomes
            label="How Mailbox alerts are routed"
            rows={[
              {
                seen: "Matches sender or subject",
                says: "Mail alert channel",
                tone: "degraded",
                means: "Comma-separated keywords, case-insensitive. Announced with the monitor's own sound even when Every new message is switched off.",
              },
              {
                seen: "Any other new message",
                says: "Mail channel",
                tone: "up",
                means: "One notification per message, or a single count if five or more arrive together. Skips messages already read on another device by default.",
              },
              {
                seen: "Mail server unreachable or TLS fails",
                says: "Down track",
                tone: "down",
                means: "Treated as a real service outage: triggers your down alert policy, webhooks and Urgent mode if enabled.",
              },
            ]}
          />
        </Block>

        <Block id="setup" tone="brand" title="Finding the server and picking the folder.">
          <Steps
            items={[
              {
                title: "Choose Mailbox and type the email address",
                body: (
                  <p>
                    Common providers (Gmail, iCloud, Fastmail, Yahoo, Zoho, GMX, Seznam) fill in the
                    server automatically and tell you when an app password is required. For your own
                    domain or Roundcube host, tap Find the server.
                  </p>
                ),
              },
              {
                title: "Let Find the server check autoconfig, SRV, MX and certificates",
                body: (
                  <p>
                    Nightbell inspects Mozilla autoconfig XML, <code>_imaps._tcp</code> and{" "}
                    <code>_imap._tcp</code> SRV records, MX records, and certificate names without
                    sending your password to any candidate host. Self-signed homelab mail servers work
                    with Pinned key trust.
                  </p>
                ),
              },
              {
                title: "Pick the folder and add sender or subject filters",
                body: (
                  <p>
                    Tap Pick from the server to list openable folders as chips (<code>INBOX</code>{" "}
                    first), then add comma-separated alert terms under Alert when the sender or subject
                    has. Optionally set your webmail address so tapping a notification opens it.
                  </p>
                ),
              },
              {
                title: "Pick a distinct sound on the alert step",
                body: (
                  <p>
                    Choose Alarm tone or Ringtone plus a distinct haptic pattern (such as Long buzz or
                    Escalating) so matching messages never sound like ordinary chat notifications.
                  </p>
                ),
              },
            ]}
          />
        </Block>

        <Block id="limits" tone="degraded" title="Honest limits of Mailbox monitoring.">
          <Prose>
            <p>
              <strong>No IMAP IDLE (push) and no DND bypass for new mail.</strong> Checks run on a
              schedule: every 15 minutes or later in default background mode, or down to every minute in
              strict foreground mode. New-mail notifications follow quiet hours and do not bypass Do Not
              Disturb; if you need a 3am DND-bypassing alarm for an outage, watch the service itself (or
              its{" "}
              <Link href="/prometheus-alertmanager-android" className="text-foreground underline underline-offset-4">
                Alertmanager
              </Link>{" "}
              or{" "}
              <Link href="/uptime-kuma-on-android" className="text-foreground underline underline-offset-4">
                Uptime Kuma
              </Link>{" "}
              endpoint) directly.
            </p>
            <p>
              <strong>No OAuth providers.</strong> Outlook, Hotmail and Microsoft 365 do not accept
              password IMAP sign-ins, and Proton and Tuta do not expose mobile IMAP. Setup tells you
              immediately if you type one of those domains.
            </p>
            <p>
              <strong>No webhooks for individual emails.</strong> Only mail server outages forward to
              webhooks, keeping message subjects out of third-party chat channels.
            </p>
          </Prose>
        </Block>

        <Block id="questions" title="Questions.">
          <Questions items={QUESTIONS} />
          <PageActions second={{ href: "/docs#mailbox", label: "Mailbox reference" }} />
          <Related
            links={[
              {
                href: "/ssl-certificate-expiry-monitor-android",
                title: "SSL certificate expiry",
                note: "IMAP monitors read your mail server's TLS certificate expiry on every check too.",
              },
              {
                href: "/android-background-limits",
                title: "Why fifteen minutes",
                note: "How background polling intervals work on Android, and what strict mode changes.",
              },
            ]}
          />
        </Block>
      </main>
      <Footer />
    </>
  )
}
