"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import "./segmented-control.css"

/*
 * Segmented control from designs.here (designs.here/designs/segmented-control).
 * Two or more choices in one track; the raised pill slides to the one you pick.
 * Colours come from --dh-* variables: wrap it in `.dh-theme` (see the CSS) to
 * use the site's own.
 */

type Option<T extends string> = T | { value: T; label: ReactNode }

interface SegmentedControlProps<T extends string> {
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the group. */
  label: string
  className?: string
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  const group = useRef<HTMLDivElement>(null)
  const first = useRef(true)

  // Move the pill to the checked option. `animate: false` places it without the
  // slide (first paint, and when the control itself resizes).
  const place = (animate: boolean) => {
    const element = group.current
    const picked = element?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!element || !picked) return
    element.toggleAttribute("data-still", !animate)
    element.style.setProperty("--dh-seg-left", picked.offsetLeft + "px")
    element.style.setProperty("--dh-seg-width", picked.offsetWidth + "px")
    element.setAttribute("data-ready", "")
  }
  const placeRef = useRef(place)
  placeRef.current = place

  useLayoutEffect(() => {
    placeRef.current(!first.current)
    first.current = false
  }, [value])

  // One observer for the control's lifetime. A new observer fires once as soon
  // as it starts watching; re-creating it on every change (as the original did)
  // switched the transition off mid-slide, so the pill snapped instead of gliding.
  // Only a real size change re-places it, and without animation.
  useLayoutEffect(() => {
    const element = group.current
    if (!element) return
    let width = element.offsetWidth
    const watcher = new ResizeObserver(() => {
      if (element.offsetWidth === width) return
      width = element.offsetWidth
      placeRef.current(false)
    })
    watcher.observe(element)
    return () => watcher.disconnect()
  }, [])

  return (
    <div
      className={className ? `dh-seg ${className}` : "dh-seg"}
      role="radiogroup"
      aria-label={label}
      ref={group}
    >
      {options.map((option) => {
        const optionValue = typeof option === "string" ? option : option.value
        const optionLabel = typeof option === "string" ? option : option.label
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={optionValue === value}
            onClick={() => onChange(optionValue)}
          >
            {optionLabel}
          </button>
        )
      })}
    </div>
  )
}
