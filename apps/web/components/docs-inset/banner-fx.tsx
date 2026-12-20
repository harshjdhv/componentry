"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * ASCII drift backdrop for the docs sponsor banner: a field of monospace glyphs
 * ( . : - + * # ), denser low, with brightness flowing downward like slow code rain.
 * Glyphs take one of three colours read from CSS variables on the canvas (`--fx-1`
 * faint, `--fx-2` mid, `--fx-3` bright), so the palette lives in classes and follows
 * the theme. It runs the same whatever the pointer does: no hover reaction.
 *
 * Runs at 30fps, pauses off screen or in a hidden tab, and draws one still frame
 * under reduced motion.
 */

const FPS = 30

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Smooth 2D value noise in (0, 1). */
function noise(x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

type Frame = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /** Seconds since mount. */
  t: number
  colors: [string, string, string]
}

const ASCII_RAMP = " .:-+*#"

function drawAscii({ ctx, width, height, t, colors }: Frame) {
  const cw = 6
  const ch = 8
  ctx.font = "8px ui-monospace, SFMono-Regular, Menlo, monospace"
  ctx.textBaseline = "top"
  const rows = Math.ceil(height / ch)
  const cols = Math.ceil(width / cw)
  const buckets: [string, number, number][][] = [[], [], []]

  for (let j = 0; j < rows; j++) {
    const depth = (j + 0.5) / rows
    for (let i = 0; i < cols; i++) {
      const n = noise(i * 0.15, j * 0.35 - t * 0.45) * 0.7 + noise(i * 0.4 + t * 0.15, j * 0.5) * 0.3
      // Sparse: most cells stay blank, so it reads as texture behind the wordmark.
      const value = Math.min(0.999, Math.max(0, n * 0.9 + depth * 0.4 - 0.42))
      const glyph = ASCII_RAMP[Math.floor(value * ASCII_RAMP.length)]!
      if (glyph === " ") continue
      buckets[value > 0.7 ? 2 : value > 0.45 ? 1 : 0]!.push([glyph, i * cw, j * ch])
    }
  }
  buckets.forEach((bucket, i) => {
    ctx.fillStyle = colors[i]!
    for (const [glyph, x, y] of bucket) ctx.fillText(glyph, x, y)
  })
}

export function BannerFx({ className }: { className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let visible = true
    const start = performance.now()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const render = (time: number) => {
      const style = getComputedStyle(canvas)
      const pick = (i: number) => style.getPropertyValue(`--fx-${i}`).trim() || style.color
      ctx.clearRect(0, 0, width, height)
      drawAscii({ ctx, width, height, t: (time - start) / 1000, colors: [pick(1), pick(2), pick(3)] })
    }

    const loop = (time: number) => {
      frame = requestAnimationFrame(loop)
      if (!visible || document.hidden || time - last < 1000 / FPS) return
      last = time
      render(time)
    }

    resize()
    render(performance.now())

    const resizeObserver = new ResizeObserver(() => {
      resize()
      render(performance.now())
    })
    resizeObserver.observe(canvas)

    if (reduceMotion) return () => resizeObserver.disconnect()

    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
    })
    io.observe(canvas)
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden className={cn("pointer-events-none size-full", className)} />
}
