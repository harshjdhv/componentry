import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { TiltPolaroidPlayground } from "@/components/docs/previews/tilt-polaroid-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { TiltPolaroid } from "@/components/ui/tilt-polaroid"

export default function Demo() {
  return <TiltPolaroid image="/photo.jpg" caption="Marine Drive" />
}`;

export async function TiltPolaroidDocs() {
  const sourceCode =
    (await readComponentSource("tilt-polaroid")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Tilt Polaroid"
      description="A polaroid-style photo card that tilts toward the pointer with a shifting glare."
      preview={<TiltPolaroidPlayground />}
      previewCode={usageCode}
      installPackageName="tilt-polaroid"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/tilt-polaroid.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "image",
          type: "string",
          description:
            "Image URL shown in the photo window.",
        },
        {
          name: "alt",
          type: "string",
          default: "\"\"",
          description:
            "Alt text for the image.",
        },
        {
          name: "caption",
          type: "string",
          description:
            "Caption written under the photo.",
        },
        {
          name: "maxTilt",
          type: "number",
          default: "12",
          description:
            "Maximum tilt in degrees on each axis.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the card.",
        },
      ]}
    />
  );
}
