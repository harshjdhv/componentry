import { cn } from "@/lib/utils"
import { docsLine, docsPanel, docsShell } from "@/components/docs-inset/surface"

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

const th = "px-4 pt-2 pb-2.5 text-[12.5px] font-medium text-zinc-500 dark:text-docs-text-muted"
const td = "px-4 py-3 align-top"
const mono = "font-mono text-[12.5px] leading-5"
/** One muted tone for everything but the prop name, so the name is the only thing that stands out. */
const muted = "text-zinc-600 dark:text-docs-text-secondary"

/** Shared column widths so the header (in the shell) and body (in the panel) line up. */
function Cols() {
  return (
    <colgroup>
      <col className="w-[22%]" />
      <col className="w-[26%]" />
      <col className="w-[14%]" />
      <col />
    </colgroup>
  )
}

/**
 * Props table: Prop · Type · Default · Description. Same build as the install
 * command: column headings sit in the outer shell, rows in the inner panel.
 * Two text tones (name, everything else). Scrolls sideways on narrow screens.
 */
export function DocsPropsTable({ props, className }: DocsPropsTableProps) {
  return (
    <div className={cn(docsShell, "w-full overflow-x-auto", className)}>
      <div className="min-w-[640px]">
        <table className="w-full table-fixed border-collapse text-left">
          <Cols />
          <thead>
            <tr>
              <th className={th}>Prop</th>
              <th className={th}>Type</th>
              <th className={th}>Default</th>
              <th className={th}>Description</th>
            </tr>
          </thead>
        </table>

        <div className={docsPanel}>
          <table className="w-full table-fixed border-collapse text-left">
            <Cols />
            <tbody>
              {props.map((prop) => (
                <tr key={prop.name} className={cn("border-b last:border-b-0", docsLine)}>
                  <td className={td}>
                    <code className={cn(mono, "font-medium break-all text-zinc-950 dark:text-docs-text")}>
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
      </div>
    </div>
  )
}
