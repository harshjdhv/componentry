import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { MediaAccordionPlayground } from "@/components/docs/previews/media-accordion-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { MediaAccordion } from "@/components/ui/media-accordion"

const items = [
  { id: "coast", title: "Coastline", image: "/coast.jpg" },
  { id: "market", title: "Market", image: "/market.jpg" },
]

export default function Demo() {
  return <MediaAccordion items={items} />
}`;

export async function MediaAccordionDocs() {
  const sourceCode =
    (await readComponentSource("media-accordion")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Media Accordion"
      description="A row of image panels that open on hover or focus to reveal their caption."
      preview={<MediaAccordionPlayground />}
      previewCode={usageCode}
      installPackageName="media-accordion"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/media-accordion.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "items",
          type: "MediaAccordionItem[]",
          description:
            "Panels shown from left to right.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper.",
        },
        {
          name: "defaultIndex",
          type: "number",
          default: "0",
          description:
            "Index of the panel open on first render.",
        },
      ]}
    />
  );
}
