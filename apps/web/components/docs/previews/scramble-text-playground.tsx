"use client";

import { useDialKit } from "dialkit";
import { ScrambleText } from "@workspace/ui/components/scramble-text";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  text: {
    type: "text" as const,
    default: "DECODE THE SIGNAL",
    placeholder: "Text to decode",
  },
  duration: [1100, 400, 3000, 50] as [number, number, number, number],
};

export function ScrambleTextPlayground() {
  const values = useDialKit("Scramble Text", controls, { id: "scramble-text" });
  const text = (values.text || "").slice(0, 32) || "DECODE THE SIGNAL";

  useLiveCode(`import { ScrambleText } from "@/components/ui/scramble-text"

<ScrambleText text="${text}" duration={${values.duration}} className="text-4xl font-semibold" />`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[420px] items-center justify-center overflow-hidden px-8 py-16"
    >
      <ScrambleText
        text={text}
        duration={values.duration}
        className="text-3xl font-semibold tracking-tight md:text-5xl"
      />
    </DocsPlayground>
  );
}
