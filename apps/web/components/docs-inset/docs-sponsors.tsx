"use client"

import Link from "next/link"
import { ArrowUpRight, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import { ComponentryLogomark } from "@/components/logos/componentry-logomark"
import { docsSponsors, docsSponsorSlots, sponsorStats, type Sponsor } from "@/lib/sponsors"
import { BannerFx } from "./banner-fx"

// Flat on the page: hairline border and a faint fill, no shadow.
const card =
  "rounded-2xl border border-black/[0.07] bg-white p-1.5 dark:border-white/[0.09] dark:bg-white/[0.035]"

// Proportions: the card's 6px padding is also the gap between its blocks, and every
// inner block (banner, slots) uses a 10px radius so corners stay concentric with the
// card's 16px. Blocks run edge to edge inside the padding; text sits 8px further in.
const slot =
  "group flex items-center justify-center rounded-[10px] outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400"
// Filled sponsors carry weight; open slots are dashed outlines so they read as "your logo goes here".
const filledSlot = "bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]"
const openSlot =
  "gap-1.5 border border-dashed border-black/[0.12] text-[12.5px] text-zinc-400 hover:border-black/[0.25] hover:text-zinc-700 dark:border-white/[0.1] dark:text-docs-text-muted dark:hover:border-white/[0.22] dark:hover:text-docs-text"

/** A tier's slots: real sponsors first, then open ones linking to /sponsors. Size alone marks the tier. */
function SponsorTier({ sponsors, count, size }: { sponsors: Sponsor[]; count: number; size: "lg" | "sm" }) {
  const open = Math.max(count - sponsors.length, 0)
  const height = size === "lg" ? "h-12" : "h-10"

  return (
    <div className={cn("grid gap-1.5", size === "sm" && "grid-cols-2")}>
      {sponsors.map((sponsor) => (
        <a
          key={sponsor.name}
          href={sponsor.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          aria-label={sponsor.name}
          className={cn(slot, filledSlot, height, "px-4")}
        >
          <span
            aria-hidden
            className={cn(
              "w-full bg-zinc-800 transition-colors group-hover:bg-zinc-950 dark:bg-zinc-200 dark:group-hover:bg-white",
              size === "lg" ? "h-6" : "h-5"
            )}
            style={{
              maskImage: `url(${sponsor.logo})`,
              WebkitMaskImage: `url(${sponsor.logo})`,
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              maskSize: "contain",
              WebkitMaskSize: "contain",
            }}
          />
        </a>
      ))}
      {Array.from({ length: open }, (_, i) => (
        <Link key={`open-${i}`} href="/sponsors" className={cn(slot, openSlot, height)}>
          <Plus className="size-3.5" />
          {size === "lg" ? "Your logo here" : "Your logo"}
        </Link>
      ))}
    </div>
  )
}

/**
 * Sponsor spot at the bottom of the docs rail, so it is on every docs page. The
 * slots are the point: an empty one shows a would-be sponsor exactly where their
 * logo goes, and a sponsor fills it in place (lib/sponsors.ts). While any slot is
 * open, an ASCII-drift banner draws the eye and the footer says where the logo shows.
 */
export function DocsSponsors({ className }: { className?: string }) {
  const hasOpenSlots =
    docsSponsors.main.length < docsSponsorSlots.main ||
    docsSponsors.supporter.length < docsSponsorSlots.supporter
  const reach = sponsorStats[0]

  return (
    <section aria-labelledby="docs-sponsors-heading" className={cn(card, "flex flex-col gap-1.5", className)}>
      {hasOpenSlots && (
        // Decorative: the slots and the Tiers link are the way in.
        <div className="relative flex h-14 items-center justify-center overflow-hidden rounded-[10px] bg-zinc-50 dark:bg-black/40">
          {/* Glyphs in muted versions of the link banner's blues (opengraph-image: #061942 →
              #0870e8 → #8bc0fc), kept low so the effect stays background; the ground stays neutral. */}
          <BannerFx
            className="absolute inset-0 [--fx-1:#e3ecf8] [--fx-2:#c3d8f3] [--fx-3:#94b9ec] dark:[--fx-1:#0f1f3d] dark:[--fx-2:#183a73] dark:[--fx-3:#3a6db8]"
          />
          <span className="relative flex items-center gap-1.5">
            <ComponentryLogomark className="size-4 text-zinc-900 dark:text-white" />
            <span className="font-display text-[14px] font-semibold tracking-tight text-zinc-900 dark:text-white">
              COMPONENTRY
            </span>
          </span>
        </div>
      )}

      <div className="flex h-7 items-center justify-between px-2">
        <h2 id="docs-sponsors-heading" className="text-[13px] font-medium tracking-[-0.01em] text-foreground">
          Sponsors
        </h2>
        <Link
          href="/sponsors"
          className="group -mr-1 inline-flex items-center gap-0.5 rounded px-1 text-[12.5px] text-zinc-500 transition-colors hover:text-foreground dark:text-docs-text-muted dark:hover:text-docs-text"
        >
          {hasOpenSlots ? "Tiers" : "Become one"}
          <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
        </Link>
      </div>

      <SponsorTier sponsors={docsSponsors.main} count={docsSponsorSlots.main} size="lg" />
      <SponsorTier sponsors={docsSponsors.supporter} count={docsSponsorSlots.supporter} size="sm" />

      {hasOpenSlots && reach && (
        <p className="flex h-7 items-center px-2 text-[11.5px] text-zinc-500 dark:text-docs-text-muted">
          On every docs page ·&nbsp;
          <span className="font-medium text-zinc-900 tabular-nums dark:text-docs-text">{reach.value}</span>&nbsp;devs a
          month
        </p>
      )}
    </section>
  )
}
