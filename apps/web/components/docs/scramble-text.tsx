import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { ScrambleTextPlayground } from "@/components/docs/previews/scramble-text-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { ScrambleText } from "@/components/ui/scramble-text"

export default function Demo() {
  return (
    <ScrambleText
      text="Decode the signal"
      className="text-4xl font-semibold"
    />
  )
}`;

export async function ScrambleTextDocs() {
  const sourceCode =
    (await readComponentSource("scramble-text")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Scramble Text"
      description="Text that decodes itself from a stream of random glyphs, landing letter by letter on the final line."
      preview={<ScrambleTextPlayground />}
      previewCode={usageCode}
      installPackageName="scramble-text"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/scramble-text.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "text",
          type: "string",
          description:
            "Final text the line decodes to. Changing it replays the decode.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the text element.",
        },
        {
          name: "glyphs",
          type: "string",
          default: "\"A-Z0-9#$%&@!?\"",
          description:
            "Characters used while a letter is still scrambled.",
        },
        {
          name: "duration",
          type: "number",
          default: "900",
          description:
            "Total decode time in milliseconds.",
        },
        {
          name: "delay",
          type: "number",
          default: "0",
          description:
            "Milliseconds before the decode starts.",
        },
        {
          name: "frameRate",
          type: "number",
          default: "55",
          description:
            "Milliseconds a scrambled letter waits before drawing a new glyph.",
        },
      ]}
    />
  );
}
