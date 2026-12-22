"use client"

import * as React from "react"

import { FileCode2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { CopyButton } from "@/components/copy-button"
import {
  PackageManagerCommand,
  type HighlightedPmCommand,
} from "@/components/package-manager-command"
import { docsPanel, docsShell } from "@/components/docs-inset/surface"
import { getAddCommand, type PackageManager } from "@/lib/install-command"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@workspace/ui/components/tabs"

/** Collapsed source height: a screenful of code, then "Expand". */
const SOURCE_PEEK = 360

interface DocsInsetInstallProps {
  /** Server-rendered registry command (the existing package-manager tabs). */
  cli: React.ReactNode
  /** Space-separated npm packages, e.g. "framer-motion clsx". */
  dependencies?: string
  /** Pre-highlighted dependency install commands, one per package manager. */
  dependencyCommands?: Record<PackageManager, HighlightedPmCommand>
  sourceCode?: string
  /** Pre-highlighted source (Shiki HTML). */
  sourceHtml?: string
  sourceFilename?: string
}

function Step({ n, title, children }: { n: number; title: string; children?: React.ReactNode }) {
  return (
    <li className="relative pl-9">
      <span className="absolute top-0 left-0 flex size-6 items-center justify-center rounded-full bg-black/[0.05] text-[12px] font-medium tabular-nums text-zinc-600 dark:bg-white/[0.1] dark:text-docs-text-secondary">
        {n}
      </span>
      <p className="pt-0.5 text-[14.5px] font-medium tracking-[-0.01em] text-zinc-900 dark:text-docs-text">
        {title}
      </p>
      {children && <div className="mt-3">{children}</div>}
    </li>
  )
}

/** Editor-style file icon: the React atom for .tsx/.jsx, a code file otherwise. */
function FileIcon({ filename }: { filename?: string }) {
  if (filename && /\.(t|j)sx$/.test(filename)) {
    return (
      <svg viewBox="-12 -11 24 22" aria-hidden className="size-3.5 shrink-0 text-[#0a7ea4] dark:text-[#61dafb]">
        <circle r="2.05" fill="currentColor" />
        <g fill="none" stroke="currentColor" strokeWidth="1.1">
          <ellipse rx="11" ry="4.2" />
          <ellipse rx="11" ry="4.2" transform="rotate(60)" />
          <ellipse rx="11" ry="4.2" transform="rotate(120)" />
        </g>
      </svg>
    )
  }
  return <FileCode2 aria-hidden className="size-3.5 shrink-0 text-zinc-500 dark:text-docs-text-secondary" />
}

/** Full component source, collapsed to a peek with an animated Expand. */
function SourceBlock({ code, html, filename }: { code: string; html: string; filename?: string }) {
  const [open, setOpen] = React.useState(false)
  const innerRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState<number | null>(null)

  React.useEffect(() => {
    const el = innerRef.current
    if (!el) return
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const collapsible = height === null || height > SOURCE_PEEK + 40
  const peeking = collapsible && !open

  const toggle = (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-expanded={open}
      className="h-8 rounded-lg bg-white px-3 text-[13px] font-medium text-zinc-800 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.06)] transition-[scale] duration-150 ease-out active:scale-[0.96] dark:bg-[#1c1c1c] dark:text-docs-text dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
    >
      {open ? "Collapse" : "Expand"}
    </button>
  )

  return (
    <div className="relative">
      {/* Collapsed, the whole frame fades out downwards: code and both side
          edges dissolve together, so the block reads as continuing. */}
      <div
        className={cn(
          docsShell,
          peeking &&
            "[mask-image:linear-gradient(to_bottom,black_calc(100%-160px),transparent)] [-webkit-mask-image:linear-gradient(to_bottom,black_calc(100%-160px),transparent)]"
        )}
      >
        <div className="mb-1 flex h-9 items-center justify-between p-0.5 pl-3">
          <span className="flex items-center gap-2 font-mono text-[12px] text-zinc-500 dark:text-docs-text-secondary">
            <FileIcon filename={filename} />
            {filename}
          </span>
          <CopyButton
            code={code}
            absolute={false}
            className="size-8 rounded-md hover:bg-black/[0.04] dark:hover:bg-white/[0.08]"
          />
        </div>

        <div className={cn(docsPanel, "overflow-hidden")}>
          <div
            style={{ height: !collapsible || open ? (height ?? undefined) : SOURCE_PEEK }}
            className="overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          >
            <div
              ref={innerRef}
              data-code-block
              className="text-sm [&_.shiki]:!bg-transparent [&_pre]:overflow-x-auto [&_pre]:p-4"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </div>

          {collapsible && open && (
            <div className="flex justify-center border-t border-black/[0.05] py-2 dark:border-white/[0.09]">
              {toggle}
            </div>
          )}
        </div>
      </div>

      {peeking && <div className="absolute inset-x-0 bottom-6 flex justify-center">{toggle}</div>}
    </div>
  )
}

export function DocsInsetInstall({
  cli,
  dependencies,
  dependencyCommands,
  sourceCode,
  sourceHtml,
  sourceFilename,
}: DocsInsetInstallProps) {
  const deps = dependencies?.trim()
  const hasManual = Boolean(sourceCode && sourceHtml)

  if (!hasManual) return <>{cli}</>

  let step = 0
  return (
    <Tabs defaultValue="cli" className="gap-5">
      <TabsList
        variant="underline"
        aria-label="Installation method"
        className="justify-start gap-x-5 data-[orientation=horizontal]:py-0 *:data-[slot=tab-indicator]:rounded-full *:data-[slot=tabs-tab]:hover:bg-transparent"
      >
        {(["cli", "manual"] as const).map((value) => (
          <TabsTab
            key={value}
            value={value}
            className="h-9 grow-0 rounded-none px-0 text-[14px] font-medium text-zinc-500 hover:text-zinc-800 data-active:text-zinc-950 sm:h-9 sm:text-[14px] dark:text-docs-text-muted dark:hover:text-docs-text dark:data-active:text-docs-text"
          >
            {value === "cli" ? "CLI" : "Manual"}
          </TabsTab>
        ))}
      </TabsList>

      <TabsPanel value="cli">{cli}</TabsPanel>

      <TabsPanel value="manual">
        <ol className="flex flex-col gap-8">
          {deps && (
            <Step n={++step} title="Install the dependencies">
              <PackageManagerCommand
                commands={dependencyCommands}
                getCommand={(pm) => getAddCommand(deps, pm)}
              />
            </Step>
          )}
          <Step n={++step} title="Copy and paste the following code into your project">
            <SourceBlock code={sourceCode!} html={sourceHtml!} filename={sourceFilename} />
          </Step>
          <Step n={++step} title="Update the import paths to match your project setup" />
        </ol>
      </TabsPanel>
    </Tabs>
  )
}
