"use client";

import { useDialKit } from "dialkit";
import { NeonMesh } from "@workspace/ui/components/neon-mesh";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  speed: [1, 0.2, 3, 0.1] as [number, number, number, number],
};

export function NeonMeshPlayground() {
  const values = useDialKit("Neon Mesh", controls, { id: "neon-mesh" });

  useLiveCode(`import { NeonMesh } from "@/components/ui/neon-mesh"

<NeonMesh speed={${values.speed}} className="flex h-[420px] items-center justify-center">
  <h2 className="text-4xl font-semibold text-white">Built for the dark.</h2>
</NeonMesh>`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden p-0"
    >
      <NeonMesh
        speed={values.speed}
        className="flex h-[420px] w-full items-center justify-center rounded-none"
      >
        <h2 className="px-6 text-center text-4xl font-semibold tracking-tight text-white md:text-5xl">
          Built for the dark.
        </h2>
      </NeonMesh>
    </DocsPlayground>
  );
}
