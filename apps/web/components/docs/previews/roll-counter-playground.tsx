"use client";

import { useDialKit } from "dialkit";
import { RollCounter } from "@workspace/ui/components/roll-counter";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  value: [48200, 0, 250000, 100] as [number, number, number, number],
  duration: [1.6, 0.3, 4, 0.1] as [number, number, number, number],
  prefix: { type: "text" as const, default: "", placeholder: "Prefix" },
  suffix: { type: "text" as const, default: "+", placeholder: "Suffix" },
};

export function RollCounterPlayground() {
  const values = useDialKit("Roll Counter", controls, { id: "roll-counter" });
  const value = Math.round(values.value);
  const prefix = (values.prefix || "").slice(0, 4);
  const suffix = (values.suffix || "").slice(0, 6);

  useLiveCode(`import { RollCounter } from "@/components/ui/roll-counter"

<RollCounter value={${value}} prefix="${prefix}" suffix="${suffix}" className="text-6xl font-semibold" />`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[420px] items-center justify-center overflow-hidden px-8 py-16"
    >
      <RollCounter
        value={value}
        duration={values.duration}
        prefix={prefix || undefined}
        suffix={suffix || undefined}
        className="text-5xl font-semibold tracking-tight md:text-6xl"
      />
    </DocsPlayground>
  );
}
