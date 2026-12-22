import { MotionCarousel } from "@workspace/ui/components/motion-carousel";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { MotionCarousel } from "@/components/ui/motion-carousel"

export default function Page() {
  return (
    <div className="h-[600px] w-full">
      <MotionCarousel floor={false} />
    </div>
  )
}`;

export async function MotionCarouselDocs() {
  const sourceCode =
    (await readComponentSource("motion-carousel")) ||
    "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Motion Carousel"
      description="An endless WebGL image ribbon that bows into depth, curls and colour-splits when flung, and ripples under the cursor."
      fullWidthPreview
      preview={
        <div className="h-full min-h-[600px] w-full">
          <MotionCarousel floor={false} />
        </div>
      }
      previewCode={usageCode}
      installPackageName="motion-carousel"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/motion-carousel.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "items",
          type: "MotionCarouselItem[]",
          description:
            "Images to show. Each item has a src, an optional alt and an optional href. Card widths follow each image's aspect ratio.",
        },
        {
          name: "cardHeight",
          type: "number",
          default: "0.6",
          description: "Card height as a fraction of the container height.",
        },
        {
          name: "maxCardHeight",
          type: "number",
          default: "650",
          description: "Upper limit for the card height, in pixels.",
        },
        {
          name: "gap",
          type: "number",
          default: "12",
          description: "Space between cards, in pixels.",
        },
        {
          name: "radius",
          type: "number",
          default: "20",
          description: "Card corner radius, in pixels.",
        },
        {
          name: "background",
          type: "string",
          default: '"transparent"',
          description: "Background colour behind the ribbon. Transparent sits on the host surface.",
        },
        {
          name: "floor",
          type: "boolean",
          default: "true",
          description: "Draw the perspective grid under the ribbon.",
        },
        {
          name: "floorColor",
          type: "string",
          default: '"rgba(128, 128, 128, 0.2)"',
          description: "Any CSS colour for the floor grid lines.",
        },
        {
          name: "drift",
          type: "number",
          default: "0",
          description:
            "Auto-scroll speed in pixels per second. Pauses while a card is hovered or dragged and is off under reduced motion.",
        },
        {
          name: "curve",
          type: "number",
          default: "0.2",
          description:
            "How deeply the ribbon bows away from the camera at rest. 0 keeps it flat; 1 gives a strong bow.",
        },
        {
          name: "className",
          type: "string",
          description: "Additional classes for the root element.",
        },
      ]}
    />
  );
}
