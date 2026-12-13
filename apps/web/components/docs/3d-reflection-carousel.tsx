import { DocsPageLayout } from "@/components/docs-page-layout";
import {
  ThreeDReflectionCarouselPreview,
  reflectionCarouselItems as items,
} from "@/components/docs/previews/3d-reflection-carousel-preview";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `"use client"

import {
  ReflectionCarousel,
  type ReflectionCarouselItem,
} from "@/components/ui/3d-reflection-carousel"

const items: ReflectionCarouselItem[] = [
  {
    src: "/images/gallery/frame-01.jpg",
    video: "/videos/gallery/frame-01.mp4",
    alt: "Flowers in bloom",
    title: "Prism / Bloom",
  },
  {
    src: "/images/gallery/frame-02.jpg",
    video: "/videos/gallery/frame-02.mp4",
    alt: "Red light trails",
    title: "Red / Echo",
  },
]

export default function Gallery() {
  return (
    <div className="h-[640px] w-full bg-black">
      <ReflectionCarousel
        items={items}
        theme="dark"
        ariaLabel="Editorial gallery"
      />
    </div>
  );
}`;

export async function ThreeDReflectionCarouselDocs() {
  const sourceCode =
    (await readComponentSource("3d-reflection-carousel")) ||
    "// Unable to load source code";

  return (
    <DocsPageLayout
      title="3D Reflection Carousel"
      description="A curved gallery of images and looping videos reflected in water. Drag to rotate, hover to reveal the media, or click a panel to bring it forward."
      fullWidthPreview
      preview={<ThreeDReflectionCarouselPreview items={items} />}
      previewCode={usageCode}
      installPackageName="3d-reflection-carousel"
      installDependencies="three clsx tailwind-merge"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/3d-reflection-carousel.tsx"
      usageCode={usageCode}
      usageNote={
        <p className="text-sm leading-6 text-muted-foreground">
          Give the wrapper a height and supply your own images and optional
          muted video loops. Use same-origin files or a host that allows CORS.
          The preview uses loops from{" "}
          <a
            className="underline"
            href="https://www.pexels.com/@googledeepmind/"
          >
            Google DeepMind on Pexels
          </a>
          . Reduced motion keeps the stills and disables automatic rotation.
        </p>
      }
      props={[
        {
          name: "items",
          type: "ReflectionCarouselItem[]",
          description:
            "Each panel needs an image src and alt text. Add a title, video URL, subtitle or href as needed. Use a slash to split the title over two lines.",
        },
        {
          name: "initialSlide",
          type: "number",
          default: "0",
          description: "Panel that starts at the front of the ring.",
        },
        {
          name: "theme",
          type: '"light" | "dark" | "system"',
          default: '"system"',
          description:
            "Follow the surrounding page theme, or force a colour scheme.",
        },
        {
          name: "autoRotate",
          type: "boolean",
          default: "true",
          description: "Rotate the ring while idle.",
        },
        {
          name: "autoRotateSpeed",
          type: "number",
          default: "0.14",
          description: "Idle rotation speed in panels per second.",
        },
        {
          name: "playVideos",
          type: "boolean",
          default: "true",
          description:
            "Play visible video loops. Set to false to show the still images.",
        },
        {
          name: "pauseOnHover",
          type: "boolean",
          default: "true",
          description: "Pause idle rotation while a panel is hovered.",
        },
        {
          name: "dragRotation",
          type: "boolean",
          default: "true",
          description: "Allow the ring to be dragged with a pointer.",
        },
        {
          name: "wheelRotation",
          type: "boolean",
          default: "true",
          description:
            "Convert wheel or trackpad input into rotation while the cursor is over the stage.",
        },
        {
          name: "keyboardNavigation",
          type: "boolean",
          default: "true",
          description:
            "Use the arrow keys to step, Home or End to jump, and Enter to open the centered link.",
        },
        {
          name: "reflection",
          type: "boolean",
          default: "true",
          description:
            "Mirror the panels below the ring. Moving across the reflection leaves ripples that spread and fade.",
        },
        {
          name: "reflectionStrength",
          type: "number",
          default: "0.8",
          description: "Opacity of the reflection, between 0 and 1.",
        },
        {
          name: "lens",
          type: "boolean",
          default: "true",
          description:
            "Show a glass lens that follows the pointer over each panel.",
        },
        {
          name: "titleSize",
          type: "number",
          default: "0.145",
          description: "Panel title size as a fraction of the panel height.",
        },
        {
          name: "titleFont",
          type: "string",
          default: "inherited",
          description:
            "CSS font-family for the titles. Titles redraw once the font has loaded.",
        },
        {
          name: "panelHeight",
          type: "number",
          default: "1.12",
          description: "Panel height in world units.",
        },
        {
          name: "viewOffset",
          type: "number",
          default: "0.28",
          description: "Camera height above the ring centre.",
        },
        {
          name: "backgroundColor",
          type: "string",
          default: "Theme colour",
          description:
            "Backdrop shown through the transparent canvas. Defaults to black in dark mode and white in light mode.",
        },
        {
          name: "ariaLabel",
          type: "string",
          default: '"3D reflection carousel"',
          description: "Accessible name for the carousel region.",
        },
        {
          name: "interactive",
          type: "boolean",
          default: "true",
          description:
            "Enable pointer, wheel, and keyboard interaction. Disable for decorative cards.",
        },
        {
          name: "className",
          type: "string",
          description: "Additional classes for the stage.",
        },
      ]}
    />
  );
}
