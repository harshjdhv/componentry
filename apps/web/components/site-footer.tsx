import Link from "next/link"

import { ComponentryLogomark } from "@/components/logos/componentry-logomark"
import { landingGutterClass } from "@/components/landing/landing-frame"
import { siteConfig } from "@/lib/site"
import { cn } from "@/lib/utils"

type FooterLink = { label: string; href: string; external?: boolean }

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Components", href: "/docs/components" },
      { label: "Blocks", href: "/blocks" },
      { label: "Collections", href: "/collections" },
      { label: "Changelog", href: "/docs/changelog" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Introduction", href: "/docs/introduction" },
      { label: "MCP server", href: "/docs/mcp" },
      { label: "Sponsors", href: "/sponsors" },
      { label: "Star on GitHub", href: siteConfig.repository, external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms-of-service" },
      { label: "MIT License", href: `${siteConfig.repository}/blob/main/LICENSE`, external: true },
    ],
  },
]

const link =
  "rounded-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950/30 dark:focus-visible:outline-white/30"

const socialLink = cn(
  link,
  "flex size-8 items-center justify-center rounded-md transition-[color,background-color] hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-neutral-800 dark:hover:text-docs-text",
)

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12 0C5.373 0 0 5.372 0 12c0 5.303 3.438 9.8 8.207 11.387.6.11.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.388-1.333-1.757-1.333-1.757-1.089-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.834 2.807 1.305 3.493.998.108-.776.418-1.305.762-1.605-2.666-.304-5.467-1.333-5.467-5.93 0-1.312.469-2.382 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.009-.323 3.301 1.23A11.52 11.52 0 0 1 12 5.8c1.02.005 2.047.139 3.006.404 2.291-1.553 3.298-1.23 3.298-1.23.652 1.653.241 2.874.117 3.176.769.839 1.235 1.91 1.235 3.221 0 4.609-2.807 5.624-5.48 5.921.431.371.824 1.103.824 2.222v3.293c0 .319.192.688.802.576C20.566 21.795 24 17.298 24 12 24 5.372 18.627 0 12 0Z" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  )
}

function Anchor({ item }: { item: FooterLink }) {
  const className = cn(link, "text-neutral-600 hover:text-neutral-950 dark:text-docs-text-secondary dark:hover:text-docs-text")
  return item.external ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className}>
      {item.label}
    </a>
  ) : (
    <Link href={item.href} className={className}>
      {item.label}
    </Link>
  )
}

export function SiteFooter() {
  return (
    <footer className={cn(landingGutterClass, "w-full min-w-0")}>
      <div className="grid gap-12 pt-4 pb-16 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
        <div className="flex flex-col gap-5">
          <Link href="/" className={cn(link, "flex w-fit items-center gap-1.5")} aria-label="Componentry home">
            <ComponentryLogomark className="size-5 text-zinc-900 dark:text-white" />
            <span className="font-display text-[16px] font-semibold tracking-tight text-zinc-900 dark:text-white">
              COMPONENTRY
            </span>
          </Link>
          <p className="max-w-[300px] text-pretty text-[15px] leading-6 text-neutral-500 dark:text-docs-text-secondary">
            The component library for polished interfaces. Open source, and yours to own.
          </p>
          <div className="-ml-2 flex items-center gap-1 text-neutral-500 dark:text-docs-text-secondary">
            <a
              href={siteConfig.author.twitter}
              target="_blank"
              rel="noreferrer"
              aria-label="X"
              className={socialLink}
            >
              <XIcon className="size-4" />
            </a>
            <a
              href={siteConfig.repository}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className={socialLink}
            >
              <GitHubIcon className="size-[18px]" />
            </a>
          </div>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-12 sm:grid-cols-3 sm:gap-x-20">
          {COLUMNS.map((column) => (
            <div key={column.title} className="flex min-w-[120px] flex-col gap-5">
              <h2 className="text-[14px] font-medium text-neutral-950 dark:text-docs-text">{column.title}</h2>
              <ul className="flex flex-col gap-3.5 text-[15px]">
                {column.links.map((item) => (
                  <li key={item.label}>
                    <Anchor item={item} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <p className="pb-10 text-[14px] text-neutral-500 dark:text-docs-text-secondary">© {new Date().getFullYear()} Componentry</p>
    </footer>
  )
}
