"use client";

import { useDialKit } from "dialkit";
import { TiltPolaroid } from "@workspace/ui/components/tilt-polaroid";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const CARDS = [
  { image: "https://picsum.photos/seed/componentry-coast/640/640", caption: "Marine Drive" },
  { image: "https://picsum.photos/seed/componentry-rain/640/640", caption: "Monsoon" },
  { image: "https://picsum.photos/seed/componentry-street/640/640", caption: "Bandra" },
];

const controls = {
  maxTilt: [12, 0, 24, 1] as [number, number, number, number],
};

export function TiltPolaroidPlayground() {
  const values = useDialKit("Tilt Polaroid", controls, { id: "tilt-polaroid" });

  useLiveCode(`import { TiltPolaroid } from "@/components/ui/tilt-polaroid"

<TiltPolaroid image="/photo.jpg" caption="Marine Drive" maxTilt={${values.maxTilt}} />`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[420px] items-center justify-center overflow-hidden px-6 py-16"
    >
      <div className="flex flex-wrap items-center justify-center gap-6">
        {CARDS.map((card) => (
          <TiltPolaroid
            key={card.image}
            image={card.image}
            alt={card.caption}
            caption={card.caption}
            maxTilt={values.maxTilt}
          />
        ))}
      </div>
    </DocsPlayground>
  );
}
