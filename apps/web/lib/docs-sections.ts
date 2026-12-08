import { components, getFeaturedComponents, type ComponentCategory } from "@/registry"
import { componentGuides } from "@/lib/component-guides"

export interface DocsTocItem {
  id: string
  title: string
  /** 2 for a section, 3 for a subsection (indented). */
  depth: number
}

/** Same id the <Section> component derives from its title. */
const sectionId = (title: string) => title.toLowerCase().replace(/\s+/g, "-")

/** Same id ComponentGuidance derives for a titled tip. */
const guideSectionId = (title: string) =>
  `guide-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`

const section = (title: string): DocsTocItem => ({ id: sectionId(title), title, depth: 2 })
const subsection = (title: string): DocsTocItem => ({ id: guideSectionId(title), title, depth: 3 })

/** Pages whose outline is hand-written JSX rather than derived from a registry. */
const staticSections: Record<string, DocsTocItem[]> = {
  "/docs/introduction": [
    section("What is Componentry?"),
    section("Installation"),
    section("Use it with AI"),
  ],
  "/docs/mcp": [section("Set up MCP"), section("Add the registry"), section("Usage")],
}

const categoryOrder: ComponentCategory[] = [
  "Text Animations",
  "Components",
  "Hero Backgrounds",
  "Visual Effects",
]

function catalogSections(): DocsTocItem[] {
  const items: DocsTocItem[] = []
  if (getFeaturedComponents().length > 0) {
    items.push({ id: "featured", title: "Featured", depth: 2 })
  }
  for (const category of categoryOrder) {
    const hasItems = Object.values(components).some((component) => component.category === category)
    if (hasItems) {
      items.push({
        id: category.toLowerCase().replace(/\s+/g, "-"),
        title: category,
        depth: 2,
      })
    }
  }
  return items
}

/** Mirrors the sections DocsInsetLayout renders for a component page. */
function componentSections(slug: string): DocsTocItem[] {
  if (!components[slug]) return []

  const items = [section("Preview"), section("Installation"), section("API Reference")]

  const guide = componentGuides[slug]
  if (guide) {
    const heading =
      guide.heading ?? (guide.tone === "credit" ? "Inspired by" : "Working with this component")
    items.push(section(heading))

    if (guide.tone !== "credit") {
      for (const tip of guide.sections) {
        if (tip.title) items.push(subsection(tip.title))
      }
    }
  }

  items.push(section("Related components"))
  return items
}

/**
 * The outline for a docs route, known without reading the DOM. Used for the
 * first render so the rail is server-rendered at its final height and the
 * sponsors card never jumps when the page hydrates.
 */
export function getInitialTocItems(pathname: string | null): DocsTocItem[] {
  if (!pathname) return []

  const fixed = staticSections[pathname]
  if (fixed) return fixed

  if (pathname === "/docs/components") return catalogSections()

  const match = pathname.match(/^\/docs\/components\/([^/]+)\/?$/)
  if (match?.[1]) return componentSections(decodeURIComponent(match[1]))

  return []
}
