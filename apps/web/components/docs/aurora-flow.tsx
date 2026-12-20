import { DocsPageLayout } from "@/components/docs-page-layout";
import { LiveCodeBlock } from "@/components/live-code-block";
import { AuroraFlowPlayground } from "@/components/docs/previews/aurora-flow-playground";
import { readComponentSource } from "@/lib/source-code";

const basicUsageCode = `import { AuroraFlow } from "@/components/ui/aurora-flow"

<div className="h-screen w-full">
  <AuroraFlow
    background="#0a090f"
    color1="#2e55f2"
    color2="#85e7ff"
  />
</div>`;

export async function AuroraFlowDocs() {
  const sourceCode =
    (await readComponentSource("aurora-flow")) ||
    "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Aurora Flow"
      description="A full-bleed WebGL2 aurora glow that swirls around the cursor. Two colors, one background, and a soft twist that follows the pointer."
      preview={<AuroraFlowPlayground />}
      previewCode={basicUsageCode}
      installPackageName="aurora-flow"
      installDependencies="clsx tailwind-merge"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/aurora-flow.tsx"
      usageCode={<LiveCodeBlock defaultCode={basicUsageCode} />}
      usageNote={
        <p className="text-sm leading-6 text-muted-foreground">
          The aurora fills its parent, so give the parent a height. It draws a
          glowing contour of a slowly warped field, plus a few fading echoes
          of it, at <code>resolution</code>% of the display size, so lower
          values are faster and softer. It pauses offscreen and in hidden tabs,
          and falls back to a static CSS glow without WebGL2. Light
          backgrounds switch to an ink-style blend.
        </p>
      }
      fullWidthPreview
      unstyledPreview
      props={[
        {
          name: "background",
          type: "string",
          default: '"#0a090f"',
          description:
            "Base color behind the glow. Accepts hex, rgb(), hsl() or var(--x, fallback).",
        },
        {
          name: "color1",
          type: "string",
          default: '"#2e55f2"',
          description: "Haze color, the broad wash around the light.",
        },
        {
          name: "color2",
          type: "string",
          default: '"#85e7ff"',
          description: "Highlight color, the bright core of the light.",
        },
        {
          name: "speed",
          type: "number",
          default: "50",
          description: "Animation speed from 0 to 100. 50 is normal speed.",
        },
        {
          name: "size",
          type: "number",
          default: "100",
          description: "Scale of the aurora in percent, 50 to 200.",
        },
        {
          name: "angle",
          type: "number",
          default: "0",
          description: "Rotation of the aurora in degrees, -180 to 180.",
        },
        {
          name: "hover",
          type: "number",
          default: "120",
          description:
            "Strength of the cursor swirl in percent, 0 to 200. 0 turns it off.",
        },
        {
          name: "reach",
          type: "number",
          default: "260",
          description: "Radius of the cursor swirl in px, 10 to 800.",
        },
        {
          name: "resolution",
          type: "number",
          default: "50",
          description:
            "Internal render resolution in percent, 25 to 100. Lower is faster and softer.",
        },
        {
          name: "reduceMotion",
          type: "boolean",
          default: "true",
          description:
            "Freeze the animation and swirl for visitors who prefer reduced motion.",
        },
        {
          name: "pauseOffscreen",
          type: "boolean",
          default: "true",
          description: "Stop rendering while the element is out of view.",
        },
        {
          name: "className",
          type: "string",
          description: "Additional classes for sizing and placement.",
        },
        {
          name: "style",
          type: "CSSProperties",
          description: "Additional inline styles for the root container.",
        },
      ]}
    />
  );
}
