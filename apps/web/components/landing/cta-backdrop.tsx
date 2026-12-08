"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"

import GradientASCII from "@/components/landing/gradient-ascii"

/*
 * ASCII glow rising from the bottom of the CTA panel, behind the card fan.
 * Palettes are the hero sky in each theme: deep navy into ice in dark,
 * white into cobalt ink in light. Waits for the theme before mounting so the
 * WebGL context is only built once, with the right mode.
 */

// Same four roles as the original ramp (deep, peak, light, sky), each pulled
// toward grey so the glow stays rich but never glares.
const DARK = ["#2a4185", "#4a6cb0", "#6c91c8", "#8fb0dc"]
const LIGHT = ["#5b72b8", "#f1f3f8", "#c9d6e8", "#93b4d4"]

export function CtaBackdrop() {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted || !resolvedTheme) return null

  const light = resolvedTheme === "light"
  return (
    <GradientASCII
      key={resolvedTheme}
      aria-hidden
      className="pointer-events-none !absolute inset-0 -z-10"
      colors={light ? LIGHT : DARK}
      shape="cradle"
      characters=" =+xX0S8#@"
      cellSize={14}
      density={0.8}
      lightMode={light}
      clickEffect="none"
    />
  )
}
