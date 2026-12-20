"use client"

import { cn } from "@/lib/utils"
import { DocsSponsors } from "./docs-sponsors"
import { DocsToc } from "./docs-toc"

/**
 * Right column of the docs shell: the page outline at the top, the sponsor spot
 * docked to the bottom.
 */
export function DocsInsetRail({ className }: { className?: string }) {
  return (
    <aside className={cn("w-[296px] shrink-0", className)}>
      <div className="flex h-full flex-col gap-2 overflow-y-auto px-2 pt-10 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Page outline first, like dithercn; px-4 lines its text up with the card headings below. */}
        <DocsToc className="px-4" />

        {/* Sponsors dock to the bottom of the rail; mt-auto keeps a gap when the outline is long. */}
        <DocsSponsors className="mt-auto" />
      </div>
    </aside>
  )
}
