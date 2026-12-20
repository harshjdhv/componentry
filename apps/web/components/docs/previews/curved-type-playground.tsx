"use client";

import { useDialKit } from "dialkit";
import { CurvedType } from "@workspace/ui/components/curved-type";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  text: {
    type: "text" as const,
    default: "ON THE ARC OF A CIRCLE",
    placeholder: "Text to bend",
  },
  curve: [95, 20, 180, 5] as [number, number, number, number],
  spacing: [0.68, 0.5, 0.95, 0.01] as [number, number, number, number],
};

export function CurvedTypePlayground() {
  const values = useDialKit("Curved Type", controls, { id: "curved-type" });
  const text = (values.text || "").slice(0, 34) || "ON THE ARC OF A CIRCLE";

  useLiveCode(`import { CurvedType } from "@/components/ui/curved-type"

<CurvedType text="${text}" curve={${values.curve}} spacing={${values.spacing}} className="text-4xl font-semibold" />`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[420px] items-center justify-center overflow-hidden px-8 py-16"
    >
      <CurvedType
        text={text}
        curve={values.curve}
        spacing={values.spacing}
        className="text-4xl font-semibold tracking-tight md:text-5xl"
      />
    </DocsPlayground>
  );
}
