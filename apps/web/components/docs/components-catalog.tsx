"use client"

import { components, getFeaturedComponents, type ComponentCategory } from "@/registry"
import { ComponentCard } from "@/components/docs/component-card"

const categoryOrder: ComponentCategory[] = [
  "Text Animations",
  "Components",
  "Hero Backgrounds",
  "Visual Effects",
]

/** "[7]" after a section title: brackets a step dimmer than the number. Counted from the registry, so it never goes stale. */
function SectionCount({ count }: { count: number }) {
  return (
    <span className="font-normal tabular-nums text-zinc-400 dark:text-docs-text-muted">
      <span className="text-zinc-300 dark:text-zinc-600">[</span>
      {count}
      <span className="text-zinc-300 dark:text-zinc-600">]</span>
    </span>
  )
}

/** Every component, grouped by category, with a featured strip on top. Rendered at /docs/components. */
export function ComponentsCatalog() {
  const allComponents = Object.values(components)
  const featured = getFeaturedComponents()
  const grouped = categoryOrder
    .map(cat => ({
      category: cat,
      items: allComponents.filter(c => c.category === cat),
    }))
    .filter(g => g.items.length > 0)

  return (
        <div className="w-full text-zinc-900 dark:text-docs-text">

        {/* ── Hero ── */}
        <header className="mb-12">
          <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.035em] text-zinc-900 sm:text-[32px] dark:text-docs-text">
            Components
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-[15.5px] leading-7 text-zinc-500 dark:text-docs-text-secondary">
            Animated React components to copy into your project and make your own. Hover a card to see it move.
          </p>
        </header>

        {/* No right rail here: three across from 1280px, four from 1720px (rem so they sort after sm:). */}
        {/* ── Featured (video previews only) ── */}
        {featured.length > 0 && (
          <section id="featured" data-section-title="Featured" className="mb-20 scroll-mt-24">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="text-[20px] font-medium leading-7 tracking-[-0.02em] text-zinc-900 dark:text-docs-text">
                Featured <SectionCount count={featured.length} />
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[107.5rem]:grid-cols-4">
              {featured.map((component, i) => (
                <ComponentCard
                  key={component.slug}
                  component={component}
                  index={i}
                  videoOnly={Boolean(component.previewVideo)}
                />
              ))}
            </div>
          </section>
        )}

        {/* ── Categories ── */}
        <div className="space-y-20">
          {grouped.map(({ category, items }) => {
            return (
              <section key={category} id={category.toLowerCase().replace(/\s+/g, '-')} data-section-title={category} className="scroll-mt-24">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <h2 className="text-[20px] font-medium leading-7 tracking-[-0.02em] text-zinc-900 dark:text-docs-text">
                    {category} <SectionCount count={items.length} />
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[107.5rem]:grid-cols-4">
                  {items.map((component, i) => (
                    <ComponentCard
                      key={component.slug}
                      component={component}
                      index={i}
                    />
                  ))}
                </div>
              </section>
            )
          })}
        </div>


        </div>
  )
}
