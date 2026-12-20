"use client";

import { useDialKit } from "dialkit";
import { SplitFlap } from "@workspace/ui/components/split-flap";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  text: {
    type: "text" as const,
    default: "GATE 24 MUMBAI",
    placeholder: "Type a line",
  },
  interval: [55, 25, 120, 5] as [number, number, number, number],
  stagger: [26, 0, 90, 2] as [number, number, number, number],
};

function generateCode(text: string, interval: number, stagger: number) {
  return `import { SplitFlap } from "@/components/ui/split-flap"

<SplitFlap
  text="${text}"
  interval={${interval}}
  stagger={${stagger}}
  className="text-4xl"
/>`;
}

export function SplitFlapPlayground() {
  const values = useDialKit("Split Flap", controls, { id: "split-flap" });
  const text = (values.text || "").slice(0, 24).trim() || "GATE 24 MUMBAI";

  useLiveCode(generateCode(text, values.interval, values.stagger));

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[440px] items-center justify-center overflow-hidden px-8 py-16"
    >
      <SplitFlap
        text={text}
        interval={values.interval}
        stagger={values.stagger}
        className="text-4xl text-foreground"
      />
    </DocsPlayground>
  );
}
