"use client";

import { useDialKit } from "dialkit";
import { PixelLoader } from "@workspace/ui/components/pixel-loader";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const controls = {
  size: [5, 2, 8, 1] as [number, number, number, number],
  text: {
    type: "text" as const,
    default: "Loading assets",
    placeholder: "Caption under the grid",
  },
};

export function PixelLoaderPlayground() {
  const values = useDialKit("Pixel Loader", controls, { id: "pixel-loader" });
  const label = (values.text || "").slice(0, 28) || "Loading";

  useLiveCode(`import { PixelLoader } from "@/components/ui/pixel-loader"

<PixelLoader size={${values.size}} text="${label}" />`);

  return (
    <DocsPlayground
      label="Customize"
      minWidth={280}
      className="flex min-h-[420px] items-center justify-center overflow-hidden px-8 py-16"
    >
      <PixelLoader
        size={values.size}
        label={label}
        text={label}
        className="text-foreground"
      />
    </DocsPlayground>
  );
}
