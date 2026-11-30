"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { CLUSTERS, GUIDES, type GuideCluster } from "@/lib/guides"
import { useStill } from "@/lib/use-still"
import { cn } from "@/lib/utils"

type Filter = "all" | GuideCluster

/*
  Editorial index rather than a card grid: hairline rules, a mono tag for the
  monitor kind, and a cluster filter that keeps every item reachable by keyboard
  and touch. Counts use tabular numerals so switching filters never jitters the
  chip width, and transitions stay inside 220 ms.
*/
export function GuideCatalog() {
  const [active, setActive] = useState<Filter>("all")
  const still = useStill()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const visible = active === "all" ? GUIDES : GUIDES.filter((g) => g.cluster === active)
  const note = CLUSTERS.find((c) => c.id === active)?.note ?? ""

  const countFor = (id: Filter) => (id === "all" ? GUIDES.length : GUIDES.filter((g) => g.cluster === id).length)

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const idx = CLUSTERS.findIndex((c) => c.id === active)
    const next = (idx + step + CLUSTERS.length) % CLUSTERS.length
    setActive(CLUSTERS[next].id)
    buttons.current[next]?.focus()
  }

  return (
    <div className="mt-12">
      <div
        data-md="skip"
        role="tablist"
        aria-label="Guide topics"
        onKeyDown={onKey}
        className="flex flex-wrap gap-2"
      >
        {CLUSTERS.map((c, i) => {
          const on = c.id === active
          return (
            <button
              key={c.id}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              role="tab"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(c.id)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]",
                on
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              )}
            >
              <span>{c.label}</span>
              <span
                className={cn(
                  "font-mono text-xs tabular-nums",
                  on ? "opacity-75" : "text-muted-foreground"
                )}
              >
                {countFor(c.id)}
              </span>
            </button>
          )
        })}
      </div>

      <p data-md="skip" className="text-muted-foreground mt-5 text-sm">
        {note}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ol
          key={active}
          initial={still ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={still ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="border-border mt-8 border-t"
        >
          {visible.map((g, i) => (
            <li key={g.path} className="border-border border-b">
              <Link
                href={g.path}
                className="group grid min-h-11 items-baseline gap-x-6 gap-y-2 py-6 transition-colors duration-200 hover:bg-surface/60 sm:grid-cols-[2.75rem_9.5rem_minmax(0,1fr)_auto] sm:px-3"
              >
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] uppercase">
                  <span className="text-brand">{g.kind}</span>
                  <span className="text-muted-foreground">{g.monitorKind}</span>
                </span>
                <span className="min-w-0">
                  <span className="text-foreground group-hover:text-brand block text-lg font-semibold leading-snug transition-colors duration-200">
                    {g.title}
                  </span>
                  <span className="text-muted-foreground mt-1.5 block text-[15px] leading-relaxed">
                    {g.summary}
                  </span>
                </span>
                <span className="text-brand inline-flex items-center gap-1.5 text-sm font-semibold sm:justify-self-end">
                  Read
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden
                  />
                </span>
              </Link>
            </li>
          ))}
        </motion.ol>
      </AnimatePresence>
    </div>
  )
}
