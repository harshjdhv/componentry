import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { PixelLoaderPlayground } from "@/components/docs/previews/pixel-loader-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { PixelLoader } from "@/components/ui/pixel-loader"

export default function Demo() {
  return <PixelLoader size={5} text="Loading assets" />
}`;

export async function PixelLoaderDocs() {
  const sourceCode =
    (await readComponentSource("pixel-loader")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Pixel Loader"
      description="A square grid of tiles pulsing in a diagonal wave."
      preview={<PixelLoaderPlayground />}
      previewCode={usageCode}
      installPackageName="pixel-loader"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/pixel-loader.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "label",
          type: "string",
          default: "\"Loading\"",
          description:
            "Accessible label announced to screen readers.",
        },
        {
          name: "size",
          type: "number",
          default: "5",
          description:
            "Tiles per row and column, 2 to 8.",
        },
        {
          name: "text",
          type: "string",
          description:
            "Optional text rendered under the grid.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper.",
        },
      ]}
    />
  );
}
