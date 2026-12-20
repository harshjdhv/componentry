import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { RollCounterPlayground } from "@/components/docs/previews/roll-counter-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { RollCounter } from "@/components/ui/roll-counter"

export default function Demo() {
  return (
    <RollCounter value={48200} prefix="$" suffix="+" className="text-5xl" />
  )
}`;

export async function RollCounterDocs() {
  const sourceCode =
    (await readComponentSource("roll-counter")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Roll Counter"
      description="Numbers that count up and settle with rolling digits, like a mechanical counter coming to rest."
      preview={<RollCounterPlayground />}
      previewCode={usageCode}
      installPackageName="roll-counter"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/roll-counter.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "value",
          type: "number",
          description:
            "Target number. Changing it rolls the digits to the new value.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper.",
        },
        {
          name: "duration",
          type: "number",
          default: "1.6",
          description:
            "Seconds the roll takes.",
        },
        {
          name: "decimals",
          type: "number",
          default: "0",
          description:
            "Decimal places to keep.",
        },
        {
          name: "prefix",
          type: "string",
          description:
            "Text placed before the number.",
        },
        {
          name: "suffix",
          type: "string",
          description:
            "Text placed after the number.",
        },
      ]}
    />
  );
}
