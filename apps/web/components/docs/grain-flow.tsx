import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { GrainFlowPlayground } from "@/components/docs/previews/grain-flow-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { GrainFlow } from "@/components/ui/grain-flow"

export default function Demo() {
  return (
    <GrainFlow className="flex h-[420px] items-center justify-center" grain={0.5}>
      <h2 className="text-4xl font-semibold text-white">No signal without noise.</h2>
    </GrainFlow>
  )
}`;

export async function GrainFlowDocs() {
  const sourceCode =
    (await readComponentSource("grain-flow")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Grain Flow"
      description="A slowly turning colour wash with stepped film grain over the top."
      preview={<GrainFlowPlayground />}
      previewCode={usageCode}
      installPackageName="grain-flow"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/grain-flow.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper. Give it a height.",
        },
        {
          name: "colors",
          type: "string[]",
          description:
            "Colours blended into the slow rotating wash.",
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description:
            "Speed multiplier for the rotation.",
        },
        {
          name: "grain",
          type: "number",
          default: "0.45",
          description:
            "Film grain strength from 0 to 1.",
        },
        {
          name: "children",
          type: "ReactNode",
          description:
            "Content rendered above the wash.",
        },
      ]}
    />
  );
}
