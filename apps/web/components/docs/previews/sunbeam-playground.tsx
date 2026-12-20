"use client";

import { useDialKit } from "dialkit";
import { Sunbeam } from "@workspace/ui/components/sunbeam";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  intensity: [0.6, 0, 1, 0.05] as [number, number, number, number],
  beams: [5, 1, 12, 1] as [number, number, number, number],
  speed: [1, 0.2, 3, 0.1] as [number, number, number, number],
};

export function SunbeamPlayground() {
  const values = useDialKit("Sunbeam", controls, { id: "sunbeam" });

  useLiveCode(`import { Sunbeam } from "@/components/ui/sunbeam"

<Sunbeam intensity={${values.intensity}} beams={${values.beams}} speed={${values.speed}} className="flex h-[420px] items-center justify-center">
  <h2 className="text-4xl font-semibold text-white">Golden hour, on loop.</h2>
</Sunbeam>`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden p-0"
    >
      <Sunbeam
        intensity={values.intensity}
        beams={values.beams}
        speed={values.speed}
        className="flex h-[420px] w-full items-center justify-center rounded-none"
      >
        <h2 className="px-6 text-center text-4xl font-semibold tracking-tight text-white md:text-5xl">
          Golden hour, on loop.
        </h2>
      </Sunbeam>
    </DocsPlayground>
  );
}
