import React from "react";
import { DocsPageLayout } from "@/components/docs-page-layout";
import { NeonMeshPlayground } from "@/components/docs/previews/neon-mesh-playground";
import { readComponentSource } from "@/lib/source-code";

const usageCode = `import { NeonMesh } from "@/components/ui/neon-mesh"

export default function Demo() {
  return (
    <NeonMesh className="flex h-[420px] items-center justify-center">
      <h2 className="text-4xl font-semibold text-white">Built for the dark.</h2>
    </NeonMesh>
  )
}`;

export async function NeonMeshDocs() {
  const sourceCode =
    (await readComponentSource("neon-mesh")) || "// Unable to load source code";

  return (
    <DocsPageLayout
      title="Neon Mesh"
      description="A drifting mesh of blurred neon colour blobs behind your content."
      preview={<NeonMeshPlayground />}
      previewCode={usageCode}
      installPackageName="neon-mesh"
      installDependencies="framer-motion"
      installSourceCode={sourceCode}
      installSourceFilename="components/ui/neon-mesh.tsx"
      usageCode={usageCode}
      props={[
        {
          name: "className",
          type: "string",
          description:
            "Additional CSS classes for the wrapper. Give it a height.",
        },
        {
          name: "colors",
          type: "string[]",
          description:
            "Colours of the drifting light blobs.",
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description:
            "Speed multiplier for the drift.",
        },
        {
          name: "children",
          type: "ReactNode",
          description:
            "Content rendered above the mesh.",
        },
      ]}
    />
  );
}
