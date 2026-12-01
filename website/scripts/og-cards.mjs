#!/usr/bin/env node
// Renders 1200x630 Open Graph cards matching public/media/nightbell-share.jpg.
// Uses Playwright Chromium and the self-hosted Archivo variable font so the
// output is deterministic and needs no external network fetches.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const fontB64 = fs.readFileSync(path.join(root, "src/fonts/archivo.woff2")).toString("base64")

const CARDS = [
  {
    file: "og-uptime-kuma.jpg",
    lines: ["UPTIME KUMA", "ON ANDROID,", "WITH A REAL"],
    accent: "3AM ALARM.",
    sub: "Reads /metrics straight off your phone. No push server.",
    screen: "public/screens/kuma-alarm.webp",
  },
  {
    file: "og-alertmanager.jpg",
    lines: ["PROMETHEUS", "ALERTMANAGER", "THAT ACTUALLY"],
    accent: "WAKES YOU UP.",
    sub: "Polls /api/v2/alerts from your phone. No PagerDuty seat.",
    screen: "public/screens/detail-prometheus.webp",
  },
  {
    file: "og-wireguard.jpg",
    lines: ["WIREGUARD", "SERVER CHECKS", "FROM YOUR"],
    accent: "OWN PHONE.",
    sub: "Silent UDP probing plus ICMP reachability. No root.",
    screen: "public/screens/homelab-hosts.webp",
  },
  {
    file: "og-homelab.jpg",
    lines: ["HOMELAB", "MONITORING", "WITHOUT A"],
    accent: "SECOND SERVER.",
    sub: "Checks HTTP, ping, TCP, UDP and self-signed TLS locally.",
    screen: "public/screens/homelab-dashboard.webp",
  },
  {
    file: "og-website-changes.jpg",
    lines: ["WATCH ONE", "ELEMENT ON", "ANY REAL"],
    accent: "WEB PAGE.",
    sub: "Tap the node in a live preview. Alerts when it changes.",
    screen: "public/screens/monitors.webp",
  },
  {
    file: "og-vs-pagerduty.jpg",
    lines: ["AN ON-CALL", "PAGER WITH", "NO SEAT"],
    accent: "OR BILL.",
    sub: "Nightbell vs PagerDuty for solo engineers and small labs.",
    screen: "public/screens/urgent-alarm.webp",
  },
]

const BELL_SVG = `<svg width="42" height="42" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <mask id="nb-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
      <path d="M256 146C198 146 162 208 158 296L134 324V344H378V324L354 296C350 208 314 146 256 146Z" fill="#fff"/>
      <circle cx="256" cy="124" r="19" fill="#fff"/>
      <circle cx="256" cy="384" r="24" fill="#fff"/>
      <g transform="translate(148.48 149.64) scale(0.42)">
        <path d="M76 256H168L200 172L252 344L284 256H436" fill="none" stroke="#000" stroke-width="45" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </mask>
  </defs>
  <rect width="512" height="512" fill="#2F6BFF" mask="url(#nb-cut)"/>
</svg>`

function renderHtml(card) {
  const shotB64 = fs.readFileSync(path.join(root, card.screen)).toString("base64")
  const mime = card.screen.endsWith(".png") ? "image/png" : "image/webp"
  const headline = card.lines.map((l) => `<div>${l}</div>`).join("")
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: "Archivo";
    src: url("data:font/woff2;base64,${fontB64}") format("woff2");
    font-weight: 400 800;
    font-stretch: 62% 100%;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #0c0e12;
    color: #f4f5f7;
    font-family: "Archivo", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    position: relative;
    width: 1200px;
    height: 630px;
    display: flex;
    padding: 58px 66px 52px 72px;
  }
  .copy {
    width: 680px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    z-index: 2;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .wordmark {
    font-size: 21px;
    font-weight: 700;
    letter-spacing: 0.36em;
    color: #f4f5f7;
  }
  .headline {
    font-size: 82px;
    line-height: 0.94;
    font-weight: 800;
    font-stretch: 72%;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    margin-top: 8px;
  }
  .accent {
    color: #ff4d57;
  }
  .sub {
    font-size: 24px;
    line-height: 1.35;
    font-weight: 400;
    color: #9ba3b4;
    max-width: 640px;
  }
  .phone-wrap {
    position: absolute;
    right: 92px;
    top: 46px;
    width: 312px;
    height: 640px;
    border-radius: 40px;
    padding: 11px;
    background: #171a21;
    border: 1.5px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 28px 64px rgba(0, 0, 0, 0.72);
  }
  .phone-screen {
    width: 100%;
    height: 100%;
    border-radius: 30px;
    overflow: hidden;
    background: #07080b;
  }
  .phone-screen img {
    width: 100%;
    height: auto;
    display: block;
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="copy">
      <div class="brand">
        ${BELL_SVG}
        <span class="wordmark">NIGHTBELL</span>
      </div>
      <div class="headline">
        ${headline}
        <div class="accent">${card.accent}</div>
      </div>
      <div class="sub">${card.sub}</div>
    </div>
    <div class="phone-wrap">
      <div class="phone-screen">
        <img src="data:${mime};base64,${shotB64}" alt="" />
      </div>
    </div>
  </div>
</body>
</html>`
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
for (const card of CARDS) {
  await page.setContent(renderHtml(card), { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  const out = path.join(root, "public/media", card.file)
  await page.screenshot({ path: out, type: "jpeg", quality: 90 })
  const kb = Math.round(fs.statSync(out).size / 1024)
  console.log(`wrote ${card.file} (${kb} KB)`)
}
await browser.close()
