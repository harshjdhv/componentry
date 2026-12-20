"use client";

import { useDialKit } from "dialkit";
import { GrainFlow } from "@workspace/ui/components/grain-flow";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  speed: [1, 0.2, 3, 0.1] as [number, number, number, number],
  grain: [0.45, 0, 1, 0.05] as [number, number, number, number],
};

export function GrainFlowPlayground() {
  const values = useDialKit("Grain Flow", controls, { id: "grain-flow" });

  useLiveCode(`import { GrainFlow } from "@/components/ui/grain-flow"

<GrainFlow speed={${values.speed}} grain={${values.grain}} className="flex h-[420px] items-center justify-center">
  <h2 className="text-4xl font-semibold text-white">No signal without noise.</h2>
</GrainFlow>`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden p-0"
    >
      <GrainFlow
        speed={values.speed}
        grain={values.grain}
        className="flex h-[420px] w-full items-center justify-center rounded-none"
      >
        <h2 className="px-6 text-center text-4xl font-semibold tracking-tight text-white md:text-5xl">
          No signal without noise.
        </h2>
      </GrainFlow>
    </DocsPlayground>
  );
}
