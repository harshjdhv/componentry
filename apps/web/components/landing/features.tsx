"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import { DialRoot, useDialKit } from "dialkit"
import "dialkit/styles.css"
import { motion } from "framer-motion"
import { ArrowUp, Braces, FileCode2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { gradientSwatch } from "@/components/docs-playground"
import { SwatchRow } from "@/components/docs-inset/customize-panel"

/*
 * "Your code, not a dependency." Five cards in two rows of uneven widths, each a
 * neutral card holding a softly tinted preview panel.
 * Heading Geist 32/42 · 500 · -0.035em, ink lead + muted continuation;
 * cards 16px radius, 6px padding, hairline ring, tinted 10px-radius preview;
 * captions Geist 15/22 with a medium ink lead.
 */

const card =
  "flex min-w-0 flex-col rounded-2xl bg-white p-1.5 shadow-[0_0_0_1px_rgb(10_10_10/0.055)] dark:bg-[#141414] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]"

const preview =
  "relative isolate flex min-h-[300px] flex-1 items-center justify-center overflow-hidden rounded-[10px] bg-[radial-gradient(130%_100%_at_50%_0%,#ffffff,#eceef1)] p-6 sm:p-8 dark:bg-[radial-gradient(130%_100%_at_50%_0%,#262626,#121212)]"

const inset =
  "rounded-xl bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_4px_12px_-6px_rgb(0_0_0/0.08)] dark:bg-[#171717] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]"

const ink = "text-neutral-950 dark:text-neutral-100"
const mute = "text-neutral-400 dark:text-neutral-500"

function Caption({ lead, children }: { lead: string; children: React.ReactNode }) {
  return (
    <p className="px-[18px] pt-4 pb-5 text-pretty text-[15px] leading-[22px] tracking-[-0.01em] text-neutral-500 dark:text-neutral-400">
      <span className="font-medium text-neutral-950 dark:text-neutral-50">{lead}</span> {children}
    </p>
  )
}

/* ── 1. Source ──────────────────────────────────────────────────────────── */

type Line = { code: React.ReactNode; diff?: "-" | "+" }

const SOURCE: Line[] = [
  { code: <><span className={ink}>export function</span> MagneticDock({"{"}</> },
  { code: <>{"  "}iconSize <span className={ink}>= 56</span>,</> },
  { code: <>{"  "}maxScale <span className={ink}>= 1.5</span>,</>, diff: "-" },
  { code: <>{"  "}maxScale <span className={ink}>= 1.8</span>,</>, diff: "+" },
  { code: <>{"  "}magneticDistance <span className={ink}>= 150</span>,</> },
  { code: <>{"  "}variant <span className={ink}>= &quot;glass&quot;</span>,</> },
  { code: <>{"}"}: MagneticDockProps) {"{"}</> },
  { code: <>{"  "}<span className={ink}>const</span> mousePosition = useMotionValue(Infinity)</> },
  { code: <>{"  "}<span className={ink}>const</span> reducedMotion = useReducedMotion() ?? false</> },
]

/** React's mark, the icon editors give a .tsx file. */
function ReactIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="-11.5 -10.23 23 20.46" className={className} aria-hidden>
      <circle r="2.05" fill="currentColor" />
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <ellipse rx="11" ry="4.2" />
        <ellipse rx="11" ry="4.2" transform="rotate(60)" />
        <ellipse rx="11" ry="4.2" transform="rotate(120)" />
      </g>
    </svg>
  )
}

function SourcePreview() {
  let n = 0
  return (
    // Pinned top-right, running off the left and bottom: the mirror of the
    // AI-ready crop. The left padding clears the part hidden past the edge.
    <div className={cn(inset, "absolute top-8 right-8 -bottom-6 -left-10 overflow-hidden rounded-b-none rounded-l-none")}>
      <div className="flex items-center gap-2 border-b border-neutral-950/[0.06] py-2.5 pl-[56px] dark:border-white/[0.06]">
        <ReactIcon className="size-3.5 shrink-0 text-[#149eca] dark:text-[#58c4dc]" />
        <span className={cn("truncate font-mono text-[12px]", mute)}>components/ui/magnetic-dock.tsx</span>
      </div>
      <pre className={cn("overflow-x-auto py-3 pl-10 font-mono text-[12px] leading-6 [scrollbar-width:none] sm:text-[13px] [&::-webkit-scrollbar]:hidden", mute)}>
        {SOURCE.map((line, i) => {
          if (line.diff !== "-") n += 1
          return (
            <div
              key={i}
              className={cn(
                "flex pr-4",
                line.diff === "-" && "bg-red-500/[0.07] dark:bg-red-400/[0.08]",
                line.diff === "+" && "bg-emerald-500/[0.08] dark:bg-emerald-400/[0.08]"
              )}
            >
              <span className="w-10 shrink-0 select-none pr-3 text-right tabular-nums text-neutral-300 dark:text-neutral-600">
                {line.diff === "-" ? "" : n + 325}
              </span>
              <span
                className={cn(
                  "w-4 shrink-0 select-none",
                  line.diff === "-" && "text-red-500 dark:text-red-400",
                  line.diff === "+" && "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {line.diff ?? ""}
              </span>
              <span className={cn("whitespace-pre", line.diff === "-" && "line-through decoration-red-500/40")}>{line.code}</span>
            </div>
          )
        })}
      </pre>
    </div>
  )
}

/* ── 2. Playground: the real Heatmap Logo, with the docs' DialKit panel ─── */

// WebGL shader; loaded on the client only, and only when this card renders.
const HeatmapLogo = dynamic(
  () => import("@workspace/ui/components/heatmap-logo").then((m) => m.HeatmapLogo),
  { ssr: false, loading: () => <div className="size-32" aria-hidden /> }
)

// The Componentry mark, same as the Heatmap Logo docs playground uses.
const COMPONENTRY_MARK = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="371 347 520 520"><g fill="#000"><path d="M457 376H595Q619 376 619 400V505C619 541 605 564 577 579C564 586 552 591 544 596C536 601 532 604 532 607C532 610 536 613 544 618C552 623 564 628 577 635C605 650 619 673 619 709V814Q619 838 595 838H457Q409 838 409 790V424Q409 376 457 376Z"/><rect x="643" y="376" width="210" height="216" rx="24"/><rect x="643" y="622" width="210" height="216" rx="24"/></g></svg>'
)}`

// The docs playground's palettes, coolest to hottest.
const PALETTES = {
  Blue: ["#050b1a", "#0f2550", "#1f4fa8", "#4f8ef0", "#9cc8ff", "#e2f0ff", "#ffffff"],
  Red: ["#1a0b0b", "#4a1716", "#8f2f2b", "#d4615a", "#ef8b87", "#ffd2c4", "#fff6f1"],
  Green: ["#060d05", "#10260c", "#1f5214", "#3f9a1f", "#8be03a", "#d6ff8a", "#f7ffe6"],
  Gray: ["#0a0a0a", "#262626", "#404040", "#737373", "#a3a3a3", "#e5e5e5", "#ffffff"],
} as const
type PaletteName = keyof typeof PALETTES

// Skip the near-black end of each ramp so the small swatches stay readable.
const PRESETS = (Object.keys(PALETTES) as PaletteName[]).map((name) => ({
  name,
  swatch: gradientSwatch(PALETTES[name].slice(1)),
}))

const DIAL = { glow: [0, 0, 1, 0.01] as [number, number, number, number] }

function PlaygroundPreview() {
  const { resolvedTheme } = useTheme()
  const [palette, setPalette] = React.useState<PaletteName>("Blue")
  // Same DialKit panel as the docs page; its own id so the two never share state.
  const { glow } = useDialKit("Heatmap Logo", DIAL, { id: "landing-heatmap-logo" })

  return (
    <div className="flex w-full flex-col items-center gap-6 sm:flex-row sm:justify-between sm:gap-8 sm:pl-2">
      <HeatmapLogo image={COMPONENTRY_MARK} colors={[...PALETTES[palette]]} glow={glow} className="size-40 shrink-0 sm:size-44" />

      {/* The docs' own controls, unchanged, just set smaller. */}
      <div className="cy-dial flex w-[290px] max-w-full flex-col gap-3 [zoom:0.85]">
        <SwatchRow label="Palette" presets={PRESETS} value={palette} onChange={(name) => setPalette(name as PaletteName)} />
        <DialRoot mode="inline" productionEnabled theme={resolvedTheme === "light" ? "light" : "dark"} />
      </div>
    </div>
  )
}

/* ── 3. AI-ready: a chat that adds a component ──────────────────────────── */

/*
 * A cropped AI chat pane, pinned top-left and running off the tile's right
 * and bottom edges. Beats, played once in view: the question is typed into
 * the composer and sent; "Thinking" shimmers; the answer streams in place
 * (every word laid out from the start, so nothing reflows); the files it
 * added land last and hold. The earlier turn is placeholder, fading out the
 * top, so the eye lands on this exchange. Reduced motion shows the payoff.
 */

const QUESTION = "Add a magnetic dock to the footer"
const ANSWER = "Done. The dock is in your footer, and the code is yours to change."
const ANSWER_WORDS = ANSWER.split(" ")
const FILES = [
  { name: "magnetic-dock.tsx", lines: 550 },
  { name: "magnetic-dock-icons.ts", lines: 40 },
]

type Chat = { draft: string; sent: boolean; phase: "idle" | "thinking" | "answer"; words: number; files: boolean }
const START: Chat = { draft: "", sent: false, phase: "idle", words: 0, files: false }
const END: Chat = { draft: "", sent: true, phase: "answer", words: ANSWER_WORDS.length, files: true }

function useChatScript() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [s, setS] = React.useState<Chat>(START)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setS(END)
      return
    }
    const timers: number[] = []
    let t = 0
    const at = (wait: number, patch: Partial<Chat>) => {
      t += wait
      timers.push(window.setTimeout(() => setS((prev) => ({ ...prev, ...patch })), t))
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        at(500, {})
        for (let i = 1; i <= QUESTION.length; i++) at(i === 1 ? 0 : 38, { draft: QUESTION.slice(0, i) })
        at(420, { sent: true, draft: "" })
        at(450, { phase: "thinking" })
        at(1200, { phase: "answer" })
        ANSWER_WORDS.forEach((_, i) => at(i === 0 ? 120 : 42, { words: i + 1 }))
        at(320, { files: true })
      },
      { threshold: 0.4 }
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      timers.forEach(window.clearTimeout)
    }
  }, [])

  return { ref, s }
}

const ease = "ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"

/** Opens to its content's height, so the thread moves as one when something arrives. */
function Grow({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("grid transition-[grid-template-rows] duration-500", ease, open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

function Line({ w, className }: { w: string; className?: string }) {
  return <span className={cn("block h-2 rounded-full bg-neutral-950/[0.06] dark:bg-white/[0.07]", className)} style={{ width: w }} />
}

function ChatPreview() {
  const { ref, s } = useChatScript()

  return (
    <div
      ref={ref}
      className="absolute top-7 -right-10 -bottom-6 left-8 flex flex-col overflow-hidden rounded-tl-2xl bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.12)] dark:bg-[#171717] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)] sm:left-10"
    >
      {/* Thread, anchored to the composer; older turns fade out the top. */}
      <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden pt-5 pr-[60px] pl-5 [mask-image:linear-gradient(to_bottom,transparent,black_40px)]">
        <div className="mb-5 flex flex-col gap-2" aria-hidden>
          <span className="mb-1 h-8 w-40 self-end rounded-[18px] bg-neutral-950/[0.04] dark:bg-white/[0.05]" />
          <Line w="88%" />
          <Line w="64%" />
        </div>

        <Grow open={s.sent}>
          <div className="flex justify-end pb-4">
            <p
              className={cn(
                "max-w-[80%] rounded-[18px] bg-neutral-100 px-3.5 py-2 text-[14px] leading-5 tracking-[-0.01em] text-neutral-950 transition-[opacity,translate] duration-500 dark:bg-white/[0.08] dark:text-neutral-50",
                ease,
                s.sent ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
              )}
            >
              {QUESTION}
            </p>
          </div>
        </Grow>

        <Grow open={s.phase === "thinking"}>
          <motion.p
            className="w-fit bg-[linear-gradient(90deg,#a3a3a3_0%,#a3a3a3_40%,#262626_50%,#a3a3a3_60%,#a3a3a3_100%)] bg-[length:250%_100%] bg-clip-text pb-4 text-[14px] leading-5 text-transparent dark:bg-[linear-gradient(90deg,#737373_0%,#737373_40%,#f5f5f5_50%,#737373_60%,#737373_100%)]"
            animate={{ backgroundPositionX: ["100%", "-50%"] }}
            transition={{ duration: 1.4, ease: "linear", repeat: Infinity }}
          >
            Thinking
          </motion.p>
        </Grow>

        <Grow open={s.phase === "answer"}>
          <div className="pb-4">
            <p className="text-[14px] leading-[22px] tracking-[-0.01em] text-neutral-800 dark:text-neutral-200">
              {ANSWER_WORDS.map((word, i) => (
                <span
                  key={i}
                  className={cn("transition-opacity duration-300 motion-reduce:transition-none", i < s.words ? "opacity-100" : "opacity-0")}
                >
                  {word}
                  {i < ANSWER_WORDS.length - 1 ? " " : null}
                </span>
              ))}
            </p>

            <Grow open={s.files}>
              <div
                className={cn(
                  "mt-3 overflow-hidden rounded-xl shadow-[inset_0_0_0_1px_rgb(0_0_0/0.07)] transition-opacity duration-500 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]",
                  ease,
                  s.files ? "opacity-100" : "opacity-0"
                )}
              >
                {FILES.map(({ name, lines }, i) => (
                  <div
                    key={name}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2",
                      i > 0 && "border-t border-neutral-950/[0.06] dark:border-white/[0.06]"
                    )}
                  >
                    <FileCode2 className="size-3.5 shrink-0 text-neutral-400" aria-hidden />
                    <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-neutral-800 dark:text-neutral-200">
                      <span className="text-neutral-400 dark:text-neutral-500">components/ui/</span>
                      {name}
                    </span>
                    <span className="font-mono text-[12px] text-emerald-600 tabular-nums dark:text-emerald-400">+{lines}</span>
                  </div>
                ))}
              </div>
            </Grow>
          </div>
        </Grow>
      </div>

      {/* Composer: the question is typed here, then sent. */}
      <div className="shrink-0 pt-1 pr-[60px] pb-11 pl-5">
        <div className="flex items-center gap-2 rounded-2xl bg-white py-2 pr-2 pl-4 shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_2px_6px_-2px_rgb(0_0_0/0.06)] dark:bg-white/[0.04] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
          <span className="min-w-0 flex-1 truncate text-[14px] leading-5 tracking-[-0.01em]">
            {s.draft ? (
              <span className="text-neutral-950 dark:text-neutral-50">
                {s.draft}
                <span className="ml-px inline-block h-4 w-px translate-y-[3px] bg-neutral-950 dark:bg-neutral-50" aria-hidden />
              </span>
            ) : (
              <span className="text-neutral-400 dark:text-neutral-500">Ask for a component</span>
            )}
          </span>
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-200",
              s.draft ? "bg-neutral-950 text-white dark:bg-white dark:text-neutral-950" : "bg-neutral-950/[0.06] text-neutral-400 dark:bg-white/[0.08] dark:text-neutral-500"
            )}
            aria-hidden
          >
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </span>
        </div>
      </div>
    </div>
  )
}

/* ── 4. No dependency ───────────────────────────────────────────────────── */

/** The dependencies block of a real app's package.json: no @componentry anywhere. */
const DEPS: [string, string][] = [
  ["framer-motion", "^12.23.26"],
  ["next", "16.0.10"],
  ["react", "^19.2.1"],
  ["react-dom", "^19.2.1"],
  ["tailwindcss", "^4.1.11"],
]

function DepsPreview() {
  const key = "text-sky-700 dark:text-sky-300"
  const lines: React.ReactNode[] = [
    <>{"  "}<span className={key}>&quot;dependencies&quot;</span>: {"{"}</>,
    ...DEPS.map(([name, version], i) => (
      <>
        {"    "}<span className={key}>&quot;{name}&quot;</span>: <span className={ink}>&quot;{version}&quot;</span>
        {i < DEPS.length - 1 ? "," : ""}
      </>
    )),
    <>{"  "}{"}"}</>,
  ]
  return (
    // Sized to its lines; same editor look as the source card.
    <div className={cn(inset, "w-full max-w-[400px] overflow-hidden")}>
      <div className="flex items-center gap-2 border-b border-neutral-950/[0.06] px-3.5 py-2.5 dark:border-white/[0.06]">
        <Braces className="size-3.5 shrink-0 text-[#c9a227] dark:text-[#e5c54b]" strokeWidth={2.25} aria-hidden />
        <span className={cn("truncate font-mono text-[12px]", mute)}>package.json</span>
      </div>
      <pre className={cn("overflow-hidden py-3 font-mono text-[12px] leading-6 sm:text-[13px]", mute)}>
        {lines.map((code, i) => (
          <div key={i} className="flex pr-4">
            <span className="w-10 shrink-0 select-none pr-3 text-right tabular-nums text-neutral-300 dark:text-neutral-600">
              {i + 14}
            </span>
            <span className="whitespace-pre">{code}</span>
          </div>
        ))}
      </pre>
    </div>
  )
}

/* ── 5. Blocks ─────────────────────────────────────────────────────────── */

/*
 * One block, simply: pricing-02's three plans at a glance, the middle one
 * raised. Real names and prices; everything else is a quiet line.
 */

const PLANS = [
  { name: "Starter", price: 0 },
  { name: "Studio", price: 32, featured: true },
  { name: "Scale", price: 96 },
]

function BlocksPreview() {
  return (
    <div className="grid w-full max-w-[340px] grid-cols-3 items-center gap-2">
      {PLANS.map(({ name, price, featured }) => (
        <div
          key={name}
          className={cn(
            "flex flex-col gap-2 rounded-xl p-3",
            featured
              ? "bg-neutral-900 py-4 text-white shadow-[0_12px_28px_-12px_rgb(0_0_0/0.45)] dark:bg-neutral-100 dark:text-neutral-950"
              : cn(inset, ink)
          )}
        >
          <span className={cn("text-[11px] font-medium", featured ? "text-white/60 dark:text-neutral-500" : "text-neutral-500 dark:text-neutral-400")}>
            {name}
          </span>
          <span className="text-[20px] leading-none font-medium tracking-[-0.02em] tabular-nums">${price}</span>
          <span className="mt-1 flex flex-col gap-1.5" aria-hidden>
            <span className={cn("h-1 w-full rounded-full", featured ? "bg-white/15 dark:bg-neutral-950/10" : "bg-neutral-950/[0.06] dark:bg-white/[0.08]")} />
            <span className={cn("h-1 w-2/3 rounded-full", featured ? "bg-white/15 dark:bg-neutral-950/10" : "bg-neutral-950/[0.06] dark:bg-white/[0.08]")} />
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-1 h-5 rounded-md",
              featured ? "bg-white dark:bg-neutral-900" : "bg-neutral-950/[0.05] dark:bg-white/[0.07]"
            )}
          />
        </div>
      ))}
    </div>
  )
}

/* ── Section ────────────────────────────────────────────────────────────── */

// Colour lives inside the cards: each preview panel gets one soft tint,
// echoing the hero's chips, while the cards themselves stay neutral.
/** Fine film grain over a card's ground, under its content. */
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

function Grain() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 opacity-[0.09] mix-blend-multiply dark:opacity-[0.11] dark:mix-blend-screen"
      style={{ backgroundImage: NOISE }}
    />
  )
}

const FEATURES = [
  { lead: "Read every line.", body: "Each component is a file you can open and change.", Preview: SourcePreview, span: "lg:col-span-7" },
  { lead: "Tune it, then copy it.", body: "Playgrounds turn colors and timing into controls.", Preview: PlaygroundPreview, span: "lg:col-span-5" },
  { lead: "AI-ready.", body: "Ask your editor for a component and it adds it over the shadcn MCP server.", Preview: ChatPreview, span: "lg:col-span-4" },
  { lead: "Nothing to upgrade.", body: "No Componentry package in your dependencies.", Preview: DepsPreview, span: "lg:col-span-4" },
  { lead: "Ready-made blocks.", body: "Hero and pricing sections that stack into a page.", Preview: BlocksPreview, span: "lg:col-span-4" },
]

export function Features() {
  return (
    <section aria-labelledby="features-heading" className="pt-24 pb-24 md:pt-32">
      <h2
        id="features-heading"
        className="max-w-[720px] text-pretty text-[32px] font-medium leading-[1.1] tracking-[-0.035em] sm:text-[42px]"
      >
        <span className="text-neutral-950 dark:text-neutral-50">Made to be changed.</span>{" "}
        <span className="text-neutral-500 dark:text-neutral-400">Read it, <span className="whitespace-nowrap">tune it,</span> <span className="whitespace-nowrap">or just</span> ask your editor for it.</span>
      </h2>

      <div className="mt-10 grid grid-cols-1 gap-3 lg:grid-cols-12">
        {FEATURES.map(({ lead, body, Preview, span }) => (
          <article key={lead} className={cn(card, span)}>
            <div className={preview}>
              <Grain />
              <Preview />
            </div>
            <Caption lead={lead}>{body}</Caption>
          </article>
        ))}
      </div>
    </section>
  )
}
