import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@workspace/ui/components/coss-button"

import { components, type ComponentMetadata } from "@/registry"
import { getGithubStars } from "@/lib/github-stars"
import { siteConfig } from "@/lib/site"
import { previewMedia, type PreviewMedia } from "@/components/landing/preview-media"
import { Preview } from "@/components/landing/preview-video"
import { cn } from "@/lib/utils"

/*
 * Closing call to action: a wash panel with the pitch on top and a hand of
 * live component previews fanned up from its bottom edge. Every card shares
 * one pivot far below the panel, so a single rotate per card draws the arc.
 * Hover lifts a card along its own axis and brings it forward.
 */

const SLUGS = ["lens-clock", "music-player", "magnetic-dock", "flight-status-card", "mac-keyboard"]

const FAN = [
  { rotate: -26, z: 1, wide: true },
  { rotate: -13, z: 2, wide: false },
  { rotate: 0, z: 3, wide: false },
  { rotate: 13, z: 2, wide: false },
  { rotate: 26, z: 1, wide: true },
]

type Item = { component: ComponentMetadata; media: PreviewMedia }

const cards: Item[] = SLUGS.flatMap((slug) => {
  const component = components[slug]
  const media = component && previewMedia(component)
  return component && media ? [{ component, media }] : []
})

const round = "rounded-[10px] before:rounded-[9px]"
const compact = new Intl.NumberFormat("en-US", { notation: "compact" })

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 0C5.373 0 0 5.372 0 12c0 5.303 3.438 9.8 8.207 11.387.6.11.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.388-1.333-1.757-1.333-1.757-1.089-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.834 2.807 1.305 3.493.998.108-.776.418-1.305.762-1.605-2.666-.304-5.467-1.333-5.467-5.93 0-1.312.469-2.382 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.009-.323 3.301 1.23A11.52 11.52 0 0 1 12 5.8c1.02.005 2.047.139 3.006.404 2.291-1.553 3.298-1.23 3.298-1.23.652 1.653.241 2.874.117 3.176.769.839 1.235 1.91 1.235 3.221 0 4.609-2.807 5.624-5.48 5.921.431.371.824 1.103.824 2.222v3.293c0 .319.192.688.802.576C20.566 21.795 24 17.298 24 12 24 5.372 18.627 0 12 0Z" />
    </svg>
  )
}

function Card({ item, rotate, z, wide }: { item: Item } & (typeof FAN)[number]) {
  return (
    <Link
      href={`/docs/components/${item.component.slug}`}
      style={{ rotate: `${rotate}deg`, zIndex: z }}
      className={cn(
        "group/card absolute bottom-[-40px] left-1/2 -ml-[140px] block w-[280px] origin-[50%_300%] rounded-[20px] bg-white p-2 outline-none sm:-ml-[160px] sm:w-[320px]",
        "shadow-[0_1px_2px_rgb(19_19_22/0.04),0_24px_48px_-24px_rgb(19_19_22/0.22)] dark:bg-[#171717] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_24px_48px_-24px_rgb(0_0_0/0.7)]",
        "transition-[translate] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:!z-10 hover:-translate-y-5 focus-visible:!z-10 focus-visible:-translate-y-5 focus-visible:ring-2 focus-visible:ring-neutral-950/20 dark:focus-visible:ring-white/30 motion-reduce:transition-none",
        wide && "hidden md:block"
      )}
    >
      {/* Left-side cards are overlapped on their right edge, so their title moves left. */}
      <span
        className={cn(
          "flex items-center justify-between gap-2 px-1.5 pt-1 pb-2.5 text-[13px] font-medium",
          rotate < 0 && "flex-row-reverse"
        )}
      >
        <span className="flex gap-[5px]" aria-hidden>
          <i className="size-[9px] rounded-full bg-[#e4e4e1] dark:bg-white/10" />
          <i className="size-[9px] rounded-full bg-[#e4e4e1] dark:bg-white/10" />
          <i className="size-[9px] rounded-full bg-[#e4e4e1] dark:bg-white/10" />
        </span>
        <span className="truncate text-neutral-500 transition-colors group-hover/card:text-neutral-950 dark:text-neutral-400 dark:group-hover/card:text-neutral-50">
          {item.component.title}
        </span>
      </span>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-[#f5f5f3] dark:bg-[#0f0f0f] [&_img]:absolute [&_img]:inset-0 [&_img]:size-full [&_img]:object-cover [&_video]:absolute [&_video]:inset-0 [&_video]:size-full [&_video]:object-cover">
        <Preview media={item.media} label={`${item.component.title} preview`} />
      </span>
    </Link>
  )
}

export async function Cta() {
  const stars = await getGithubStars()
  const count = Object.keys(components).length

  return (
    <section aria-labelledby="cta-heading" className="pb-24">
      <div className="relative isolate h-[560px] overflow-clip rounded-[28px] bg-[#f5f5f3] px-6 pt-16 text-center sm:h-[600px] sm:pt-20 dark:bg-card">
        {/* Faint dot grid that fades toward the cards, so the panel has texture without noise. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgb(19_19_22/0.08)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)] dark:bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)]"
        />

        <p className="text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
          {count} components · MIT · free
        </p>
        <h2
          id="cta-heading"
          className="mx-auto mt-4 max-w-[13em] text-balance text-[34px] font-medium leading-[1.02] tracking-[-0.05em] text-neutral-950 sm:text-[54px] dark:text-neutral-50"
        >
          Your next interface is already in the deck.
        </h2>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            render={<Link href="/docs/components" />}
            className={cn("group h-10 gap-1.5 px-[18px] text-sm sm:h-10", round)}
          >
            Browse components
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
            />
          </Button>
          <Button
            variant="ghost"
            render={<a href={siteConfig.repository} target="_blank" rel="noreferrer" />}
            className={cn(
              "h-10 gap-2 border-0 bg-white px-[18px] text-sm text-zinc-900 shadow-[0_0_0_1px_rgb(19_19_22/0.06)] before:hidden hover:bg-white/70 sm:h-10 dark:bg-white/[0.06] dark:text-zinc-200 dark:shadow-none dark:hover:bg-white/10",
              round
            )}
          >
            <GitHubIcon className="size-4" />
            Star on GitHub
            <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
              {compact.format(stars).toLowerCase()}
            </span>
          </Button>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[260px]">
          {cards.map((item, i) => (
            <Card key={item.component.slug} item={item} {...FAN[i]!} />
          ))}
        </div>
      </div>
    </section>
  )
}
