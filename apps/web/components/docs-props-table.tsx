import { cn } from "@/lib/utils"
import { docsLine } from "@/components/docs-inset/surface"

export interface DocsPropItem {
  name: string
  type: string
  default?: string
  description: string
}

interface DocsPropsTableProps {
  props: DocsPropItem[]
  className?: string
}

const th = "px-4 py-2.5 text-[12.5px] font-medium text-zinc-500 dark:text-zinc-400"
const td = "px-4 py-3 align-top"
const mono = "font-mono text-[12.5px] leading-5"
/** One muted tone for everything but the prop name, so the name is the only thing that stands out. */
const muted = "text-zinc-600 dark:text-zinc-400"

/**
 * Props table: Prop · Type · Default · Description. A plain bordered table:
 * header row, hairline row dividers, and two text colours (name, everything
 * else). Scrolls sideways on narrow screens.
 */
export function DocsPropsTable({ props, className }: DocsPropsTableProps) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-xl border", docsLine, className)}>
      <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[22%]" />
          <col className="w-[26%]" />
          <col className="w-[14%]" />
          <col />
        </colgroup>
        <thead className="bg-zinc-50/70 dark:bg-white/[0.02]">
          <tr className={cn("border-b", docsLine)}>
            <th className={th}>Prop</th>
            <th className={th}>Type</th>
            <th className={th}>Default</th>
            <th className={th}>Description</th>
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => (
            <tr key={prop.name} className={cn("border-b last:border-b-0", docsLine)}>
              <td className={td}>
                <code className={cn(mono, "font-medium break-all text-zinc-950 dark:text-zinc-50")}>
                  {prop.name}
                </code>
              </td>
              <td className={td}>
                <code className={cn(mono, "break-words", muted)}>{prop.type}</code>
              </td>
              <td className={td}>
                {prop.default ? (
                  <code className={cn(mono, "break-words", muted)}>{prop.default}</code>
                ) : (
                  <span className={cn(mono, muted)}>—</span>
                )}
              </td>
              <td className={cn(td, "text-pretty text-[13.5px] leading-5", muted)}>{prop.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
