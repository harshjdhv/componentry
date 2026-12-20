import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { HoverTrailPlayground } from "@/components/docs/previews/hover-trail-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { HoverTrail } from "@/components/ui/hover-trail"

export default function Demo() {
  return (
    <HoverTrail className="flex h-80 w-full items-center justify-center">
      <p className="text-2xl text-muted-foreground">Move your cursor</p>
    </HoverTrail>
  )
}`;

export async function HoverTrailDocs() {
  const sourceCode =
    (await readComponentSource("hover-trail")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Hover Trail"
      description="Fading dots that trail behind the pointer inside any container."
      preview={<HoverTrailPlayground />}
      previewCode={usageCode}
      installPackageName="hover-trail"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/hover-trail.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper. Give it a height.",
        },
        {
          name: "children",
          type: "ReactNode",
          description:
            "Content rendered inside the interactive area.",
        },
        {
          name: "color",
          type: "string",
          description:
            "Colour of each fading dot. Defaults to the text colour.",
        },
        {
          name: "length",
          type: "number",
          default: "16",
          description:
            "Maximum number of dots kept on the trail.",
        },
        {
          name: "size",
          type: "number",
          default: "26",
          description:
            "Diameter of a dot in pixels.",
        },
        {
          name: "life",
          type: "number",
          default: "650",
          description:
            "How long a dot takes to fade, in milliseconds.",
        },
      ]}
    />
  );
}
