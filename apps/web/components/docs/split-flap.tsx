import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { SplitFlapPlayground } from "@/components/docs/previews/split-flap-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { SplitFlap } from "@/components/ui/split-flap"

export default function Demo() {
  return <SplitFlap text="GATE 24 MUMBAI" className="text-4xl" />
}`;

export async function SplitFlapDocs() {
  const sourceCode =
    (await readComponentSource("split-flap")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Split Flap"
      description="A mechanical split-flap board for text. Each character rolls through a few glyphs and lands on its target, staggered across the line."
      preview={<SplitFlapPlayground />}
      previewCode={usageCode}
      installPackageName="split-flap"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/split-flap.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "text",
          type: "string",
          description:
            "The line shown on the board. Changing it flips the tiles to the new characters. Spaces are kept as gaps.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the board. Set the font size here; the tiles scale from it.",
        },
        {
          name: "tileClassName",
          type: "string",
          description: "Additional CSS classes applied to every character tile.",
        },
        {
          name: "interval",
          type: "number",
          default: "55",
          description:
            "Milliseconds a tile waits between flips while it settles.",
        },
        {
          name: "stagger",
          type: "number",
          default: "26",
          description: "Extra milliseconds of delay per tile, left to right.",
        },
        {
          name: "glyphs",
          type: "string",
          default: '"A-Z0-9"',
          description: "Characters a tile cycles through before it lands.",
        },
      ]}
    />
  );
}
