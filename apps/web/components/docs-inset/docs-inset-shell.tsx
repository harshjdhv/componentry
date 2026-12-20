import type React from "react"

import { FloatingDocsSidebarLazy } from "@/components/floating-docs-sidebar-lazy"
import { SiteHeader } from "@/components/site-header"
import { DocsInsetSidebar } from "./docs-inset-sidebar"
import { DocsInsetBody } from "./docs-inset-body"

/**
 * Persistent frame for component docs: header, component list, content and the
 * right column, all on one continuous surface. Mounted once from the route layout, so navigating
 * between components keeps the sidebar's scroll and lets the active pill glide.
 *
 * The window scrolls, so the scrollbar sits at the far right edge. Side columns
 * are fixed. The catalog drops the right column and runs wide (see DocsInsetBody).
 */
export function DocsInsetShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-docs-inset className="min-h-svh w-full bg-docs-surface">
      <SiteHeader inset sidebarToggle={<FloatingDocsSidebarLazy />} />

      <DocsInsetSidebar className="fixed top-[57px] bottom-0 left-0 z-[36] hidden border-r border-line lg:flex" />

      <DocsInsetBody>{children}</DocsInsetBody>
    </div>
  )
}
