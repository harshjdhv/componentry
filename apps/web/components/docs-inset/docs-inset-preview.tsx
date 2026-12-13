"use client"

import * as React from "react"
import { AppWindow, CodeXml, Maximize2, Minimize2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { useDocStore } from "@/hooks/use-doc-store"
import {
  segmentedControlItemLayoutClassName,
  segmentedControlItemSizeClassNames,
  segmentedControlRootClassName,
} from "@workspace/ui/lib/segmented-control"
import { PageContextMenu } from "@/components/page-context-menu"
import { SegmentedControl } from "@/components/segmented-control"
import { PropsRowSlotContext } from "./props-row-slot"
import { CustomizePanel, VariantRow } from "./customize-panel"
import type { VariantItem } from "@/components/docs-preview-wrapper"

const SEGMENT = cn(
  "relative flex shrink-0 cursor-pointer items-center justify-center rounded-md font-medium text-base text-foreground/80 outline-none transition-[color,background-color,scale] duration-150 ease-out hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] sm:text-sm",
  segmentedControlItemLayoutClassName,
  segmentedControlItemSizeClassNames.default
)

interface DocsInsetPreviewProps {
  /** The live preview (playground). */
  children: React.ReactNode
  /** Usage code, shown in the Code tab. */
  code?: React.ReactNode
  /** Stretch the preview edge to edge instead of centering it with padding. */
  fullWidth?: boolean
  /** Alternate previews, switched with tabs; the code block follows via useDocStore. */
  variants?: VariantItem[]
  hideDefaultVariant?: boolean
  /** The page as markdown; shows the Copy page button beside the tabs. */
  markdown?: string
  /** Registry slug and component source, for the Copy page menu. */
  slug?: string
  sourceCode?: string
}

/**
 * shadcn-style preview: Preview / Code tabs over one card. The live stage stays
 * mounted under the Code tab (playgrounds feed the live code and clear it on
 * unmount, and WebGL canvases shouldn't resize to zero), so Code fades in on top.
 */
export function DocsInsetPreview({
  children,
  code,
  fullWidth,
  variants = [],
  hideDefaultVariant = false,
  markdown,
  slug,
  sourceCode,
}: DocsInsetPreviewProps) {
  const [activeVariant, setActiveVariant] = React.useState(
    hideDefaultVariant && variants.length > 0 ? 0 : -1
  ) // -1 = default preview
  const { setActiveVariantIndex } = useDocStore()

  React.useEffect(() => {
    setActiveVariantIndex(activeVariant)
  }, [activeVariant, setActiveVariantIndex])

  const variant = activeVariant >= 0 ? variants[activeVariant] : undefined
  const isFullWidth = variant ? Boolean(variant.fullWidth || fullWidth) : fullWidth
  const [tab, setTab] = React.useState<"preview" | "code">("preview")
  const [propsSlot, setPropsSlot] = React.useState<HTMLElement | null>(null)
  const stageInnerRef = React.useRef<HTMLDivElement>(null)
  const [tallStage, setTallStage] = React.useState<number | null>(null)
  // "Full screen": the same card grows to fill the browser window (not the
  // Fullscreen API), so the live preview keeps its state. Esc closes it.
  const [expanded, setExpanded] = React.useState(false)
  // Forget any height measured before expanding; the stage re-measures on exit.
  const close = React.useCallback(() => {
    setExpanded(false)
    setTallStage(null)
  }, [])

  React.useEffect(() => {
    if (!expanded) return
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.documentElement.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
    }
  }, [expanded, close])

  // Several playgrounds ask for more height than the 360/430px stage gives them
  // (a 640px scroll demo, a card grid, a 3D ring). Rather than hand-tuning every
  // page, grow the stage to whatever the content actually needs, up to a cap so a
  // runaway preview cannot take over the page. Hysteresis stops it oscillating
  // between grown and base height on the next measurement.
  React.useEffect(() => {
    const el = stageInnerRef.current
    // While expanded the stage fills the window, so measuring it would be wrong.
    if (!el || expanded || typeof window === "undefined") return

    const baseHeight = () =>
      window.matchMedia("(min-width: 640px)").matches ? 430 : 360

    const CAP = 780

    const measure = () => {
      const base = baseHeight()
      const need = el.scrollHeight
      setTallStage((current) => {
        const stage = current ?? base
        if (need > stage + 4) return Math.min(need, CAP)
        if (need < stage - 48) return null
        return current
      })
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(el)
    const query = window.matchMedia("(min-width: 640px)")
    query.addEventListener("change", measure)

    return () => {
      observer.disconnect()
      query.removeEventListener("change", measure)
    }
  }, [isFullWidth, variant, expanded])

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="dh-theme">
          <SegmentedControl
            label="Preview or code"
            value={tab}
            onChange={setTab}
            options={
              code
                ? [
                    { value: "preview", label: <><AppWindow aria-hidden />Preview</> },
                    { value: "code", label: <><CodeXml aria-hidden />Code</> },
                  ]
                : [{ value: "preview", label: <><AppWindow aria-hidden />Preview</> }]
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <div className={cn(segmentedControlRootClassName, "shrink-0")}>
            <button type="button" onClick={() => setExpanded(true)} className={SEGMENT}>
              <Maximize2 aria-hidden />
              Full screen
            </button>
          </div>
          {markdown && slug && <PageContextMenu content={markdown} slug={slug} source={sourceCode} />}
        </div>
      </div>

    <div
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      aria-label={expanded ? "Preview, full screen" : undefined}
      className={cn(
        "overflow-hidden bg-docs-surface",
        expanded
          ? "fixed inset-0 z-[100] flex flex-col"
          : "relative rounded-2xl border border-black/[0.07] dark:border-white/[0.07]"
      )}
    >
      {/* Stage. Same colour as the inset window, so a component without its own
          background sits on neutral ground; ones that paint their own cover it. */}
      <div
        className={cn(
          "relative isolate bg-docs-surface",
          expanded ? "min-h-0 flex-1" : "h-[360px] sm:h-[430px]"
        )}
        style={tallStage && !expanded ? { height: `${tallStage}px` } : undefined}
      >
        <div
          ref={stageInnerRef}
          className={cn(
            "h-full w-full",
            !isFullWidth &&
              "flex items-center justify-center overflow-auto p-6 [scrollbar-width:none] lg:p-10 [&::-webkit-scrollbar]:hidden"
          )}
        >
          <PropsRowSlotContext.Provider value={propsSlot}>
            {variant ? variant.preview : children}
          </PropsRowSlotContext.Provider>
        </div>
      </div>

      {/* Code tab: covers the stage at the same size, so switching never jumps. */}
      {code && (
        <div
          inert={tab !== "code"}
          aria-hidden={tab !== "code"}
          className={cn(
            "absolute inset-0 z-[45] overflow-auto bg-docs-surface transition-opacity duration-200 ease-out motion-reduce:transition-none [&_[data-code-block]]:min-h-full [&_[data-code-block]]:rounded-none [&_[data-code-block]]:bg-transparent",
            tab === "code" ? "opacity-100" : "pointer-events-none opacity-0"
          )}
        >
          {code}
        </div>
      )}

      {expanded && (
        <div className={cn(segmentedControlRootClassName, "absolute top-4 right-4 z-50")}>
          <button type="button" autoFocus onClick={close} className={SEGMENT}>
            <Minimize2 aria-hidden />
            Exit full screen
          </button>
        </div>
      )}
    </div>

      {/* Customize panel: variant row here, then whatever the playground inside the
          stage portals into the slot (preset swatches, DialKit rows). Hidden when empty. */}
      <CustomizePanel slotRef={setPropsSlot}>
        {variants.length > 0 && (
          <VariantRow
            options={[
              ...(hideDefaultVariant ? [] : [{ value: "-1", label: "Default" }]),
              ...variants.map((v, i) => ({ value: String(i), label: v.title })),
            ]}
            value={String(activeVariant)}
            onChange={(value) => setActiveVariant(Number(value))}
          />
        )}
      </CustomizePanel>
    </div>
  )
}
