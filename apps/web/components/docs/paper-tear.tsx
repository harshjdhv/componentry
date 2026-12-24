import { PaperTear } from "@workspace/ui/components/paper-tear";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { PaperTear } from "@/components/ui/paper-tear"

export default function Hero() {
  return (
    <div className="h-screen w-full">
      <PaperTear />
    </div>
  )
}`;

export async function PaperTearDocs() {
  const sourceCode =
    (await readComponentSource("paper-tear")) ||
    "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Paper Tear"
      description="A hero image that rips open under the cursor to show another picture behind it, then heals."
      fullWidthPreview
      unstyledPreview
      preview={<PaperTear className="min-h-0" />}
      previewCode={usageCode}
      installPackageName="paper-tear"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/paper-tear.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "cover",
          type: "string",
          description:
            "Image on top, the one that tears. The default photos load from Unsplash, so use your own in production. Images from another domain need CORS headers.",
        },
        {
          name: "reveal",
          type: "string",
          description: "Image behind the paper.",
        },
        {
          name: "revealFocus",
          type: "[number, number]",
          default: "[0.445, 0.48]",
          description:
            "Point of the reveal image, from 0 to 1, that sits in the permanent hole.",
        },
        {
          name: "revealZoom",
          type: "number",
          default: "1",
          description:
            "Zoom of the reveal image. 1 is the smallest size that still fills the frame.",
        },
        {
          name: "coverTone",
          type: "[string, string, string] | null",
          default: '["#0072cf", "#6f9fd8", "#e2e3c6"]',
          description:
            "Hex colours for the cover's shadows, middle tones and highlights. Null keeps the original colours.",
        },
        {
          name: "revealTone",
          type: "[string, string, string] | null",
          default: '["#020a45", "#3a7bdc", "#cfe8ff"]',
          description: "Same as coverTone, for the reveal image.",
        },
        {
          name: "paperColor",
          type: "string",
          default: '"#fcfcfc"',
          description: "Hex colour of the torn edge.",
        },
        {
          name: "holePosition",
          type: "[number, number]",
          default: "[0.5, 0.5]",
          description: "Centre of the permanent hole, from 0 to 1.",
        },
        {
          name: "holeSize",
          type: "number",
          default: "0.21",
          description:
            "Hole radius as a fraction of the shorter side. 0 removes the hole.",
        },
        {
          name: "brushSize",
          type: "number",
          default: "130",
          description:
            "Width of the pointer's tear, in pixels. Narrow frames scale it down.",
        },
        {
          name: "healTime",
          type: "number",
          default: "2",
          description: "Seconds until a fresh tear has closed.",
        },
        {
          name: "handCursor",
          type: "boolean",
          default: "true",
          description:
            "Use a marble hand, coloured like the reveal image, as the mouse pointer. Links and controls on top keep their normal pointer.",
        },
        {
          name: "label",
          type: "string",
          description:
            "Describes the artwork to screen readers. Leave it out when decorative.",
        },
        {
          name: "children",
          type: "ReactNode",
          description: "Content on top of the artwork.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Additional classes for the root element. It fills its parent, so give one of them a height.",
        },
      ]}
    />
  );
}
