"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { previewMedia } from "@/components/landing/preview-media";
import { components, type ComponentMetadata } from "@/registry";

/*
 * The hero's install pill and the hand of cards share one "current component".
 * Hovering a card selects it; the pill's auto-cycle advances it while nobody
 * is interacting with the stage.
 */

const SLUGS = [
  "ripple-transition",
  "newsletter-bookshelf",
  "heatmap-logo",
  "liquid-glass-carousel",
  "animated-gradient",
];

/** The dealt hand. Both the stage and the install pill index into this list. */
export const hand = SLUGS.map((slug) => components[slug])
  .filter((c): c is ComponentMetadata => Boolean(c))
  .map((component) => ({ component, media: previewMedia(component)! }))
  .filter((item) => item.media);

type FeaturedState = {
  active: number;
  setActive: (index: number) => void;
  /** True while the pointer or focus is on the card stage. */
  stageHeld: boolean;
  setStageHeld: (held: boolean) => void;
};

const FeaturedContext = createContext<FeaturedState | null>(null);

export function FeaturedProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(Math.floor(hand.length / 2));
  const [stageHeld, setStageHeld] = useState(false);
  return (
    <FeaturedContext.Provider value={{ active, setActive, stageHeld, setStageHeld }}>
      {children}
    </FeaturedContext.Provider>
  );
}

export function useFeatured() {
  const value = useContext(FeaturedContext);
  if (!value) throw new Error("useFeatured must be used inside <FeaturedProvider>");
  return value;
}
