"use client"

import { motion, useReducedMotion } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@workspace/ui/lib/utils"

const DEFAULT_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

interface SplitFlapProps {
  /** Text shown on the board. Changing it flips the tiles to the new characters. */
  text: string
  /** Additional CSS classes for the board. Set the font size here. */
  className?: string
  /** Additional CSS classes for every character tile. */
  tileClassName?: string
  /** Milliseconds a tile waits between flips while it settles. */
  interval?: number
  /** Extra milliseconds of delay per tile, left to right. */
  stagger?: number
  /** Characters cycled through before a tile lands. */
  glyphs?: string
}

interface TileState {
  char: string
  tick: number
}

function toTiles(text: string): string[] {
  return Array.from(text.toUpperCase())
}

export function SplitFlap({
  text,
  className,
  tileClassName,
  interval = 55,
  stagger = 26,
  glyphs = DEFAULT_GLYPHS,
}: SplitFlapProps) {
  const reduceMotion = useReducedMotion()
  const next = useMemo(() => toTiles(text), [text])
  const [tiles, setTiles] = useState<TileState[]>(() =>
    next.map((char) => ({ char, tick: 0 }))
  )
  const timers = useRef<number[]>([])

  useEffect(() => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []

    if (reduceMotion) {
      setTiles(next.map((char) => ({ char, tick: 0 })))
      return
    }

    const pool = Array.from(glyphs || DEFAULT_GLYPHS)

    // Keep whatever is already on the board for positions that still exist.
    setTiles((prev) =>
      next.map((char, i) => {
        const existing = prev[i];
        return existing ? { char: existing.char, tick: existing.tick } : { char, tick: 0 };
      })
    )

    next.forEach((finalChar, index) => {
      if (finalChar === " ") return
      const steps = 3 + ((index * 5) % 4)
      let step = 0

      const run = () => {
        setTiles((prev) => {
          const tile = prev[index];
          if (!tile) return prev;
          const out = prev.slice();
          if (step >= steps) {
            if (tile.char === finalChar) return prev
            out[index] = { char: finalChar, tick: tile.tick + 1 }
          } else {
            const random = pool[Math.floor(Math.random() * pool.length)] ?? finalChar
            out[index] = { char: random, tick: tile.tick + 1 }
          }
          return out
        })
        if (step < steps) {
          step += 1
          timers.current.push(
            window.setTimeout(run, interval + Math.random() * 24)
          )
        }
      }

      timers.current.push(window.setTimeout(run, index * stagger))
    })

    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    }
  }, [next, interval, stagger, glyphs, reduceMotion])

  return (
    <span
      role="img"
      aria-label={text}
      className={cn(
        "inline-flex select-none flex-wrap items-center justify-center gap-[0.07em] leading-none",
        className
      )}
    >
      {tiles.map((tile, index) =>
        tile.char === " " ? (
          <span
            key={`space-${index}`}
            aria-hidden="true"
            className="inline-block h-[1.62em] w-[0.55em]"
          />
        ) : (
          <span
            key={index}
            aria-hidden="true"
            style={{
              perspective: "260px",
              background:
                "linear-gradient(180deg, #2f2b26 0%, #211e1a 48.4%, #16130f 50%, #211d19 51.6%, #16130f 100%)",
            }}
            className={cn(
              "relative inline-flex h-[1.62em] w-[1.02em] items-center justify-center overflow-hidden rounded-[0.09em] font-mono text-[0.86em] font-semibold leading-none tracking-tight text-[#f6f1e7] shadow-[inset_0_1px_0_rgba(255,255,255,0.10),inset_0_-1px_1px_rgba(0,0,0,0.6),0_2px_3px_rgba(0,0,0,0.45)]",
              tileClassName
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.08] to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 z-10 h-[0.06em] -translate-y-1/2 bg-black/85 shadow-[0_1px_0_rgba(255,255,255,0.07)]"
            />
            <motion.span
              key={tile.tick}
              initial={{ rotateX: -92 }}
              animate={{ rotateX: 0 }}
              transition={{ duration: 0.11, ease: "easeOut" }}
              className="relative block"
            >
              {tile.char}
            </motion.span>
          </span>
        )
      )}
    </span>
  )
}
