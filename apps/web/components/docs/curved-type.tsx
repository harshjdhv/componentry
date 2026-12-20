import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { CurvedTypePlayground } from "@/components/docs/previews/curved-type-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { CurvedType } from "@/components/ui/curved-type"

export default function Demo() {
  return <CurvedType text="On the arc of a circle" curve={95} className="text-5xl" />
}`;

export async function CurvedTypeDocs() {
  const sourceCode =
    (await readComponentSource("curved-type")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Curved Type"
      description="Text set on a true circular arc, each character rotated to follow the curve."
      preview={<CurvedTypePlayground />}
      previewCode={usageCode}
      installPackageName="curved-type"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/curved-type.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "text",
          type: "string",
          description:
            "Text to bend along the arc.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper; set the font size here.",
        },
        {
          name: "curve",
          type: "number",
          default: "90",
          description:
            "Total angle the line spans, in degrees.",
        },
        {
          name: "direction",
          type: "\"rise\" | \"dip\"",
          default: "\"rise\"",
          description:
            "Which way the line bends.",
        },
        {
          name: "spacing",
          type: "number",
          default: "0.68",
          description:
            "Distance between character centres, in em.",
        },
      ]}
    />
  );
}
