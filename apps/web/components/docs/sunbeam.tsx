import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { SunbeamPlayground } from "@/components/docs/previews/sunbeam-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { Sunbeam } from "@/components/ui/sunbeam"

export default function Demo() {
  return (
    <Sunbeam className="flex h-[420px] items-center justify-center">
      <h2 className="text-4xl font-semibold text-white">Golden hour, on loop.</h2>
    </Sunbeam>
  )
}`;

export async function SunbeamDocs() {
  const sourceCode =
    (await readComponentSource("sunbeam")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Sunbeam"
      description="Warm shafts of light that sway and flicker across a dark scene."
      preview={<SunbeamPlayground />}
      previewCode={usageCode}
      installPackageName="sunbeam"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/sunbeam.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper. Give it a height.",
        },
        {
          name: "beams",
          type: "number",
          default: "5",
          description:
            "Number of light shafts, 1 to 12.",
        },
        {
          name: "intensity",
          type: "number",
          default: "0.6",
          description:
            "Overall brightness, 0 to 1.",
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description:
            "Drift speed multiplier.",
        },
        {
          name: "children",
          type: "ReactNode",
          description:
            "Content rendered above the light.",
        },
      ]}
    />
  );
}
