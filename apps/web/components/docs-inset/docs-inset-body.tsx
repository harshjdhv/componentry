"use client"

import type React from "react"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { DocsInsetRail } from "./docs-inset-rail"

/** Routes that browse rather than read: no right rail, content runs the full width. */
const WIDE_ROUTES = new Set(["/docs/components"])

function isWideRoute(pathname: string | null) {
  if (!pathname) return false
  return WIDE_ROUTES.has(pathname.replace(/\/+$/, ""))
}

/**
 * Content column plus the right rail. Client-side only to read the pathname: the
 * shell is mounted once from the components layout, so the catalog and a component
 * page share it and the mode has to follow navigation.
 */
export function DocsInsetBody({ children }: { children: React.ReactNode }) {
  const wide = isWideRoute(usePathname())

  return (
    <>
      {/* Not <main>: app/docs/layout.tsx already provides it. */}
      <div
        data-docs-inset-content
        data-docs-wide={wide || undefined}
        className={cn("min-w-0 pt-[57px] lg:pl-64", !wide && "xl:pr-[296px]")}
      >
        <div className="min-h-[calc(100svh-57px)]">
          <div
            className={cn(
              "mx-auto w-full px-5 pt-8 pb-24 sm:px-8 lg:px-10 lg:pt-10",
              wide ? "max-w-[1600px]" : "max-w-[1120px]"
            )}
          >
            {children}
          </div>
        </div>
      </div>

      {!wide && <DocsInsetRail className="fixed top-[57px] bottom-0 right-0 z-[36] hidden xl:block" />}
    </>
  )
}
