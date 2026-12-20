"use client";

import { useDialKit } from "dialkit";
import { HoverTrail } from "@workspace/ui/components/hover-trail";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  size: [26, 8, 64, 2] as [number, number, number, number],
  length: [16, 4, 40, 1] as [number, number, number, number],
};

export function HoverTrailPlayground() {
  const values = useDialKit("Hover Trail", controls, { id: "hover-trail" });

  useLiveCode(`import { HoverTrail } from "@/components/ui/hover-trail"

<HoverTrail size={${values.size}} length={${values.length}} className="flex h-80 w-full items-center justify-center">
  <p className="text-2xl text-muted-foreground">Move your cursor</p>
</HoverTrail>`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="relative flex min-h-[420px] w-full items-center justify-center overflow-hidden p-0"
    >
      <HoverTrail
        size={values.size}
        length={values.length}
        className="flex h-[420px] w-full items-center justify-center rounded-none bg-muted/40"
      >
        <p className="pointer-events-none select-none text-center text-2xl font-medium text-muted-foreground">
          Move your cursor
        </p>
      </HoverTrail>
    </DocsPlayground>
  );
}
