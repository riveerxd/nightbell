# Nightbell reference

The long version. See the [README](../README.md) for the short one.

A premium, glassmorphic Android monitoring app. Point it at anything that
answers over HTTP, or at a single element on a rendered web page, and it will
watch it, chart it, and shout when it breaks.

## What it monitors

| Kind | What it does |
| --- | --- |
| **Status check** | Ping a URL, assert on the status code (exact / any 2xx / range / any). |
| **Request & response** | Full control: GET·POST·PUT·PATCH·DELETE·HEAD, custom headers, request body and content type, plus a response-body assertion. |
| **Page element** | Loads the real page in an embedded browser and watches **any number** of DOM nodes you picked by tapping them, all resolved against one page load. |
| **Prometheus** | Reads a metrics endpoint, a PromQL query or an Alertmanager. Three sources, one kind. See below. |
| **Health endpoint** | Reads a service's own report of itself in the health report format: a verdict, each part, the rules that decided it and the evidence. Signs in the way the service's own clients do, including single sign-on. See below. |
| **GitHub repository** | Watches a repository over the public API: stars, issues, pull requests, comments, releases and how often the release files are downloaded. See below. |
| **Ping** | ICMP echo to an IPv4 or IPv6 address or a host name: whether it answers, the fastest, average and slowest reply, and packet loss. No root. See below. |
| **TCP port** | Opens a connection to one port and closes it again, nothing sent. Reports whether something is listening and how long the handshake took. See below. |
| **UDP port** | Sends one datagram and reads the reply. Most probes speak the service's own protocol, so up means the service answered, not just that nothing refused. See below. |
| **Mailbox** | Signs in to one IMAP folder and says what arrived: a notification per new message, a louder one for senders or subjects you name. The mail server being unreachable or refusing the password is an outage like any other. See below. |

### A GitHub repository

The one kind that is not an uptime check. Nothing here can fail in the way a
service fails, so a repository monitor never pages anyone and never counts as an
outage: being refused by GitHub is recorded and shown, because it means Nightbell
learned nothing, but it is not a claim about the repository.

Five tracks, each switched on separately, all answered by at most four requests
per check:

| Track | What arrives |
| --- | --- |
| Stars | Every increase, or only round numbers, or one summary an hour or a day. A count that falls is never reported as growth. |
| Issues and pull requests | New ones, optionally filtered to a keyword or an author. Pull requests are a separate switch, because the issues endpoint returns both and letting them through is the commonest way a repository monitor cries wolf. |
| Comments | Replies on any thread, closed ones included. Off by default: it is a fourth endpoint and the loudest of the five. |
| Releases | A new release, once, with its tag. Prereleases are a separate switch. |
| Downloads | How many times the release files have been fetched. |

The first check of each track writes down where the repository stands and says
nothing, so you are told about what happens next rather than about everything
that already happened. Each track records its own first sighting, so switching
one on later does not announce a backlog.

**Rate limits.** GitHub allows 60 requests an hour per address without a token
and 5,000 with one, which is why the template's interval is 15 minutes and why
every request carries an `If-None-Match`. A token goes in Settings.

#### Counting downloads

GitHub publishes a download count per release file. Nightbell can total the
newest release, or every release the repository has, and can narrow both to the
files you care about: a project shipping an APK beside a signature and a checksum
can count the APKs alone.

Files are matched by extension or by a wildcard, comma separated, and an empty
filter counts everything. Because the filename carries the version and therefore
changes every release, the per file breakdown groups by the name with its digits
replaced: `Nightbell-3.13.0-release.apk` and every other release of the same file
add up under `nightbell-*-release.apk`.

It adds no request on a repository whose releases fit one page. The counts live
inside the release payload, so the call is the one the release watcher was making
anyway, asked for in full. That does make it a bigger response, roughly a quarter
of a megabyte against five kilobytes, which is what the refresh setting is for:
every check by default, or hourly or daily on a metered connection.

Past 300 releases the walk stops and the total is shown as a floor, with the
number of releases it covers, rather than quietly undercounting. Drafts never
count, because nobody but the maintainer can reach them.

**What the number is.** GitHub counts requests for the file, not people. Mirrors,
build servers and crawlers that fetch a whole release are all in it, and the
counter is not updated the moment somebody downloads. Nightbell reports the
movement it sees between two checks and never claims a person did anything.

### Prometheus, PromQL and Alertmanager

One kind with three sources, because the three differ only in which URL is
fetched and how the body is read. The sign-in, the cadence, the TLS trust and
the alert policy are the monitor that already existed.

| Source | Asks for | Healthy when |
| --- | --- | --- |
| **Metrics** | The exporter's own URL, exactly as entered | Every series matching the name and label filter satisfies the comparison |
| **PromQL** | The server's base URL, plus `/api/v1/query` which Nightbell appends | The query returns nothing · returns something · or every value it returns passes the comparison |
| **Alertmanager** | The base URL, plus `/api/v2/alerts` which Nightbell appends | No alert past the severity and label filters is firing |

**Comparisons:** above · at least · below · at most · equals · not equal.
Written as what healthy looks like, the way an expected status code is the one
you want back, so a page fires when the value leaves the range.

**Label filters** use PromQL's own syntax and all four of its operators:
`mode="idle"`, `cpu!="0"`, `device=~"sd.*"`, `fstype!~"tmpfs|overlay"`. Regexes
are anchored, as Prometheus anchors them. The field also takes pasted braces,
unquoted values and a trailing comma, because it is a text field a person types
into.

Two failures are worth calling out because they are the ones that would
otherwise be silent. A metrics filter that matches **nothing** fails the check,
since a metric that has stopped being exported is not good news. And a sample of
`NaN` never counts as healthy, whichever comparison is set, because `NaN` means
the exporter had no reading rather than a reading of zero.

A default PromQL monitor is healthy while its query matches no series, which is
how a Prometheus alerting rule is written: the expression *is* the alert
condition, and anything it returns is the page. Prometheus answers a query it
refuses with HTTP 200 and `status: "error"`, so that case is reported as a
configuration problem naming what the server said, rather than as an outage.

Alertmanager is asked for active alerts only, both through the request's query
parameters and again on the way in, because some versions and some gateways in
front of them ignore the parameters. Silenced and inhibited alerts stay out by
default: somebody has already said they know. An alert carrying a severity
Nightbell does not rank, or none at all, passes every severity floor, since
hiding what cannot be ranked would hide outages to keep a filter tidy.

**Finding the metric:** "Browse this endpoint" reads the URL and lists what is
actually exposed, with a filter box over it. A name with one series shows its
current value; a name with several shows the count and the labels that separate
them. Picking one fills the metric field, and fills the label filter too when
there is exactly one series, because then its labels are not a choice. This is
the same problem the element picker solves and the same answer: the exact string
is written down in one place, which is the thing being monitored.

**Seeing the alerts:** what is firing is shown one alert to a row on every
surface that has room for it. The page in the shade draws a row per alert, the
dashboard card names the first three and counts the rest, and the detail screen
lists them all: worst first and oldest first inside a severity, each with its
severity, the label that separates it from the others firing on the same rule,
its summary annotation and how long it has been going. Critical is rose, warning
is amber, and a severity Nightbell does not rank is neutral rather than guessed
at.

Tap a row on the detail screen and it opens on the `description` annotation, the
time it started and every label Alertmanager sent with it, which is what tells
two alerts on one rule apart. Fifty rows are kept per monitor and the header
says so when there were more, since the list is written back to storage on every
check. The list is replaced on every check and cleared by a check that could not
reach Alertmanager, because a list of what is firing is only true as of the
moment it was read.

**Signing in:** a username and password for HTTP basic auth, which is what
Grafana Cloud, Mimir and a reverse proxy in front of Prometheus take. The
username may be blank: Uptime Kuma's `/metrics` takes an API key as the
password and ignores the name, so the form no longer asks for one. Anything
else goes in the monitor's headers: a bearer token, a Mimir `X-Scope-OrgID`, an
API gateway's own key. The password is never shown after it is typed, never
logged, and is stripped from an export unless secrets were explicitly included.

A healthy Prometheus monitor shows what it last read on its dashboard card,
because the number is the thing it exists to watch. Every other kind's passing
message is the round trip, which is not worth a line.

**Response-body assertions:** contains · does not contain · exactly equals ·
matches regex · JSON field equals · JSON field exists. JSON paths support
nesting and array indices (`data.items[0].state`).

**Element expectations:** element exists · element is gone · text equals ·
text contains · text unchanged (snapshot). You can also compare an attribute
(`href`, `value`, `data-state`, …) instead of the visible text.

Each watched element carries its own expectation and an optional nickname. The
list is a **conjunction**, one mismatch marks the monitor down, and the alert
names the element that broke. Booting the WebView and waiting for hydration is
what an element check actually costs, so watching six nodes costs almost exactly
what watching one costs.

### Health endpoint

The service serves one JSON document in the health report format
(`docs/health-format.md`, with `docs/health-format.schema.json`). Its top-level
`status` is the verdict and is what pages; each component explains it with the
conditions that decided it (what was measured, the rule, the outcome) and a log
of what the service saw. The body decides, not the status code: a `503` carrying
a report is that report. A body that is not the format is a failure called "Not
a health endpoint", with its first 200 characters shown, because the usual
cause is a web app's catch-all page answering 200 for every path. ASP.NET's
plain `Healthy`, `Degraded` and `Unhealthy` are read too, without parts.

Down is `FailureKind.REPORTED_DOWN`, headlined by the report's `message`, else
the worst part's. Degraded is a pass with `CheckResult.degraded` set, which
`AlertDecider.advance` treats exactly like a reading over the latency budget:
amber, the degraded track's cooldown and repeat, and it counts as up in uptime.
The report is replaced by every check that read one and cleared by one that did
not. At most 50 parts, 20 rules and 50 log entries a part, and 200 of each
across the report, are kept, because the runtime is rewritten on every check.

**The detail screen** puts the verdict on top in one word with the reason
under it and the parts counted in a strip, then sorts the parts into three
cards. "Needs you" holds the failing parts, worst first. "Expected, not paging"
holds the ones marked below. "Healthy" holds the rest as names only, a dozen
before "Show all". A part's rules and log open in a sheet
from its row. The response time chart is replaced by the last 24 checks as a
strip, because whether a report passed is the question, not how long it took.

**Expected parts.** A part that is not up can be marked as expected with **Mark
expected** on its row or in its sheet, for a staging service that is red on
purpose, and the toast that confirms it carries an Undo. While
that part keeps the status it had when marked, it is left out of the verdict:
the monitor goes by the parts that are left, the card says "1 of 2 OK · 1
expected", and nothing pages. The first report that shows the part with any
other status, up included, drops the mark, so the next outage pages as usual.
Only the status is compared, never the message, because a staging message
carrying a latency would otherwise count as a change on every check. The
verdict is only lowered when the parts explain it: a stale report, an unknown
status word, or a report that is down while no part says worse than degraded
stays down. A part missing from one report keeps its mark. Marking a part that
leaves the monitor up closes the outage quietly, with no recovery
notification, and **Page me again** lets the next check page through the
failure threshold. The marks live with the monitor's state (`expectedParts`) and come
along in a backup.

With **Treat as down if the report is older than** set, `checkedAt` is compared
with the response's own `Date` header, so the phone's clock cannot make a fresh
report look stale. A negative age is clamped to zero: Kestrel stamps `Date`
before its writer runs.

**Signing in.** None, Headers (a fixed key), Basic, or single sign-on. Single
sign-on has four ways in: through the web app in a WebView (the app's own Sign
in is caught, the provider found from it, and Nightbell's own PKCE request made
with `offline_access` and `prompt=login`; the callback page is never allowed to
load, so it cannot spend the code), username and password, a service account,
or a pasted refresh token. Tokens, the password and the client secret live in a
`CredentialVault` outside the snapshot, encrypted with an AES-256-GCM key in
AndroidKeyStore that needs no user authentication, so checks run while locked.
They never go into a backup; a restored single sign-on monitor says it needs
signing in. A refresh and the vault write are one uncancellable step, so a
worker cancelled after the provider rotated a token cannot lose the new one.

What each sign-in outcome claims:

| Situation | Outcome | Pages |
| --- | --- | --- |
| Not signed in, session ended, password or secret refused, vault unreadable | No verdict. The card says "Not checking · Sign in needed" in neutral grey. A notification on "Monitors that can't sign in" when it starts and then once a day | No |
| Provider unreachable or 5xx | Down, "Sign-in server unreachable" | Yes |
| Fresh token, API answers 401 after one forced refresh and retry | Down, "Signed in, but the API refused the token" | Yes |
| Fresh token, API answers 403 | Down, "Access refused (403)", hint about a missing role | Yes |

A refused password or client secret is tried once per change and never on a
schedule, so it cannot trip a provider's brute force lockout.

Any check that reaches the service through a sign-in ends the sign-in trouble:
the card stops saying "Not checking" and the notification about it is taken
down. A provider that could not be reached leaves it as it was, since that says
nothing about whether the session is still good.

### Ping and TCP port

Asked for in issue 21: network reachability next to service health, so an
outage can be placed. Both take an IPv4 or IPv6 literal or a host name. Pasting
`host:port`, `[2001:db8::1]:443` or a whole URL into the host field works; the
host is kept, and for a port check the port moves to its own field when the
field is left. A name can be pinned to IPv4 or IPv6 with the address family
chips, which is how a dual-stack host gets watched over each family separately.
A literal is always checked over its own family.

**Ping** sends 1 to 10 echo requests one second apart (3 by default), each
waiting up to the reply timeout. Every reply back is up. Some lost is degraded:
amber, with its own "losing packets" notification on the degraded track if that
track is on. All lost is down, as "No reply", whose hint says the thing worth
knowing: ICMP is often filtered, and a port check on the same host tells the
two apart. The round trips are kept in microseconds, because a host on the
same network answers in a fraction of a millisecond.

It uses the unprivileged ICMP datagram socket Linux opens to every group in
`net.ipv4.ping_group_range`, which Android sets to every app. The kernel fills
the identifier and checksum and hands the socket only its own replies; replies
are matched by sequence number and a per-check marker in the payload. There is
no fallback to `/system/bin/ping`: without root it opens the same socket from
the same SELinux domain. If a phone refuses the socket, the check says so as a
configuration problem rather than calling the host down.

**TCP port** connects with the timeout and hangs up. Refused, timed out and
no route are told apart in the message.

Neither goes through the SOCKS proxy. No proxy carries ICMP, and a port check
through one measures the proxy. Setup does not offer routing or certificate
trust for these kinds, and saving one clears those settings.

The detail screen adds, for both: an **Outages** card read from the stored
checks (last answered, last failed, each outage with its start, length and
first reason, and the total), and a **This host** card listing every other
monitor on the same host with its state. When a ping and a service check share
a host, the card reads them together: ping up and port down is the service,
ping down and port up is ICMP being filtered, both down is the host or the route.
**Add a check on this host** opens setup on the same host with the
complementary kind picked. The card also appears on any other kind's screen
once something shares its host. A ping also gets an **Echo replies** card.

### UDP port

Issue 21 again: a TCP check called UDP-only services down. UDP has no
handshake, so a datagram can come back three ways and only one proves the
service is alive:

| What comes back | Verdict |
| --- | --- |
| A reply the probe accepts | Up, or degraded by the probe's own reading |
| ICMP port unreachable | Down, "Port closed". The host answered, so the phone's network works |
| Nothing after every try | Down, "No reply", except in silent mode |

The refusal only reaches a socket that has called `connect`, so every check
connects first. The kernel sends at most one refusal a second to one
destination by default, so tries go out at least a second apart. Each check
makes 1 to 5 tries (3 by default) and stops at the first good reply or the
first refusal; each try waits up to the reply timeout, and tries times timeout
may not pass a minute. A late reply to an earlier try is told apart by the
random id each probe carries and does not count.

The probes, and what each needs to call it up:

| Probe | Port | Up when |
| --- | --- | --- |
| DNS | 53 | NOERROR or NXDOMAIN for the name and type set. SERVFAIL is degraded, REFUSED is down. An optional expected answer makes a mismatch degraded |
| NTP | 123 | A server reply that knows the time. Stratum 16 or leap indicator 3 is down, a kiss-o'-death is degraded. The clock offset against the phone is shown, and judged only when an allowed offset is set |
| STUN | 3478 | A binding success. Shows the public address the server saw |
| SNMP | 161 | A v2c GetResponse for the OID (sysUpTime by default) with error status 0. The community is kept in the credential vault, never in a backup. A wrong community gets no answer from most agents and shows as no reply |
| SIP | 5060 | Any SIP status line to an OPTIONS request, 401 and 405 included |
| HTTP/3 | 443 | A QUIC version negotiation packet, sent back to a 1200 byte packet with a reserved version |
| Source game | 27015 | An A2S_INFO reply, after answering the server's challenge once |
| Bedrock | 19132 | A RakNet unconnected pong |
| Custom | any | Any reply, or one that starts with, contains, matches a regex or starts with the hex bytes set. The payload is text with `\r \n \t \0 \xNN` escapes, or hex |
| Silent | any | No refusal, and the host answers one ICMP echo |

Silent mode is for services that never answer a stranger: WireGuard, OpenVPN
with tls-crypt, syslog, StatsD. Silence also means a host that is gone, so it
pings the host in the same check, and with no refusal and no echo it reports
down, saying it cannot tell. Its up is weaker than any other kind's and is
worded that way: "Not refused, host answers ping". It cannot see a service that
is hung but still holding the port.

At the defaults that is up to a minute per check, so in silent mode the setup
screen says how long Test now can take before it is tapped, and while it runs
shows which try is in flight, how long is left and what it is listening for.

The port shortcut chips in setup pick the matching probe as well, WireGuard and
OpenVPN picking silent. Picking a probe fills its default port only when the
port is empty or still the previous probe's default.

Like the other host kinds it never goes through the SOCKS proxy: SOCKS5 UDP
relay is rarely implemented by the proxies people run, and a check through one
measures the proxy. The detail screen adds a readout card with the probe's own
facts (stratum, players, addresses, the reply bytes for a custom probe), plus
the Outages and This host cards. When a TCP and a UDP check on the same port
disagree, This host says so first: "53/tcp accepts connections but 53/udp does
not answer. The service may only be listening on TCP."

### Mailbox

Asked for to watch a Roundcube inbox, which the page element kind cannot do:
Roundcube's session ends after ten minutes by default, its inbox list is drawn
by script after the page loads, and its unread counter is an empty element when
nothing is unread. Roundcube reads an IMAP server, and so does this kind, so it
works with whatever is behind the webmail and needs nothing changed on it.

Anything that takes a user name and password over IMAP works: Dovecot,
Stalwart, Courier, Cyrus, the usual hosting panels, Seznam, GMX, Zoho, and with
an app password Gmail, iCloud, Yahoo and Fastmail. Picking one of those as the
provider, or typing an address at one of their domains, fills the server in and
says which password it wants. Three cannot be done, and setup says so when the
address is typed: Outlook, Hotmail and Microsoft 365 accept only a Microsoft
sign-in over IMAP, and Proton and Tuta offer no IMAP to a phone.

**Find the server.** With Other picked, typing the address (and the webmail
address, if there is one) is enough: the button looks the server up and fills
the server, port and security in, then runs Test if a password is there. In
order of evidence it reads the domain's Mozilla autoconfig file over HTTPS
(only a real XML file counts; a site answering every path with its home page
does not), the `_imaps._tcp` and `_imap._tcp` SRV records, the MX record, and
then the webmail's own host and the usual `imap.` and `mail.` names on both
domains. Every candidate is only connected to and greeted, with its
certificate looked at: no password is sent to any of them. A host that answers
under a name its certificate is not for is replaced by the names the
certificate gives, which is the webmail-on-the-same-box case: Roundcube on
`rc.example.eu` in front of a server whose certificate says `mx1.example.eu`.
The winner is the one this phone trusts for its own name, then TLS over
STARTTLS, then the order above. DNS records are read with Android's resolver,
which takes such queries from Android 10; older phones skip that step. The
search gives up after 15 seconds.

The folder is typed, or picked: **Pick from the server** signs in with what
the form holds and lists the server's folders as chips, INBOX first, leaving out
the parents a server marks as not openable. Past 24 the rest are typed. Changing
the server, account, port or security drops the list, since it belonged to the
old account.

TLS on 993, or STARTTLS on 143. There is no plain IMAP: the check signs in every
time, so it would send the password in clear every interval. A server that does
not offer STARTTLS fails before anything is sent. The certificate rule is the
same as for HTTP monitors, so a self-signed home server works under pinned key
or any certificate, and under system CAs the host name is checked as well as
the chain. Expiry is read on every check and goes through the certificate track.
No SOCKS routing.

One check: connect, sign in (AUTHENTICATE PLAIN when offered, LOGIN otherwise,
with a literal for a password a quoted string cannot carry), `STATUS` for the
message count, unread count, `UIDNEXT` and `UIDVALIDITY`, and log out. Only when
`UIDNEXT` moved since the last check does it open the folder with `EXAMINE`,
which is read only, and fetch the envelopes of the newest 20 arrivals. Bodies
are never fetched and nothing is ever marked read. Folder names go out in
modified UTF-7 and subjects and names are decoded, so `Doručená pošta` and a
subject in any charset both work.

New mail is judged by uid, not by the unread count, so a message read on a
laptop before the check still counts as having arrived, and an old one marked
unread again does not. The first check notes where the folder is and announces
nothing, and so does a check that finds the server has renumbered the folder.

| Setting | What it does |
| --- | --- |
| Every new message | A notification per message on the Mail channel. Five or more at once arrive as one, with the count. |
| Alert when the sender or subject has | Comma separated, any case. A match posts on the Mail alert channel with the monitor's sound, and is announced even with every new message off. |
| Skip messages already read | On by default. A message already flagged read when the check found it is listed but not announced. |
| Webmail address | Where a tap on the notification goes, and an Open webmail button on the detail screen. |

New-mail notifications honour the master switch, the monitor's alert switch,
mute and quiet hours (silent then, not dropped), like repository news. None of
them bypasses Do Not Disturb. The folder moves on while muted, so nothing is
replayed when the mute ends.

Up is "signed in and read the folder", and the response time is the whole
conversation. A server that cannot be reached, a TLS failure or a refused
password is down and goes through the down track. A refused password is tried
once: the vault records it, and scheduled checks stop signing in until the
password is edited, because a server with a brute force guard bans the phone's
address after a few failures. Test in setup tries it again on purpose. A server
that says the sign-in is unavailable right now is not counted as a refusal.

The password is in the credential vault, as for a health monitor's sign-in:
encrypted on the phone, never in the store, a backup, the diagnostic log or a
webhook. A restored backup therefore asks for it again.

The detail screen adds an **Inbox** card: unread, total, the last arrival, and
the ten newest messages that arrived since the monitor started watching, with
the ones that matched an alert term marked.

Not done: IMAP IDLE for instant delivery, OAuth, and webhooks for new mail. An
outage of the mail server does reach webhooks, through the ordinary down track.

## Alerting

Every monitor either inherits the global alert policy or overrides it:

- **Down** and **recovery** notifications, independently toggleable.
- **Degraded** (latency-SLO) notifications on their own track, see below.
- **Sound**: silent · notification tone · alarm tone · ringtone.
- **Haptics**: six named patterns, Tick, Double pulse, Long buzz, Heartbeat,
  S·O·S, Escalating. Tapping a style plays it immediately so you can feel it
  before you trust it.
- **Escalation**: failure threshold (ignore blips), passes before the all-clear,
  cooldown between alerts, optional repeat-while-down nagging.
- **Passes before all-clear**, 1 by default, which is the old behaviour. Above
  one, an outage stands until that many checks pass in a row: the down notice
  stays up, an urgent page is held (neither repeated nor cleared), and webhooks
  hear "recovered" at the same moment the phone does, with the whole outage's
  length. The card says "Answering again · 1 of 3 good checks before the
  all-clear". Retry right away confirms these the same way it confirms failures,
  30 s apart. The card's colour is still the latest check, as it already was
  while a failure threshold was counting.
- **Retry right away**, on by default and shown only when the threshold is above
  one. The failures that confirm an outage are checked 30 s apart inside the same
  background run instead of one schedule period apart, so a threshold of three
  pages about a minute after the first failure rather than 30 minutes or more.
  See below.
- **Quiet hours** with midnight wrap-around, and an optional
  "still notify, but silently" bypass.
- Inline notification actions: **Re-check now**, **Mute 1h**, and
  **Acknowledge** on urgent alerts.

Android freezes sound and vibration onto a notification channel at creation
time, so a single channel could never honour per-monitor choices. Nightbell
materialises one channel per `(sound × vibration style × severity)` combination
on demand and routes each alert to the matching one. Channels are grouped so the
system settings screen stays readable.

### URGENT mode

A per-monitor switch for the things you cannot afford to sleep through.

While an URGENT monitor is down, Nightbell re-posts **one** notification on a
dedicated, DND-bypassing alarm channel every *N* minutes (default 5) until you
acknowledge it, from the notification action or from the monitor screen. It is
`ongoing`, so it cannot be swiped away.

On a locked phone the page takes the screen. It is opened with everything it
shows, the failure, how long the monitor has been down, how many checks failed,
the HTTP code and the latency, because it can start into a cold process and must
not wait on the store. Before 3.24.0 it was opened with the name and address
alone and read "Not responding" whatever had happened.

Acknowledging stops the repeats **for that outage only**. The monitor stays red,
the ordinary down notification stays where it was, and recovery re-arms the
loop, so the *next* outage shouts again. Urgent overrides cooldown and the
repeat toggle, that is the point, and breaks through quiet hours by default
unless **Still wake for urgent monitors** is switched off. It still honours the
master switch, the per-monitor alert switch, mute, a pause and the failure
threshold.

The whole state machine is `domain/UrgentAlerts.kt`: pure, and exhaustively
tested.

Because the urgent notification is `ongoing`, deliberately un-swipeable, its
lifecycle is treated as a **reconciliation, not a transition**. A healthy check
always issues a cancel rather than inferring one isn't needed, checks of one
monitor are serialised behind a per-monitor lock, and every tick sweeps
`getActiveNotifications()` against the ids monitors can currently justify. That
last one is the only way to catch a notification belonging to a monitor that has
since been deleted. See HANDOFF for the field bug that prompted all three.

### Spoken alerts

Off by default, and the switch is per monitor: **Say it out loud**, under a
monitor's alert settings, next to its sound and haptics. A monitor left on the
global alert settings follows the default policy's switch, so turning it on
under Settings, Alerts, Default alert policy covers the whole fleet in one go.
Settings, Alerts, Spoken alerts says how many monitors currently speak and has
"Turn on for all" and "Turn off for all" for the case where thirty monitors have
their own policies.

When it fires, the alert reads itself out: "Nightbell alert. Checkout API is
down. Host not found." The sentence is a template you can edit, and the four
placeholders sit under the field as buttons that add themselves: `{name}`,
`{reason}`, `{duration}` and `{others}`, filled in from the same facts the
notification carries. `{duration}` is left out of the default because an ordinary
alert fires the moment a check fails and would say "down for just now"; it earns
its place on an URGENT page.

A voice pronounces, it does not translate, and Nightbell's alerts are written in
English: there is one `values/strings.xml` and no translations. So an English
voice is the default even on a phone whose own language is something else,
because handing English words to another language's phoneme set produces
something that is neither language. The voice list is still offered, since
someone who writes their own sentence wants a voice to match it, and the card
says plainly that it changes pronunciation rather than language. To hear an alert
in another language, write the sentence yourself and leave out `{reason}`, which
is the one part Nightbell words. When the voice that will actually be used cannot
speak the language the sentence is in, including the case where the engine ships
only one language and there was never a choice, the card says so.

The voice is the phone's own text-to-speech engine, so nothing about a monitor
leaves the device. Only voices the engine reports as installed and usable
without a connection are offered: a synthesiser that fetches its voice over the
network would be silent during exactly the outage it was installed for. The card
also synthesises one word to a file before claiming the engine works, because an
engine can report an installed voice and then produce no audio at all, and
offers the system screen where voice data is installed when that happens.

An ordinary alert is spoken once when it goes down, and again on each repeat if
"Say it again on every repeat" is on. An URGENT page is spoken by the service
that owns the siren instead: once per page, so it inherits
`urgentRepeatMinutes`, with the siren muted for the sentence and restored
immediately after. Haptics keep going through it.

Everything that can silence an alert silences the announcement first, because
speech follows the notification's own verdict rather than re-deciding: the master
switch, the monitor's alert switch, mute, the failure threshold and quiet hours.
The ringer is checked on top of that, so a phone set to vibrate or silent never
speaks.

`domain/SpokenPage.kt` builds the sentence and resolves which policy applies, so
what gets said and the count Settings shows cannot disagree. It is pure, and
unit-tested: URLs are read as hostnames rather than spelled out with their
scheme, durations are words rather than `4m 12s`, and a failure message carrying
half a JSON body is cut at a word boundary. `data/alerts/PageSpeaker.kt` owns the
engine.

### Latency SLOs and DEGRADED

`Health.DEGRADED` now means something. Give a monitor a **latency budget** (or
inherit the global default, 2.5 s) and a successful response slower than it
becomes DEGRADED, amber, not red, because the service answered.

Degraded has its own alert track with its own cooldown, its own repeat setting
and its own recovery notification, deliberately independent of the down track:
"slow" and "broken" are different incidents, and a slow morning should not eat
the cooldown an outage needs. An outage always supersedes slowness, so you never
get two notifications for one event.

### The latency reference, and how often it is contacted

The baseline needs a control, so Nightbell times a known-good endpoint and
subtracts whatever the connection itself is adding. That endpoint is
`connectivitycheck.grapheneos.network/generate_204` by default, it is a free text
field in Settings, and none of it happens with **Discount my connection** off.

It is timed once per check *pass*, never once per check, and never twice inside
`CheckEngine.REFERENCE_MIN_INTERVAL_MS` (45 s). That constant is a floor, not a
cadence. What sets the real rate is how often a pass runs: with strict mode off
the only recurring pass is the 15-minute sweep, so four requests an hour is the
ceiling and Doze makes it fewer; with strict mode on the service loop wakes every
15 to 60 s, so the floor becomes the real limit at roughly one a minute. Pull to
refresh and "Check all now" run a pass too, which is the case the floor exists to
absorb.

If the endpoint stops answering, the gap doubles per consecutive failure up to six
doublings, so a network that blocks it settles at one wasted request every 48
minutes rather than one per pass. Absent readings are not an error: the baseline
maths treats them as "judge the latency raw".

The same endpoint settles **Check my connection first**. A check that reached
nothing (DNS, connect, timeout, no reply) is only dropped as a local outage when
the endpoint fails the same way *and* has earned the right to speak for the
network. It earns that by answering within the last six hours, or, past that, by
having answered within six hours of the last moment anything public reached the
network, for at most two days after that moment (`Reachability.stillVouches`).
The second rule is issue 23: a phone in flight mode with the network still up on
paper stayed quiet for six hours and then paged "Can't resolve", because the
readings had aged out. A network that blocks only the endpoint keeps passing its
other monitors, and each pass moves that moment forward, so it still pages after
six hours as before. Monitors on loopback, private, link local or `.local` style
hosts do not count as passes for this, because a router answers when the uplink
behind it is dead. The two times live in the store as `reach`, written at most
once per five minutes.


### How background checks actually run

Three layers, and the app is explicit about what each one can promise:

| Layer | Cadence it can honour | Notes |
| --- | --- | --- |
| Per-monitor `PeriodicWorkRequest` | the monitor's interval, **floored at 15 min** | Android's floor, not a Nightbell setting |
| 15-minute repair sweep | anything overdue, at 15-min granularity | also re-arms missing periodic work |
| Strict foreground service | exactly as configured, down to the 1 minute minimum | costs a permanent notification and battery |

**Sub-15-minute intervals cannot be honoured in the background.**
`PeriodicWorkRequest.MIN_PERIODIC_INTERVAL_MILLIS` is 15 minutes and WorkManager
clamps anything shorter, silently. Nightbell clamps it *visibly* instead: the
scheduler coerces to the floor, the sweep still picks the monitor up as overdue
on every wake, and the Settings → **Checker health** card says so in as many
words. Strict mode is the only way to get the interval you asked for, and that is
the honest answer rather than a promise the platform will not keep.

Nothing re-arms itself from inside its own execution, and every reconciliation
uses a policy that **cannot cancel work in flight**
(`ExistingPeriodicWorkPolicy.UPDATE` for cadence, `ExistingWorkPolicy.KEEP` for
"check now"). That is not a style preference, see the 1.6.0 section of HANDOFF
for what the previous `REPLACE`-everywhere design did to real users.

### Confirming a failure

A threshold above one used to be counted in scheduled checks, and in the
background a scheduled check is 15 minutes away at best. With **Retry right
away** on, a failing check that is still short of the threshold is re-checked
`QuickRetry.GAP_MS` (30 s) later, and again, until the monitor either passes or
reaches the threshold and alerts. The rules are in `domain/QuickRetry.kt`.

- The retries run inside the worker, sweep or reconnect pass that found the
  failure, before it returns, because a delayed one-time work request is
  exactly what Doze holds back. In strict mode the service loop simply wakes
  for them.
- Doze still decides how long that run lives. Measured on API 34 with
  `dumpsys deviceidle force-idle`: an app under battery optimisation has its
  running worker stopped the moment the phone goes idle, and its network cut,
  so the retries left over go back to the schedule, and the next worker that
  runs takes the overdue one first. Exempted from battery optimisation, the
  same worker kept retrying 30 s apart through deep idle and paged on time.
  The sleeping case is therefore no worse than before this existed, and only
  better with the exemption or strict mode.
- A loop that finds a retry already taken by another (the sweep and the
  monitor's own worker both wake for it) keeps waiting for the next one. It
  only gives a monitor up when nobody checked it.
- One run spends at most `QuickRetry.BUDGET_MS` (7 minutes) on them, enough
  for the nine retries a threshold of 10 needs and still inside WorkManager's
  10 minute limit. Anything left goes back to the schedule. The sweep confirms
  last, after the urgent tick, so a page already repeating never waits on them.
- Muted monitors and a switched off master switch are not retried: nothing
  would be posted at the end of it.
- They go through the same gates as any scheduled check: offline, a pause, and a
  dead local network all end the retries without counting them as failures.
- Only a check that produced a failing verdict starts one, so a phone sitting in
  a car park does not re-check every monitor twice a minute.
- GitHub repositories stay on their schedule, because they spend a shared rate
  limit.
- A failing card that has not alerted yet says where it stands: "1 of 3
  failures before it alerts". It does not claim to be retrying, because whether
  a retry is running depends on the network and the budget, which the card
  cannot see.

### Checker health, separately from monitor health

A check can fail to produce an answer for three very different reasons, and Nightbell
now keeps them apart:

| | What it means | What the user gets |
| --- | --- | --- |
| **Monitor failure** | the site is down, the selector is gone, the status is wrong | notification + vibration, per policy |
| **System-limited** | Doze, battery saver, no connectivity, background restricted | shown in Settings; **never** a notification |
| **Checker fault** | an exception escaped Nightbell's own checker code | its own quiet channel, only once verified |

The middle row is the one that was missing, and its absence is why cancelled
checks used to arrive as outages. A checker fault needs **three consecutive
internal errors with no completed check in between** before it says anything, is
held in memory only (so a restart cannot inherit a stale claim), and clears the
instant any check produces a verdict, passing *or* failing.

**Coroutine cancellation is not any of the three.** WorkManager replacing work, a
foreground service stopping and a screen going away all cancel checks constantly;
none of them is evidence about anything, and Nightbell records and says nothing.

### Strict foreground monitoring

WorkManager is the right default, battery-friendly, survives reboots, but Doze
can defer work for a long time and its periodic minimum is 15 minutes. A monitor
set to "check every minute" does not check every minute.

Turning on **strict foreground monitoring** runs a foreground service that keeps
your intervals exactly. It sleeps until the next monitor is actually due rather
than polling on a fixed tick, and WorkManager stays armed underneath as a repair
sweep, so a service the OS kills still gets checks eventually.

The tradeoffs, stated plainly in the UI as well as here:

| | Strict off (default) | Strict on |
| --- | --- | --- |
| Cadence | best-effort; Doze may delay | as configured, down to the 1 minute minimum |
| Battery | negligible | real, a wake per due check |
| Notification | none | permanent, un-dismissable (Android's rule) |
| Survives reboot | yes | yes |
| Survives OS kill | yes | restarted by `START_STICKY` + the sweep |

An unacknowledged URGENT outage starts the same service on its own regardless of
the setting, and stops it the moment you acknowledge or the monitor recovers.

The service declares `foregroundServiceType="specialUse"` rather than
`dataSync`, because `dataSync` is capped at six hours per day from Android 15 (API 35), which
would silently break the one guarantee strict mode exists to make. Shipping this
through Google Play would need that subtype justified in review; sideloading is
unaffected.

## Webhooks

Events can be posted somewhere besides this phone's notification shade: a team
channel, a push service, an automation tool, a script. Settings, Alerts,
Webhooks. Each place is a **target**, and a target has a format, an address,
the events it wants, the monitors it covers and a few switches.

Everything is sent straight from the phone. There is no relay and no account.

### Formats

| Format | Address | What is sent |
| --- | --- | --- |
| Plain JSON | any URL | the documented object below |
| Microsoft Teams | a Workflows webhook URL | an Adaptive Card 1.4 in a `message` envelope |
| Slack | an incoming webhook URL | `text` plus `blocks`; Mattermost and Rocket.Chat read `text` |
| Discord | a channel webhook URL | one embed, coloured by severity, with mentions disabled |
| Google Chat | a space webhook URL | `text` |
| ntfy | the topic URL | JSON to the server root, with title, priority, tags and click |
| Gotify | server URL with `?token=` | JSON to `/message` with a priority |
| Telegram | the bot token, plus a chat ID | `sendMessage`, plain text, no parse mode |
| Custom request | any URL, placeholders allowed | your method, content type, headers and body |

Teams' old Office 365 connector URLs (`*.webhook.office.com`) are retired by
Microsoft. The editor warns about one and still lets it be saved.

Every chat format says the same two things, a title and a sentence, so a
monitor reads the same in Teams as in Telegram:

| Event | Title | Sentence |
| --- | --- | --- |
| `down` | Payments API is down | Unexpected status: HTTP 503 |
| `still_down` | Payments API is still down | Down for 35 min. Unexpected status: HTTP 503 |
| `recovered` | Payments API is back up | Down for 37 min. Answered in 212 ms. |
| `degraded` | Payments API is slow | Answered in 3.2 s, over its 2.5 s budget. |
| `degraded_recovered` | Payments API is back to normal speed | Answered in 340 ms, inside its 2.5 s budget. |
| `certificate` | Payments API's certificate expires in 3 days | Issued by R11. |
| `github` | the repository notification's own title | its own line |
| `acknowledged` | Payments API: urgent page answered | Acknowledged on On-call Pixel. It is still down. |
| `test` | Test from Nightbell to Ops | If you can read this, the webhook works. Nothing is down. |

### When something is sent

Down, still down, back up, slow and back to speed each run on a **track of
their own per target**, through the same escalation as the phone:
the monitor's failure threshold, cooldown and repeat interval. "Still down" is
the repeat; ticking it on a target turns the repeat on for that target at the
monitor's interval, even where the phone does not repeat.

A target either follows the phone or does not:

- **Not following** (the default) ignores what is about the phone's owner:
  quiet hours, a mute, the master alert switch, and the monitor's own alert
  switches. A channel is read by people who are awake when you are not.
- **Following** sends only when the phone would notify as well.

Its own track is why a target that ignores quiet hours still posts an outage
once and not on every check of the night: the phone's track stops advancing
while it is quiet, so reading the phone's state would look like a fresh outage
each time.

Certificate notices, repository news and an acknowledged page have no
escalation to run. They go out when the phone's own decision says so; a target
that does not follow the phone also gets repository news during the phone's
quiet hours and mute.

Three things stop every webhook regardless:

- a **pause** from the dashboard, because a pause means this phone's signal is
  not to be believed, and a car park should not report outages to a team;
- the phone being **offline**, or an outage that **Check my connection first**
  proves is local, because no check runs at all then;
- the **Send webhooks** switch, which also throws away anything waiting.

### Delivery

Events are written to an outbox in the store before anything is sent, so a
check that runs in a WorkManager process Android reclaims a moment later still
gets its events out. The app then tries straight away and arms a WorkManager
wake a minute later as a backstop.

- A 2xx is delivered. No answer, 408, 425, 429 and 5xx are retried at 30 s,
  1, 2, 4, 8 and 16 min, then every 30 min. `Retry-After` in seconds wins, up
  to an hour.
- Any other 4xx is a refusal. The same message would be refused the same way
  forever, so it is dropped and the target's row says why.
- After a day of retrying a delivery is dropped and counted.
- Deliveries to one target go in the order they happened. A down that is
  backing off holds back the recovery behind it.
- At most 200 deliveries wait in total. Past that the oldest go, and are
  counted against their target.
- Each delivery has an id that survives its retries, sent as
  `X-Nightbell-Delivery` and `delivery_id`. Delivery is at least once, so a
  receiver that cares can drop a repeat.

The settings row under each target says, in order of importance: off; needs
its address; failing, with the receiver's reason; waiting; last delivered;
nothing sent yet. Failing is the only rose one.

### Plain JSON

```json
{
  "schema": 1,
  "event": "down",
  "event_label": "Down",
  "severity": "down",
  "title": "Payments API is down",
  "text": "Unexpected status: HTTP 503",
  "monitor": {
    "id": "…",
    "name": "Payments API",
    "url": "https://pay.example.com/health",
    "kind": "Status check",
    "groups": ["Production"]
  },
  "check": {
    "reason": "Unexpected status",
    "message": "HTTP 503",
    "detail": "…",
    "status_code": 503,
    "latency_ms": 412,
    "slo_ms": 2500
  },
  "at": "2026-10-07T14:02:00Z",
  "at_unix": 1791381720,
  "down_since": "2026-10-07T13:57:00Z",
  "down_for_seconds": 300,
  "certificate_days_left": null,
  "link": "https://pay.example.com/health",
  "sender": "On-call Pixel",
  "delivery_id": "…",
  "test": false
}
```

`severity` is `down`, `warning`, `good` or `info`. `schema` changes only if a
field changes meaning. The monitor's address is sent without any `user:pass@`
in it, and `detail` is cut to 500 characters.

### Custom requests and placeholders

Method, content type, headers and body are yours. `{{name}}` placeholders work
in the address, in header values and in the body:

`event`, `event_label`, `severity`, `title`, `text`, `monitor`, `monitor_id`,
`monitor_url`, `link`, `kind`, `reason`, `message`, `detail`, `status_code`,
`latency_ms`, `latency`, `slo_ms`, `at`, `at_unix`, `at_local`, `down_since`,
`down_for`, `down_for_s`, `cert_days_left`, `groups`, `sender`, `delivery_id`,
`test`.

Values are escaped for where they land: JSON string escaping in a JSON body
(write `"{{title}}"` inside quotes), URL encoding in a form body and in the
address, and nothing in a plain text body. An unknown placeholder is sent as
typed, and the editor names it. An empty body sends the plain JSON object.

### Headers and signing

Every request carries `User-Agent: Nightbell/<version>`, `X-Nightbell-Event`
and `X-Nightbell-Delivery`. Extra headers can be added per target, for ntfy's
`Authorization: Bearer …` or anything else.

With a signing secret set, a request also carries:

```
X-Nightbell-Timestamp: 1791381720
X-Nightbell-Signature: sha256=<hex HMAC-SHA256 of "1791381720.<raw body>">
```

The timestamp is the moment that attempt left, so a retry is signed afresh.
Checking one in Python:

```python
expected = "sha256=" + hmac.new(secret, f"{ts}.{body}".encode(), hashlib.sha256).hexdigest()
```

### Secrets

A webhook address is the permission to post into that channel. Addresses,
header values and the signing secret are treated like the GitHub token: shown
redacted once saved (`hooks.slack.com/…wxyz`), never written to the
diagnostic log, scrubbed out of any error message before it is stored or
shown, and left out of a backup unless **Include tokens and webhook
addresses** is on. A target imported without its address stays configured and
says it needs the address pasted again. Queues, tracks and delivery history
never travel in a backup.

A target can accept any certificate, for a self-signed receiver on a homelab
box, and can go through the SOCKS5 proxy from Settings, for a receiver on a
hidden service. Without a proxy configured, a target set to use one sends
nothing rather than going out directly.

The monitor screen lists every webhook its events go to, each a link back to
that webhook's settings.

## Home-screen widget

A worst-first list of monitors, configurable per instance:

- **Theme**: black · white · blue, each a solid rounded surface, because a
  widget has to stay legible on a white beach photo and a black AMOLED wallpaper
  alike, and translucency cannot promise that.
- **Density**: compact (dot · name · status) or detailed (adds host, latency and
  the failure message).
- **Header pieces, independently**: the mark, the word "Nightbell", the fleet
  summary ("1 of 6 is down") and the settings cog each switch off on their own.
  They used to be one flag, which meant the only way to drop the summary was to
  lose the branding with it.
- Show/hide the last-checked footer, and optionally hide healthy monitors
  entirely.
- **Monitors**: automatic, or capped at 1-10. Automatic lists as many as the
  size the widget was dragged to can hold, which is the setting a widget should
  have had from the start: the cap used to be applied before the layout was
  planned, so a widget with room for twelve rows drew five and counted the rest
  as "+7 more" with a third of its surface empty. Any overflow is still
  disclosed as "+N more" rather than silently truncated.
- **Columns**: automatic, or pinned to 1-3. See below.

Tapping the widget opens the dashboard; tapping a row deep-links to that
monitor's detail screen. Placing several widgets gives each its own
configuration, stored in a separate DataStore keyed by `appWidgetId` so a
corrupt widget preference can never take the monitor list down with it, and so
it survives an APK update. Widgets refresh after every completed check, plus the
platform's 30-minute periodic tick.

### Finding a placed widget's settings

Three routes, because the platform only reliably gives you one and it did not
exist below Android 12:

1. **The cog in the widget itself.** Works on every launcher and every API level;
   can be switched off per widget if you prefer the cleaner look.
2. **Long-press the widget** → its settings entry. This is
   `widgetFeatures="reconfigurable"`, added in API 31 and ignored below it.
3. **Settings → Home-screen widgets**, which lists every placed widget.

Reported as a real problem: once the widget was on the home screen its
configuration was unreachable.

### Columns

A widget's height is whatever the user dragged it to. Flatten one and the old
single-column layout stopped drawing monitors past the fold: they were still in
the list, still counted in "+3 more", and invisible. A short widget has spare
*width*, so monitors spill sideways into a second or third column instead.

`WidgetLayout` decides the shape from `OPTION_APPWIDGET_MIN_WIDTH` and
`OPTION_APPWIDGET_MAX_HEIGHT`, which the launcher reports through
`onAppWidgetOptionsChanged`. It is a pure function with no Android types in it,
because it is the arithmetic that decides whether a monitor is visible at all and
the only other way to exercise it is to drag a widget around a home screen by
hand, which is to say never. Twenty-seven unit tests cover the cell sizes a
phone launcher actually offers, including the 531x300 one this was reported
against.

Five rules earn their keep:

- **Width always caps the column count.** No number of monitors justifies a
  column too narrow to read a name in, so a forced count of 3 still collapses on
  a two-cell-wide widget. The floor is about 104dp a column, counted with the
  12dp gutters taken out: dividing the bare width by 104 said three columns fit a
  340dp widget, where three columns are 96dp each and every name ellipsised.
- **The cheapest shape that shows everything wins, and the footer is cheaper than
  a column.** One column is tried before two, and within a column count the
  timestamp is spent before another column is added: at 250 square that one row
  is the difference between six monitors and five with a "+1 more". A column
  costs width, and a narrow column costs the latency reading beside every name,
  so it is the more expensive of the two. The footer only goes when losing it
  means nothing is hidden: dropping it to show fourteen of twenty would take away
  the one line saying the list is incomplete, which is a worse widget than twelve
  and an honest "+8 more".
- **Below roughly 150dp a column, the trailing value is dropped.** Two columns in
  a four-cell widget leaves about 105dp each, and "DOWN" or "4100 ms" was eating
  enough of that to truncate "Marketing site" to "Market…". The dot already
  carries health and the number is one tap away, so the name wins.
- **A widget too short for both a footer and a monitor drops the footer.** A
  header, one row and a footer come to more than a four-by-two widget's 110dp.
  This is the same trade as the rule above, at the size where there is nothing
  left to trade: the footer goes whether or not its height buys a whole row,
  because the alternative is a monitor clipped down to a coloured dash.
- **The heights it divides by are measured, not read off the XML.** A compact row
  is 28.95dp, not the 27 that was assumed from its attributes, so a widget with
  room for six rows planned seven and drew the last one past the bottom edge.
  Each height is a line through the font scale, since every text size here is sp
  and someone reading at 200 per cent gets rows half again as tall in the same
  box. `WidgetInstrumentedTest` measures the real views against those lines at
  100, 130 and 200 per cent, and lays the whole widget out at four heights to
  check that nothing planned ends up drawn outside it.

`RemoteViews` has no flexbox and cannot set `LayoutParams`, so a column is its
own layout file carrying `layout_weight="1"`, added into a horizontal container,
with rows added into it before it is added to the parent. The gutter between
columns is `setViewPadding` on every column but the first, since padding is
remotable and margins are not.

Rows fill column-major, so the worst-first ordering still reads top to bottom in
the first column before continuing in the second.

### Colours and transparency

Three presets (black, white, blue) plus **Custom**: a background colour, a text
colour, and a background-opacity slider that goes all the way to zero, at which
point the widget is text on your wallpaper and nothing else.

The surface is a tintable `ImageView` behind the content, not a background
drawable on it, because `RemoteViews` cannot recolour a `View` background on
API 26 to 30. `setColorFilter` plus `setImageAlpha` give an arbitrary colour at an
arbitrary opacity while keeping the rounded corners a flat `setBackgroundColor`
would throw away. The hairline edge is its own layer and fades out with the
surface, so a fully transparent widget has no ring floating around it.

Presets deliberately ignore the opacity slider: they are defined surfaces with
known contrast, and letting a stray opacity value apply to them would quietly
turn a legible preset illegible. Picking a pale custom background moves the text
colour to something readable *unless* you have already chosen one yourself.

## The live strict-monitoring card

On Android 16 the strict-monitoring notice draws its own history. `ProgressStyle` (the
template rideshare and delivery apps use) gives a horizontal line of coloured
segments with milestone points and a tracker riding along it, and it is the only
template the platform will promote to a status-bar chip and expand on the lock
screen. `LiveTimeline` turns the check history into that shape; `LiveCard` hands it
to the notification.

Reading the line:

| What you see | What it is |
| --- | --- |
| Green / red stretch | a **band**, one run of an outcome, as wide as it actually lasted |
| Taller red block | a **marker**, where an outage *began* |
| Grey tail past the dot | the wait until the next check |

The marker is not redundant with the band it sits on. The shortest possible outage
is one bucket, a couple of per cent of the width, which on screen reads as a
rendering artefact: the block is what makes a single failed check findable, and the
band is what makes a long one measurable.

### What the card follows

Settings, Checks, **Live card** sets three things, and each one is on the
notification as soon as it is tapped. A preview above the choices shows the title,
the text and the line exactly as the notification will have them.

- **Follows:** Everything, One group or One monitor. Following a group titles the
  card with its name ("Servers · 1 of 3 is down"); following a monitor titles it
  with that monitor's state. An outage outside what the card follows is still
  written under the line ("Elsewhere: 1 more is down"), so following one monitor
  cannot make the permanent notification look calm while another is down. A group
  or monitor that is deleted, or a group left empty, falls back to everything.
- **Window:** Auto (as far back as the stored checks go, up to a day), 1 h, 6 h or
  24 h. A fixed window starts each monitor from its last verdict before the window,
  so an outage that began earlier is red from the left edge.
- **Label at the end:** Next check (the countdown), Uptime (share of checks in the
  window that passed, rounded down, so 99.9% never reads 100%) or Latency (the
  slowest reply right now).

Below Android 16 there is no line, so the same choices change the notification's
text. With checks paused, strict monitoring is not running and Settings says so
next to a **Resume checks** button rather than leaving the preview to imply a
notification that is not there.

### Three things it used to get wrong

All three were reported from a device and none was visible from reading the code.

**The window was measured from checks it could not draw.** The span came from the
oldest retained sample of any age and was then clamped to 24 hours, so one straggler
older than a day stretched the line to a full day and was immediately skipped for
falling before the window start. Every bucket between the left edge and the first
drawable check stayed unknown, and carrying forward cannot rescue them: it
propagates left to right and there is no earlier bucket to inherit from. Half a bar
of grey under a label claiming a day of history. Samples older than the ceiling are
now dropped *before* the span is measured, so the label describes the line drawn.

**Compression invented outages.** Capping the band count used to absorb the shortest
non-outage band into a neighbour, and the neighbours of an up-band are outages by
construction, since same-tone runs are already fused, so the absorbed uptime could
only ever be handed to an outage, and the adjacency pass then merged the two red runs
into one. Measured on a monitor that alternated pass/fail every half hour for a day:
24 buckets genuinely failed, the line drew 40, and the longest drawn run was 33, a
claimed sixteen and a half hours of continuous downtime that never happened. The old
guarantee that outages are never merged *away* was true and beside the point.
Compression now reports each group's real composition, so the drawn red total matches
the real one exactly, at the cost of approximating order within a group.

**A live outage could be painted over.** Carry-forward ran on the fleet-merged tone,
so a monitor checking every five minutes filled every bucket after an hourly
monitor's failure with green: the line drew green to the right edge under a red
tracker and a "1 DOWN" chip. Each monitor now carries its own last verdict before the
fleet merge.

### The countdown on the line

The tail's width says *how much* of the wait is left; the label at the end of the line
says how much in words: "15m", "4m", "now". Both come from the same `nextCheckInMs`,
so they cannot disagree.

`ProgressStyle` carries no text: segments and points take a colour and nothing else. It
does take an icon at each end, and an icon is a bitmap, so the label is drawn into one.
Three things about that slot were learned the hard way, on a device:

- **It centre-crops to a square.** A bitmap sized to its text is trimmed from both ends,
  "1h20m" rendered as "h20", "now" as "how". The canvas is square and the text is fitted
  into it, so a short label renders larger than a long one.
- **It renders full colour**, not the alpha mask a status-bar small icon gets. Proven by
  posting red/green/blue stripes into it and getting three stripes back.
- **Glyphs must be filled, not knocked out.** The first version punched the text out of a
  pill, which put the card behind it (a colour this code neither chooses nor can
  measure) on one side of the contrast ratio. It measured 2.5:1 and was reported from a
  device, accurately, as unreadable.

There is no container behind the label now, so the ink follows `uiMode` exactly as the
tones do: dark slate on the light shade, light grey on the dark one. One limit worth
knowing: a *colourised* card is pinned to `nightbell_ink` whatever the system theme is, so on
a light-themed phone whose card wins promotion the ink resolves the wrong way. The same
inversion already affects the segment colours, and fixing it means deciding colourisation
before the style is built rather than after.

### The tail is a gauge, not a measurement

It is the only part of the drawing not to scale, deliberately. To scale it cannot
move: a bucket is `spanMs / 48`, so on the fifteen-odd hours a real fleet accumulates
a bucket is nearly nineteen minutes and a fifteen-minute countdown floors to the same
value full and empty alike. It spends a fixed sixth of the bar and empties across it
instead.

It is also paced by **one** monitor (the fastest, ties broken by id) rather than by
whichever is due soonest. "Soonest across the fleet" is the literal next check and is
useless as a gauge: eight monitors on a fifteen-minute interval are staggered, so one
is always nearly due, the value sits near its floor and resets every couple of
minutes. Reported as the tail "not moving at all"; it was moving, in a fast erratic
sawtooth indistinguishable from stuck.

## The launcher icon

The mark is a bell with a heartbeat trace knocked out of it, and it is the brand
blue. The trace is the same six points that *were* the whole mark from 2.4.3 to
2.5.0, scaled to 0.42 and centred inside the bell rather than redrawn, so 3.0.0's
rename kept the old drawing instead of discarding it. A bell says the name; the
trace says what the app does.

Blue and not red or green, for a reason the palette cares about. The trace used to
be red, the one element that meant failure, and a logo drawn as one red line reads
as permanently broken. Red still means failure everywhere the *data* lives (charts,
history strip, status orbs), and green still means working there. The mark stays out
of that vocabulary entirely.

The cutout is a real hole rather than a dark line painted over the bell, which
matters in the two places the system tints the icon flat from its alpha channel: the
themed launcher icon and the status-bar glyph. A painted-on hole would vanish there
and leave a solid bell. `docs/brand/android_assets.py` computes the hole as a
subpath and fills with `evenOdd`, because a vector drawable has no `<mask>`.

All six drawables carry the trace. 3.0.0 and 3.0.1 shipped the widget header and
the status-bar glyph solid, on the claim that the slot was "under two pixels" at
that size. That was the dp figure read as pixels: the widget header is drawn at
18dp and its slot is 1.01dp, which is 2px at xhdpi, 3px at xxhdpi and 4px at
xxxhdpi. The two 24dp canvases widen it by a third anyway, because the hole has to
survive a 1x density, and a slot that closes up is worse than one slightly heavier
than the master.

## The cold-start animation

`ui/NightbellSplash.kt`. The bell arrives, rings, and the word wipes in beside it,
over 2.8 s, on cold start only.

It is one `Animatable` from 0 to 1 with each beat reading its own window out of it,
so the beats cannot drift apart and re-timing the sequence is editing a table
rather than chasing delays through nested coroutines. The mark it draws is
`NightbellMark`, the same composable the dashboard header uses, so the splash
cannot drift from the icon it is introducing.

Three things it has to get right and one it deliberately does not do:

- **The platform draws its own splash first.** From Android 12 every cold start
  gets one whether the app asks or not, and the default puts the launcher icon on
  a white circle. `values-v31/themes.xml` sets the splash ground to the void and
  the icon to the mark with no plate, so the system's screen is the first frame of
  ours instead of a competing one.
- **The bell starts where the platform left it.** The system centres the icon; this
  row centres bell *and* word, so handing over would slide the bell left by half
  the word. The row starts shifted right by half the measured word block and drifts
  into place as the word arrives.
- **The last 0.7 s is the finished lockup sitting still.** That hold is the point,
  not padding: an opening that dissolves the instant it resolves reads as a glitch.
- **It does not animate the cut.** An earlier version carved the trace into the
  bell here. It looked good alone and was wrong in sequence, because the system
  splash already shows the finished icon, so the bell arrived whole, lost its
  heartbeat and grew it back.

The whole thing is skipped when `rememberSystemAnimationsEnabled()` is false. A
splash is decoration, and that setting is asking us not to play decoration.

It ships as a **legacy** icon rather than an adaptive one. That is deliberate, and the reason is worth writing down because it cost two
rounds of chasing the wrong thing.

The mark was originally drawn on an opaque ink plate. Asked to make the
background transparent, the obvious move is an `<adaptive-icon>` whose
`<background>` is `@android:color/transparent`. It renders solid black.
`AdaptiveIconDrawable.draw()` fills its layer bitmap with `Color.BLACK` before it
composites the background and foreground, because the format assumes the
background is opaque. So the black is not a launcher bug and not a stale icon
cache: it reproduces in Settings' app-info screen, and survives clearing the
launcher's data.

What Android actually guarantees is that an app icon gets a *filled shape*:

| Icon format | Result |
| --- | --- |
| Adaptive with a transparent background | the framework fills it black |
| Legacy with transparency | most launchers wrap it in a light plate |

There is no transparent app icon on Android. Legacy is nonetheless the closer of
the two: it is genuinely transparent wherever a launcher does not apply its
legacy wrapping, and where one does the result is a clean light plate rather than
a black one. The cost is themed ("monochrome") icons, which only the adaptive
format carries: `ic_launcher_foreground` and `ic_launcher_monochrome` are kept,
unused, for whenever a plate is wanted back.

`LauncherIconInstrumentedTest` pins the things that are actually in the app's
control: that the manifest does not point at an adaptive icon, and that the
drawable it does point at has transparent corners, draws its trace in the brand
blue, and no longer paints the ring across the top. All of it was invisible to
review: a dark icon on a dark background looks the same either way.

### One geometry, five copies

The mark exists as the launcher icon, the widget header mark, a notification
silhouette, an adaptive foreground and a Compose composable, each needing
different stroke weights on a different canvas. They are generated from the
brand drawing by `docs/brand/android_assets.py` rather than scaled by hand,
because the first hand-scaled set shipped a legacy icon whose trace vertices were
simply wrong and a Compose mark that did not match the vectors. Run it after
changing any geometry:

```bash
python3 docs/brand/android_assets.py
```

As of 2.4.3 each copy is the single trace path (the ring direction 30 drew around
it is gone) fitted to its canvas and vertically centred. The generator computes
that fit from the trace's own bounding box, so `size` still means the drawn mark's
extent and the copies cannot drift apart.

## Moving between installs

**Settings → Backup and transfer** writes every monitor, its sample history and
your settings to a JSON file, through the Storage Access Framework, so Nightbell
needs no storage permission, the destination is yours to pick, and nothing is
uploaded anywhere.

It also exists because **3.0.0 changed the app's `applicationId` from
`me.river.pulse` to `me.river.nightbell`, and that is not a rename.** Android
identifies an app by that id, so 3.0.0 installs *beside* Pulse 2.x rather than
updating it: new data directory, no monitors, and no way for it to read the older
install's files. No signing key or manifest setting changes that. Export from the
old install, install the new one, import, and export **before** uninstalling
anything, because once the old app is gone so is its data. (2.0.0 did the same
once before, when it moved 1.x to `me.river.pulse`.)

Placed home-screen widgets do not come across either: a launcher stores the
provider as a fully-qualified class name, so they belong to the old app. Drag them
back on after importing; their settings are in the backup.

An import **replaces** what is on the device rather than merging, and says so
before it does it. What it carries is monitors, settings, mute windows and
history. What it deliberately does not carry is any record of notifications
already posted: health resets to unknown until this install has actually checked
something, and the alert bookkeeping resets with it. Importing an in-progress
alert state would suppress the first real outage on the new device, see the
1.7.0 and 2.0.0 sections of HANDOFF for why that is the same trap twice.

## Being told about a new Nightbell

**Settings → About → Nightbell updates** switches the check on, picks the source
and offers **Check now**. When a newer version exists the app says so twice: a
notification, once per version, and a modal banner on the dashboard that keeps
saying it until the user answers. **What's new** on either opens that version's
entry on `nightbell.app/changelog`, through the `url` in the site's manifest.

The first launch on a newer version shows a toast, **Updated to** with a
**What's new** action, once per version and never on a fresh install. It is
decided by `AppUpdate.justUpdated` from `UpdateState.lastRunVersion`. The card
also keeps **What's new in** the installed version, outside the update switch.

Three sources, at most one check every six hours:

| Source | Reads | Default for |
| --- | --- | --- |
| **nightbell.app** | `nightbell.app/v1/release.json`, a static file naming the current release | Everything except an F-Droid install |
| **GitHub** | `api.github.com`, the newest release on the repository | Nobody, and it stays selectable on purpose |
| **F-Droid** | `f-droid.org/api/v1`, the newest build F-Droid has published | An install whose installer package was F-Droid, Droid-ify or Neo Store |

The site is the default since 3.10.0, and an install that predated it is moved off
GitHub once. An F-Droid install is never moved: F-Droid publishes on its own
schedule, so the site's newest tag is as unreachable for them as GitHub's was.

### The version check is counted

The request to `nightbell.app` is the only one Nightbell makes that exists partly
for the maintainer's benefit, so it is worth being exact about. It carries a
`User-Agent` of `Nightbell/<version> (Android)`, plus `new` on an install's first
ever successful check and `tap` when the user pressed Check now, so at most
`Nightbell/<version> (Android; new; tap)`. Nothing else. The origin logs a
timestamp, a status and that string, in `census.log`, and the log format holds no
address and no hash of one. `website/deploy/scripts/deploy.sh` refuses to deploy if
`$remote_addr` or an alias appears in it.

That yields two numbers: an exact count of installs, from the word `new` said once
per install per lifetime, and a floor on active installs, from scheduled requests
per day over four. `tap` exists to keep the second one honest, since Check now
passes `force` and skips the interval, so a tapped check is excluded from that
division and counted only in the version histogram. Neither number can be traced
to a device, because there is no per install identifier in the app to log. Retention curves are the thing this deliberately
cannot produce, since linking two days of the same install is what an identifier
is for.

`censusSent` in `UpdateState` is the flag behind the word. It is set only when a
manifest comes back parsed, so an install that is offline for its first three days
is still counted as new on the fourth, and it survives everything the user can
answer about a version. Clearing the app's data resets it, which counts a wipe and
reinstall as two installs.

The switch that stops the check stops the counting with it, and choosing GitHub
moves the request to a third party who will not tell the maintainer anything. Both
of those are the point rather than a loophole: a count nobody can decline is a
different thing than a count.

**The notification opens the app, not a browser**, whenever the release has an
APK behind it. Both GitHub and F-Droid publish one, so the route turns on whether
there is a file rather than on which source published it. The tap lands on the
dashboard where the banner offers **Install**, and it clears any "Remind later"
deferral on the way, because that deferral quietens the surfaces that appear on
their own and a deliberate tap is not one of those. A release with no APK is the
one case where a page is the only route, and there the notification still opens
it.

Nothing is downloaded until Install is pressed, and Android asks again before it
replaces the app. Where Android has not been told to allow installs, the button
reads **Settings** and says what it will do, rather than being an Install button
that opens a settings screen.

## The diagnostic log

**Settings → About → Diagnostic log** records what Nightbell is doing to a text
file the user can export and hand to somebody. It exists because a report used
to arrive as a sentence and get answered with a guess: `adb logcat` is the only
place the app's own account of itself lived, and a phone is not a machine that
can read it.

The switch governs the **file** and nothing else. Three sinks, and only one of
them is optional:

| Sink | When | Where |
| --- | --- | --- |
| logcat | always | `adb logcat -s Nightbell`, unchanged from before this feature |
| a ring of 500 lines | always | memory only, never disk |
| the file | while the switch is on | `filesDir/diagnostics/`, capped at 192 KB with one rotation |

A crash is the exception and is recorded whichever way the switch is set, to a
file of its own, carrying the stack trace plus the ring. A crash cannot be
reproduced on request, so a switch that has to be on beforehand would record
nothing the first time, which is what issue 2 arrived with.

The switch is off on a fresh install and does not travel in a backup: it is a
decision about a device, not about a fleet.

### What is in a line

Lines are for grepping, not for reading as prose:

```
18:36:25.896 I HTTP  http.request monitor=7f3a1c2e url=https://checkout.example.com/*2?*1 headers=1
18:36:25.902 W PAGE  page.expired stage=LOADING percent=43 ready=interactive load_event=false requests=87
```

Time is local. Level is at a fixed column, which is what the in-app viewer
colours by. The area names one of the surfaces the app has actually been
reported broken on: `SCHED`, `CHECK`, `HTTP`, `PAGE`, `ALERT`, `STORE`, `NET`,
`APP`, `WIDGET`, `UPDATE`. After the event code, everything is `key=value`.

An exported file opens with a block of facts about the device: version and
whether the build was minified, API level, model, **the WebView package and
version**, whether battery optimisation is on, which alert permissions are
granted, the network state, and the fleet as counts. Those are the fields issue
threads kept having to ask for one at a time.

### What is left out, and how that is enforced

The file is going to end up in a public issue thread, so the danger is not
somebody reading the device. It is the owner publishing their own credentials
because of a line they never read.

Censoring is therefore an allowlist rather than a filter. There is no logging
call that takes a string: `Diag.log` takes an event whose text is a constant and
a list of `LogField`s, and every factory on `LogField` states what class of
value it will accept. `Log.i(TAG, "checking $url")` is not a call this app can
make any more, because no overload accepts it.

- **Addresses** keep scheme, host and port. The path becomes a segment count and
  the query a parameter count, so a link with a key in it cannot reach the file.
- **Credentials** are never content. A token, a session cookie or a stored
  localStorage blob renders as `[length:hash6]`, which is enough to say "the same
  one as last time" and useless to replay.
- **Monitor names** have no factory at all, and are also fed through a second
  pass over every finished line, so a name that got into a line some other way
  is fingerprinted anyway. Monitors are identified by the first eight characters
  of their id.
- **Request headers, request bodies, page content, element selectors and
  response snippets** are not written. A count or a length is what a line may
  say about them.
- **Free text this app did not author**, which is exception messages and browser
  console output, goes through a pattern sweep for bearer tokens, basic auth,
  GitHub token prefixes, JWTs, named header values, named query parameters, URL
  userinfo, email addresses and anything else long enough to be an identifier.

There is no way to turn any of it off, in any build. A flag for "log the real
values" is a flag that reaches a release by accident.

`LogSentinelTest` is what keeps this true. It fills every string a monitor, the
settings and a verdict can hold with a unique sentinel, points every factory at
them, and fails if any survives. It also reflects over those models and fails
when one grows a string field that has not been classified, so deciding whether
a new field may be published happens when the field is added rather than the
first time somebody logs it.

### Reading it before sending it

**Read log** opens the file in a dialog over the page, and that is not a
nicety. Somebody about to paste this into a public thread should be looking at
the thing they are about to paste, so the viewer reads the file rather than an
approximation of it, and warnings and errors are coloured. It is a dialog rather
than an expanding panel in the card because a thousand monospace lines make the
About tab enormous, and because a panel inside the settings list scrolls with
the list, so there is no way to move through the log without also moving the
page. The dialog gets its own scroll and is capped at half the window height, so
the same screen works on a phone and on a 480 dp head unit.

Lines run oldest first, like the file, and it opens already scrolled to the
newest one. **Delete the log** removes both generations and the crash file, and
leaves one line saying so, because a file that silently begins in the middle
cannot be told from one that only just started.

With the switch off the viewer shows nothing, even though the in-memory ring is
still filling for the crash handler's benefit. Showing the ring would contradict
the switch two rows above it.

**Export is blocked while there is nothing to hand anybody**, and the switch's
own subtitle two rows above it says why, so the reason a blocked button is
blocked is on screen permanently rather than behind a tap. A blocked button still
announces as unavailable rather than reading as a caption; see `NightbellButton`.
Deleting is held rather than confirmed, like every other control in the app that
takes something away.

Export goes through the Storage Access Framework, like the backup export, so
there is no storage permission, no `FileProvider`, no exported component, and the
destination is the user's to pick.

## The element picker

1. Enter a URL and tap **Open live preview**.
2. The page loads in a real WebView. Browse and scroll normally.
3. With *Tap to select* off, the page is live: links work, and so does the
   button on a cookie banner or an age gate. Turn it back on when the view you
   want is on screen.
4. With *Tap to select* on, tap the node you care about.
5. Injected JS derives a durable signature and streams it back over a JS bridge:
   `id` → stable data-attribute (`data-testid`, `aria-label`, …) → shortest
   unique CSS path → absolute XPath → text fingerprint.
6. Every later check re-resolves that signature **in the same order**, so a
   cosmetic markup change degrades instead of false-alarming.

**The pick carries its page with it.** The toolbar shows the address the preview
is actually on, not the one that was typed, and confirming a pick made somewhere
else points the monitor at that page. The bottom bar says so before the button
is pressed, and the button reads *Watch this page* rather than *Use this
element*. A monitor still watches one page: every element it holds is resolved
against that single load.

**Pages behind a gate.** Some sites show nothing until you have pressed
something. When the pick is confirmed, the cookies and `localStorage` the
preview ended up holding are stored with the monitor and put back before each
check, so the check sees what the person who chose the element saw. The captured
session is treated as a credential: it is never logged, never shown, and never
written into an export unless secrets were asked for in the same breath. Setup
says the monitor is carrying one. When a check finds nothing and something
gate-shaped is standing over the page, the failure names the button it can see
rather than reporting a missing element.

## Architecture

```
domain/    Models, Assertions, AlertDecider, UrgentAlerts, Summary,
           Validation                                     ← pure Kotlin, no Android
data/      NightbellStore (DataStore+JSON, forward migration), HttpChecker (OkHttp),
           ElementChecker (offscreen WebView, N targets per load), CheckEngine,
           AlertCenter, WorkManager scheduling, NightbellMonitorService,
           Nightbell (service locator)
ui/        theme (colours, glass modifiers, motion, backdrop blur),
           icons (hand-authored), components, dashboard,
           setup (+ element picker), detail, settings
widget/    RemoteViews provider, per-instance config store, config activity
```

The whole decision surface, status matching, body assertions, element
comparisons, and the entire alert escalation matrix, lives in `domain/` as pure
functions, which is why it can be exhaustively unit-tested without a device.

**Design notes**

- `Modifier.glass()` composes the house style: translucent pane, light-catching
  top edge, diagonal specular sweep, and an optional accent rim.
- **Colour is reserved for health.** Chrome is one brand blue; red, amber and
  green only ever mean down, degraded and up. `healthRim()` tints a card's edge
  for the states worth interrupting someone for and returns transparent for the
  rest, if every card is outlined, the broken one stops standing out.
- `softShadow()` replaces `Modifier.shadow`. Platform elevation shadows are
  rasterised by the GPU driver and degenerate into a hard dark rectangle behind
  translucent surfaces on software renderers. The drawn version renders
  identically everywhere. It stays black: tinting a drop shadow with the card's
  accent is what turns a dashboard into a wall of neon.
- `rememberLoopingFloat()` drives every looping animation and genuinely *stops*
  at reduced motion instead of speeding up, better for battery, and it lets the
  Compose frame clock go idle.
- **Entrances play once.** `StaggeredEntrance` records itself in a screen-scoped
  `EntranceLog`, because a `LazyColumn` discards an item's composition when it
  scrolls out of view, state kept inside the item resets, and the animation
  fires again on every pass.
- Confirmations are a **capsule sized to its text**, parked below the wordmark
  and carrying a genuine drop shadow. A full-width banner at the top edge covers
  the app's name and its "N systems operational" verdict, which is the one line
  people open Nightbell to read.
- Icons are hand-authored `ImageVector`s on a 24-unit grid with 1.7px round
  strokes, so the whole app shares one optical weight and the APK carries only
  the glyphs it uses.
- **Muted ≠ broken.** A snoozed monitor's rim goes amber and it gains a "Muted"
  pill; red stays reserved for "this needs you now". A wall of red cards that
  you have already triaged teaches you to ignore red.
- **Pull-to-refresh is a two-stage gesture.** Re-checking every monitor fires
  real requests at every endpoint at once, so it should not be reachable by an
  accidental over-scroll. The pull is rubber-banded through
  `maxPull · (1 − e^(−raw/maxPull))` and every visual, puck scale, ring sweep,
  glyph rotation, label, is a pure function of that one distance, so the
  indicator is welded to the finger. Past the threshold you must *hold* for two
  seconds while a ring closes; releasing early springs back and cancels.
- **Real backdrop blur on API 31+** (`ui/theme/Backdrop.kt`). The scrolling
  subtree records itself into a `GraphicsLayer`; a floating sheet draws that
  layer, translated and clipped to its own bounds, so it shows a genuinely
  blurred copy of the pixels underneath. Two layers, not one, a layer's
  `renderEffect` applies every time it is drawn, so a single blurred layer would
  put the *screen* out of focus too. Sinks are invalidated by the source via
  `DrawModifierNode.invalidateDraw()`, because a node that draws a layer
  somebody else records reads no state and would otherwise freeze mid-scroll.
  Below API 31, or with the setting off, it degrades to the opaque pane the app
  shipped with. Toasts stay fully opaque either way.

## Build

```bash
./gradlew :app:assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
./gradlew :app:assembleRelease      # minified + resource-shrunk, signed
./gradlew :app:assembleReleaseTest  # minified but debug-signed, for smoke-testing R8
./gradlew :app:testDebugUnitTest    # 118 JVM tests
./gradlew :app:connectedDebugAndroidTest   # 57 on-device tests
```

**Release is minified.** R8 plus resource shrinking takes the APK from 9.55 MB
to **1.96 MB** (−79%). `proguard-rules.pro` documents every keep and why R8
cannot see the reference itself: the WebView JS bridge (called from JavaScript
by method name), kotlinx.serialization's generated serializers, WorkManager
workers (instantiated by class name from a database that survives app updates),
and the widget provider (referenced by an `AppWidgetProviderInfo` the *launcher*
persists outside our APK).

The `releaseTest` variant exists so the R8 configuration can be exercised on a
device without replacing the installed release build. Everything reflective was
verified against it: monitors round-tripped through a process kill, WorkManager
jobs scheduled, the JS bridge returned a picked selector, the foreground service
entered `specialUse`, and the notification actions resolved.

**Baseline profile.** `app/src/main/baselineProfiles/baseline-prof.txt` is
hand-authored and covers the cold-launch path plus the four flows in the brief.
AGP merges it into `assets/dexopt/baseline.prof` and rewrites it through the R8
mapping, so the source names in the file are correct even though the shipped
classes are obfuscated. See HANDOFF for why it is not macrobenchmark-generated.

Release signing reads `keystore/keystore.properties`; when it is absent the
release build is simply unsigned. Regenerate with:

```bash
keytool -genkeypair -v -keystore keystore/nightbell-release.jks -alias nightbell \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass <pw> -keypass <pw> -dname "CN=Nightbell, OU=river, O=river, L=Prague, C=CZ"
```

## Testing

**1323 JVM + 586 on-device = 1909 automated tests.** Counted from the source;
the table below has not been recounted row by row since it was first written.

| Suite | Count | Covers |
| --- | ---: | --- |
| `AssertionsTest` | 20 | status modes, all six body assertions, JSON paths, element modes |
| `AlertDeciderTest` | 14 | thresholds, cooldown, repeat, recovery, quiet-hour wrap, runtime folding |
| `HttpCheckerTest` | 14 | real sockets: 200/503/418, body + JSON assertions, POST echo, timeout, DNS, refused, redirects |
| `ValidationTest` | 16 | URL/header/assertion/cadence/element validation |
| `PersistenceTest` | 4 | snapshot round-trip, forward compatibility, vibration table integrity |
| `UrgentAlertsTest` | 13 | the urgent state machine: start, repeat gap, acknowledge, recovery re-arm, suppression |
| `DegradedAlertTest` | 12 | latency threshold, independent cooldown/repeat/recovery, quiet hours, down-track regression guard |
| `CheckerHealthTest` | 25 | the checker-health machine: cancellation raises nothing, the three-error bar, streak windows, clearing, expiry |
| `CancellationIsNotAFailureTest` | 8 | real sockets: a cancelled check throws instead of returning a verdict, and real IO failures are still classified |
| `CheckerLimitsTest` | 12 | why checks are late, and the precedence between offline / metered / restricted / saver / Doze |
| `LegacyCrashRepairTest` | 10 | scrubbing 1.5.0's fabricated crash state without touching a genuine outage |
| `DueCheckTest` | 7 | the due-ness rule, including a wall clock that jumps backwards |
| `WidgetPaletteTest` | 12 | preset and custom widget colours, opacity clamping, fully-transparent surfaces |
| `BackupTest` | 15 | the transfer format, its refusals, and what an import must not carry over |
| `NetworkBaselineTest` | 19 | the latency-reference maths and its four trust states |
| `MultiElementTest` | 13 | target list, 1.0.0 migration, per-element validation, SLO/urgent validation |
| `SummaryTest` | 10 | worst-first ranking shared by dashboard, widget and service |
| `NightbellE2ETest` | 8 | full UI journeys on-device |
| `ElementMonitorTest` | 10 | real WebView DOM: locate, fallbacks, picker capture |
| `GatedElementInstrumentedTest` | 5 | issue #8 driven through the real UI: press through a gate, follow a link, pick, and have the check agree; plus the same check from a wiped browser store, a `localStorage`-only wall, the gate-shaped failure message, and a session refusing another origin |
| `GatedPageTest` | 14 | which page a pick belongs to, which origin a captured session may be replayed at, and what an export leaves behind |
| `AlertsInstrumentedTest` | 11 | real notifications, channels, escalation, mute, actions |
| `UrgentModeInstrumentedTest` | 8 | urgent end-to-end through the real engine + notification action |
| `CheckerCancellationInstrumentedTest` | 5 | the reported bug through the real graph: a cancelled check, and a cancelled six-monitor pass, must announce nothing |
| `WidgetInstrumentedTest` | 34 | RemoteViews **inflation**, ordering, every theme/density, custom colours at three opacities, the settings cog, config persistence and id remapping, the planner's heights against the views that get drawn |
| `WidgetConfigUiTest` | 2 | the widget's own settings screen, driven: the monitor count on Auto, pinned to a number, and back |
| `ScreenshotTest` | 3 | drives every screen and writes PNGs |
| `HealthTriageTest` | 5 | the detail screen's three groups, their order, the tally, the line under a green verdict |
| `HealthExpectationTest` | 15 | expected parts: lifted, kept across a new message, dropped on any status change, the part still down beside it named, staleness and unknown words not lifted, the card line |
| `HealthFormatTest` | 41 | the health report format: the ASP.NET outputs, aliases, unknown words, the marker, size, timestamps, staleness, caps, conditions and the log |
| `HealthEndpointCheckTest` | 9 | real sockets: headers sent, 503 with a report, the size limit, staleness by the server's clock, a vault sign-in replacing a typed header |
| `HealthEndToEndTest` | 6 | broker, checker and a fake provider together: one refresh on a 401, token refused, 403, signed out sends nothing, provider down, basic |
| `TokenBrokerTest` | 16 | cached tokens, the 30 s margin, rotation, `invalid_grant` per grant, one password try, `invalid_scope`, provider down, one refresh for two callers, cancellation after the answer, an unreadable vault, rediscovery |
| `OidcRequestsTest` | 12 | PKCE (the RFC 7636 vector), the authorization URL, recognising the web app's request, issuer discovery, the callback, token answers |
| `JwtPeekTest`, `SignInReminderTest`, `HealthValidationTest` | 12 | pasted tokens, the once-a-day notice, what setup refuses |
| `MonitorKindDecodingTest`, `StoreCorruptionTest` | 9 | a kind from a newer build and an unreadable store, neither costing every monitor |
| `HealthEndpointSetupInstrumentedTest` | 6 | setup driven against a local server: no sign-in needed, needs a sign-in, a fixed key, typing alone is enough, a login page instead of a report, a changed address |
| `HealthExpectationInstrumentedTest` | 4 | marking a part as expected through the detail screen against a local server: the page goes, a still-down check stays quiet, another part and the next outage page, Page me again, from the sheet and undone from the toast, rotation |
| `HealthComponentsInstrumentedTest` | 8 | the detail screen with none, one, three, 64 parts, a part's sheet and a healthy one's, a disagreement, not checking, rotation |
| `CredentialVaultInstrumentedTest` | 3 | AndroidKeyStore round trip, a lost key reading as signed out, pruning |
| `SsoSignInInstrumentedTest` | 4 | browser sign-in through a fake web app and provider: code caught and exchanged once, refusal, offline access refused, a moved address signing in through the new web app |

`WidgetInstrumentedTest` calls `RemoteViews.apply()` rather than asserting on
the builder, because that runs the same inflation the launcher's process runs, an unsupported view, a method that isn't `@RemotableViewMethod`, or a missing
resource fails there instead of showing "Problem loading widget" on a home
screen.

`TinyHttpServer` (in `src/testShared`) is a ~100-line dependency-free HTTP
server shared by both suites, so the checker is always tested against real
sockets rather than a mock.

## Updating from 1.0.0

`applicationId`, the signing key and the DataStore key (`snapshot_v1`) are
unchanged, so 1.1.0 installs over 1.0.0 and keeps every monitor, its history and
its settings. Every new field has a default and unknown keys are ignored, so the
only real migration is multi-element monitors: `NightbellStore.migrate` lifts 1.0.0's
single `element` into the new `elements` list, and keeps `element` pointing at
the head of that list so a downgrade still finds a target.

Verified on a device, not just asserted: two monitors (one of them a
single-element page monitor) were created in a real 1.0.0 build, 1.1.0 was
installed over it without uninstalling, and both came back with their history
intact and the element monitor re-resolving through the new code path.

## Known limitations

- **Sub-15-minute background intervals are impossible, not merely unreliable.**
  `PeriodicWorkRequest`'s minimum period is 15 minutes and there is no supported
  way around it. Nightbell clamps to the floor, lets the 15-minute repair sweep pick
  up anything overdue, and says so in Settings → Checker health. Manual and
  foreground-service checks are exact; strict mode makes the background ones exact
  too, at the cost of a permanent notification and real battery.
- **Doze and App Standby can delay even a 15-minute interval.** Exempting Nightbell
  from battery optimisation (offered in Settings → Checker health) helps and is
  not a guarantee. Only the foreground service is. Delay is reported in the UI and
  is never notified about, it is not an outage.
- **No Wear OS tile yet.** The shared roll-up it needs (`domain/Summary.kt`)
  exists and is tested; the module itself is blocked on tooling, see HANDOFF.
- **Widget rows are capped, not scrollable.** RemoteViews collections would buy
  scrolling at the cost of a second process hop and a class of stale-data bugs;
  a short worst-first list is what is actually glanceable. Overflow is disclosed.
- **Real blur is API 31+.** Below that, and when the setting is off, floating
  sheets are opaque. Nothing becomes see-through in either mode.
- **Element checks need a renderable page.** Heavy SPAs are polled for up to
  ~5 s after `onPageFinished`; pages that hydrate slower than that, or that hard-
  block headless/offscreen WebViews, may report "element not found".
- **A captured browser session expires when the site says it does.** Nightbell
  replays what the preview was holding, it does not renew it. The age gate on
  the site in issue #8 lasts fourteen days, after which the check reports the
  gate and the fix is to open the preview and press through it again. Nothing
  is replayed on the user's behalf: a recorded click that re-answered a consent
  dialog every interval was considered and refused.
- **No custom sound-file picker.** Sound choice is silent / notification /
  alarm / ringtone; per-channel fine-tuning is handed off to system settings.
- Local storage only, and the only things that leave the device are the checks
  themselves, the connectivity probe and the six-hourly version check described
  under "Being told about a new Nightbell". There is no sync UI yet (the store is
  a single JSON document, so it is easy to add).
