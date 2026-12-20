"use client";

import {
  MediaAccordion,
  type MediaAccordionItem,
} from "@workspace/ui/components/media-accordion";
import { DocsPlayground, useLiveCode } from "@/components/docs-playground";

const ITEMS: MediaAccordionItem[] = [
  {
    id: "coast",
    title: "Coastline",
    description: "Salt air and long, slow evenings.",
    image: "https://picsum.photos/seed/componentry-coast/900/1100",
  },
  {
    id: "market",
    title: "Market",
    description: "Colour, noise and the smell of spice.",
    image: "https://picsum.photos/seed/componentry-market/900/1100",
  },
  {
    id: "monsoon",
    title: "Monsoon",
    description: "The city washed clean for one evening.",
    image: "https://picsum.photos/seed/componentry-rain/900/1100",
  },
  {
    id: "studio",
    title: "Studio",
    description: "Where the work actually gets made.",
    image: "https://picsum.photos/seed/componentry-studio/900/1100",
  },
];

export function MediaAccordionPlayground() {
  useLiveCode(`import { MediaAccordion } from "@/components/ui/media-accordion"

const items = [
  { id: "coast", title: "Coastline", image: "/coast.jpg" },
  { id: "market", title: "Market", image: "/market.jpg" },
]

<MediaAccordion items={items} />`);

  return (
    <DocsPlayground
      controls={false}
      className="flex min-h-[460px] w-full items-center justify-center px-4 py-10"
    >
      <MediaAccordion items={ITEMS} className="max-w-[760px]" />
    </DocsPlayground>
  );
}
