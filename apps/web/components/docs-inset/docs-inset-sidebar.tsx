"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion"

import { cn } from "@/lib/utils"
import { docsConfig } from "@/config/docs"
import { components, isNewComponent } from "@/registry"
import { previewMedia, type PreviewMedia } from "@/components/landing/preview-media"

const CARD_WIDTH = 224
const CARD_HEIGHT = 128
const CURSOR_OFFSET = 14
const EDGE = 16

/** Card position near the pointer, kept inside the viewport. */
function cardPosition(clientX: number, clientY: number) {
  const maxX = Math.max(EDGE, window.innerWidth - CARD_WIDTH - EDGE)
  const maxY = Math.max(EDGE, window.innerHeight - CARD_HEIGHT - EDGE)
  return {
    x: Math.max(EDGE, Math.min(clientX + CURSOR_OFFSET, maxX)),
    y: Math.max(EDGE, Math.min(clientY + CURSOR_OFFSET, maxY)),
  }
}

/**
 * One card, mounted once and reused for every row: switching rows swaps the
 * media inside it rather than rebuilding it, so it never pops or replays its
 * entrance. Position follows the pointer 1:1; only opacity (and a hint of
 * scale) springs. Portaled to <body> so the nav's mask-image and the aside's
 * z-index can't clip it or tuck it under the page.
 */
function HoverPreviewCard({
  media,
  x,
  y,
  opacity,
  reduceMotion,
}: {
  media: PreviewMedia
  x: MotionValue<number>
  y: MotionValue<number>
  opacity: MotionValue<number>
  reduceMotion: boolean
}) {
  const scale = useTransform(opacity, [0, 1], [0.97, 1])
  const videoRef = React.useRef<HTMLVideoElement | null>(null)
  const videoSrc = reduceMotion ? null : (media.webm ?? media.mp4)
  // The poster underneath covers the swap; the video fades in once it plays,
  // so changing rows never shows an empty or black frame.
  const [playingSrc, setPlayingSrc] = React.useState<string | null>(null)

  // Don't keep looping a clip nobody can see.
  useMotionValueEvent(opacity, "change", (value) => {
    const video = videoRef.current
    if (!video) return
    if (value < 0.02) video.pause()
    else if (video.paused) video.play().catch(() => {})
  })

  return createPortal(
    <motion.div
      aria-hidden
      style={{ x, y, opacity, scale, width: CARD_WIDTH, height: CARD_HEIGHT }}
      className="pointer-events-none fixed top-0 left-0 z-[70] origin-top-left overflow-hidden rounded-xl border border-zinc-200/70 bg-zinc-100 shadow-2xl dark:border-zinc-800/70 dark:bg-zinc-800"
    >
      <img src={media.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {videoSrc && (
        <video
          key={videoSrc}
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onPlaying={() => setPlayingSrc(videoSrc)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-150",
            playingSrc === videoSrc ? "opacity-100" : "opacity-0"
          )}
        >
          {media.webm && <source src={media.webm} type="video/webm" />}
          {media.mp4 && <source src={media.mp4} type="video/mp4" />}
        </video>
      )}
    </motion.div>,
    document.body
  )
}

/** Posters for every row, fetched once the pointer first enters the list. */
let postersWarmed = false
function warmPosters() {
  if (postersWarmed) return
  postersWarmed = true
  for (const group of docsConfig.nav) {
    for (const item of group.items) {
      const comp = components[item.href.split("/").pop() ?? ""]
      const media = comp ? previewMedia(comp) : null
      if (media) new Image().src = media.poster
    }
  }
}

/** Persistent component list for the inset docs shell. */
export function DocsInsetSidebar({ className }: { className?: string }) {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const navRef = React.useRef<HTMLElement | null>(null)
  const activeRef = React.useRef<HTMLAnchorElement | null>(null)
  const hasMounted = React.useRef(false)
  const [pill, setPill] = React.useState<{ y: number; animate: boolean } | null>(null)
  // Hover pill: one highlight that glides to the row under the pointer. It
  // appears in place when the pointer enters the list (no slide from the last
  // spot), slides while moving row to row, and fades out on leave. The slide is
  // short and front-loaded (110ms) so it snaps to the row instead of floating.
  const [hover, setHover] = React.useState<{ y: number; visible: boolean; slide: boolean } | null>(null)
  const onRowEnter = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse") return // touch would leave it stuck on the tapped row
    const y = event.currentTarget.offsetTop
    setHover((prev) => ({ y, visible: true, slide: Boolean(prev?.visible) }))
  }
  const onListLeave = () => {
    setHover((prev) => (prev ? { ...prev, visible: false } : prev))
    hidePreview()
  }

  // Hover video preview, modelled on reverseui.com's sidebar: the card tracks
  // the pointer across the whole list (not per row), and only its opacity
  // springs, so moving row to row is one continuous motion.
  const previewX = useMotionValue(0)
  const previewY = useMotionValue(0)
  const previewOpacity = useSpring(0, { stiffness: 250, damping: 30 })
  // Last media shown. Kept after leaving so the card can fade out with it.
  const [preview, setPreview] = React.useState<PreviewMedia | null>(null)
  const setPreviewVisible = (visible: boolean) => {
    if (reduceMotion) previewOpacity.jump(visible ? 1 : 0)
    else previewOpacity.set(visible ? 1 : 0)
  }
  const trackPreview = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return
    const pos = cardPosition(event.clientX, event.clientY)
    previewX.set(pos.x)
    previewY.set(pos.y)
  }
  const showPreview = (href: string, event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse") return
    const comp = components[href.split("/").pop() ?? ""]
    const media = comp ? previewMedia(comp) : null
    if (!media) return setPreviewVisible(false)
    trackPreview(event)
    setPreview((prev) => (prev?.poster === media.poster ? prev : media))
    setPreviewVisible(true)
  }
  const hidePreview = () => setPreviewVisible(false)
  React.useEffect(() => previewOpacity.jump(0), [pathname, previewOpacity])

  // Move the pill on click, not when the next page finishes loading, so the
  // list answers immediately. The route catches up and confirms it.
  const [activeHref, setActiveHref] = React.useState(pathname)
  React.useEffect(() => setActiveHref(pathname), [pathname])

  // Pill offset inside the list. Rows no longer hold the pill, so the link's
  // offsetTop is measured from the nav (the positioned scroll container).
  const measure = React.useCallback((animate: boolean) => {
    const link = activeRef.current
    if (!link) return
    setPill({ y: link.offsetTop, animate })
  }, [])

  // Keep the active item in view. First load: jump to center. Afterwards (prev/
  // next arrows, ⌘K), glide only if it's off screen. Scrolls the list alone;
  // scrollIntoView would also move the window, which owns the page scroll.
  React.useLayoutEffect(() => {
    const nav = navRef.current
    const link = activeRef.current
    if (!nav || !link) return
    // One pill for the whole list, moved with a CSS transform. A transform
    // transition runs on the compositor, so it stays smooth while the next page
    // renders; a JS (framer) layout animation stalls on the busy main thread.
    measure(hasMounted.current)

    const centered = link.offsetTop - nav.clientHeight / 2 + link.clientHeight / 2
    if (!hasMounted.current) {
      hasMounted.current = true
      nav.scrollTop = centered
      return
    }
    const top = link.offsetTop - nav.scrollTop
    const outOfView = top < 24 || top + link.clientHeight > nav.clientHeight - 40
    if (outOfView) {
      nav.scrollTo({ top: centered, behavior: reduceMotion ? "auto" : "smooth" })
    }
  }, [activeHref, reduceMotion, measure])

  // Rows can shift after the first measure (web font swap, resize). Re-place
  // the pill without animating so it never visibly drifts.
  React.useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const resync = () => measure(false)
    document.fonts?.ready.then(resync)
    const observer = new ResizeObserver(resync)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [measure])

  return (
    <aside className={cn("flex h-full w-64 shrink-0 flex-col", className)}>
      <nav
        ref={navRef}
        aria-label="Components"
        onPointerEnter={warmPosters}
        onPointerMove={trackPreview}
        onPointerLeave={onListLeave}
        // Rows scroll under a still pointer, so the card would describe the wrong row.
        onScroll={hidePreview}
        className="relative min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-8 [mask-image:linear-gradient(to_bottom,transparent,#000_12px,#000_calc(100%-32px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {hover && (
          <span
            aria-hidden
            style={{ transform: `translateY(${hover.y}px)` }}
            className={cn(
              "pointer-events-none absolute top-0 right-3 left-3 h-[30px] rounded-md bg-black/[0.035] will-change-transform dark:bg-white/[0.045]",
              "transition-opacity duration-150 ease-out",
              hover.slide && !reduceMotion && "transition-[transform,opacity] duration-[110ms] ease-[cubic-bezier(0.2,0,0,1)]",
              !hover.visible && "opacity-0"
            )}
          />
        )}
        {pill && (
          <span
            aria-hidden
            style={{ transform: `translateY(${pill.y}px)` }}
            className={cn(
              "pointer-events-none absolute top-0 right-3 left-3 h-[30px] rounded-md bg-black/[0.04] will-change-transform dark:bg-white/[0.055]",
              pill.animate && !reduceMotion && "transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            )}
          />
        )}
        {docsConfig.nav.map((group) => {
          return (
            <div key={group.title} className="pt-5 first:pt-2">
              <h4 className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-500 dark:text-docs-text-muted">
                {group.title}
              </h4>
              {/* Rows touch (no gap) so the hover pill never drops out between rows. */}
              <ul className="flex flex-col">
                {group.items.map((item) => {
                  const slug = item.href.split("/").pop()
                  const comp = slug ? components[slug] : undefined
                  const isActive = activeHref === item.href
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        ref={isActive ? activeRef : undefined}
                        aria-current={pathname === item.href ? "page" : undefined}
                        onPointerEnter={(event) => {
                          onRowEnter(event)
                          showPreview(item.href, event)
                        }}
                        onPointerLeave={hidePreview}
                        onClick={(event) => {
                          hidePreview()
                          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
                          setActiveHref(item.href)
                        }}
                        className={cn(
                          // The hover fill is the sliding pill above; rows only change text
                          // color. Touch keeps a plain fill since the pill follows mice only.
                          "relative flex h-[30px] items-center gap-2 rounded-md px-2.5 text-[14px] leading-none outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
                          isActive
                            ? "font-medium text-zinc-950 dark:text-white"
                            : "text-zinc-600 hover:text-zinc-950 pointer-coarse:active:bg-black/[0.04] dark:text-docs-text dark:hover:text-white dark:pointer-coarse:active:bg-white/[0.05]"
                        )}
                      >
                        <span className="truncate">{item.title}</span>
                        {comp && isNewComponent(comp) && (
                          <span className="ml-auto shrink-0 rounded-sm px-1.5 py-[3px] text-[10.5px] font-medium leading-none text-emerald-700 bg-emerald-500/10 dark:text-emerald-400">
                            New
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>
      {preview && (
        <HoverPreviewCard
          media={preview}
          x={previewX}
          y={previewY}
          opacity={previewOpacity}
          reduceMotion={Boolean(reduceMotion)}
        />
      )}
    </aside>
  )
}
