import type React from "react";

// Dynamic import map - components are only loaded when needed
// This is a CRITICAL performance optimization that reduces initial bundle size
// by ~80% since we only import the component being viewed.
const docsImportMap: Record<
  string,
  () => Promise<
    | { default: React.ComponentType<Record<string, unknown>> }
    | { [key: string]: React.ComponentType<Record<string, unknown>> }
  >
> = {
  "3d-reflection-carousel": () =>
    import("@/components/docs/3d-reflection-carousel").then((m) => ({
      default: m.ThreeDReflectionCarouselDocs,
    })),
  "heatmap-logo": () =>
    import("@/components/docs/heatmap-logo").then((m) => ({
      default: m.HeatmapLogoDocs,
    })),
  "lens-clock": () =>
    import("@/components/docs/lens-clock").then((m) => ({
      default: m.LensClockDocs,
    })),
  "annotated-text": () =>
    import("@/components/docs/annotated-text").then((m) => ({
      default: m.AnnotatedTextDocs,
    })),
  "ascii-effect": () =>
    import("@/components/docs/ascii-effect").then((m) => ({
      default: m.AsciiEffectDocs,
    })),
  "dithered-logo": () =>
    import("@/components/docs/dithered-logo").then((m) => ({
      default: m.DitheredLogoDocs,
    })),
  "sticky-scroll-cards": () =>
    import("@/components/docs/sticky-scroll-cards").then((m) => ({
      default: m.StickyScrollCardsDocs,
    })),
  "case-study-flip-stack": () =>
    import("@/components/docs/case-study-flip-stack").then((m) => ({
      default: m.CaseStudyFlipStackDocs,
    })),
  "music-player": () =>
    import("@/components/docs/music-player").then((m) => ({
      default: m.MusicPlayerDocs,
    })),
  "scroll-split-card": () =>
    import("@/components/docs/scroll-split-card").then((m) => ({
      default: m.ScrollSplitCardDocs,
    })),
  "hover-transition": () =>
    import("@/components/docs/hover-transition").then((m) => ({
      default: m.HoverTransitionDocs,
    })),
  "scroll-based-velocity": () =>
    import("@/components/docs/scroll-based-velocity").then((m) => ({
      default: m.ScrollBasedVelocityDocs,
    })),
  "scramble-text": () =>
    import("@/components/docs/scramble-text").then((m) => ({
      default: m.ScrambleTextDocs,
    })),
  "roll-counter": () =>
    import("@/components/docs/roll-counter").then((m) => ({
      default: m.RollCounterDocs,
    })),
  "curved-type": () =>
    import("@/components/docs/curved-type").then((m) => ({
      default: m.CurvedTypeDocs,
    })),
  "neon-mesh": () =>
    import("@/components/docs/neon-mesh").then((m) => ({
      default: m.NeonMeshDocs,
    })),
  "grain-flow": () =>
    import("@/components/docs/grain-flow").then((m) => ({
      default: m.GrainFlowDocs,
    })),
  "sunbeam": () =>
    import("@/components/docs/sunbeam").then((m) => ({
      default: m.SunbeamDocs,
    })),
  "pixel-loader": () =>
    import("@/components/docs/pixel-loader").then((m) => ({
      default: m.PixelLoaderDocs,
    })),
  "hover-trail": () =>
    import("@/components/docs/hover-trail").then((m) => ({
      default: m.HoverTrailDocs,
    })),
  "tilt-polaroid": () =>
    import("@/components/docs/tilt-polaroid").then((m) => ({
      default: m.TiltPolaroidDocs,
    })),
  "media-accordion": () =>
    import("@/components/docs/media-accordion").then((m) => ({
      default: m.MediaAccordionDocs,
    })),
  "circuit-board": () =>
    import("@/components/docs/circuit-board").then((m) => ({
      default: m.CircuitBoardDocs,
    })),
  "collection-surfer": () =>
    import("@/components/docs/collection-surfer").then((m) => ({
      default: m.CollectionSurferDocs,
    })),
  "flight-status-card": () =>
    import("@/components/docs/flight-status-card").then((m) => ({
      default: m.FlightStatusCardDocs,
    })),
  "github-calendar": () =>
    import("@/components/docs/github-calendar").then((m) => ({
      default: m.GithubCalendarDocs,
    })),
  "mac-keyboard": () =>
    import("@/components/docs/mac-keyboard").then((m) => ({
      default: m.MacKeyboardDocs,
    })),
  "magnetic-dock": () =>
    import("@/components/docs/magnetic-dock").then((m) => ({
      default: m.MagneticDockDocs,
    })),
  "hero-geometric": () =>
    import("@/components/docs/hero-geometric").then((m) => ({
      default: m.HeroGeometricDocs,
    })),
  "dither-prism-hero": () =>
    import("@/components/docs/dither-prism-hero").then((m) => ({
      default: m.DitherPrismHeroDocs,
    })),
  "webgl-liquid": () =>
    import("@/components/docs/webgl-liquid").then((m) => ({
      default: m.WebGLLiquidDocs,
    })),
  "spectral-ribbon": () =>
    import("@/components/docs/spectral-ribbon").then((m) => ({
      default: m.SpectralRibbonDocs,
    })),
  "silk-aurora": () =>
    import("@/components/docs/silk-aurora").then((m) => ({
      default: m.SilkAuroraDocs,
    })),
  "aurora-flow": () =>
    import("@/components/docs/aurora-flow").then((m) => ({
      default: m.AuroraFlowDocs,
    })),
  "closing-plasma": () =>
    import("@/components/docs/closing-plasma").then((m) => ({
      default: m.ClosingPlasmaDocs,
    })),
  "animated-gradient": () =>
    import("@/components/docs/animated-gradient").then((m) => ({
      default: m.AnimatedGradientDocs,
    })),
  "prism-gradient": () =>
    import("@/components/docs/prism-gradient").then((m) => ({
      default: m.PrismGradientDocs,
    })),
  "liquid-chrome": () =>
    import("@/components/docs/liquid-chrome").then((m) => ({
      default: m.LiquidChromeDocs,
    })),
  "dither-gradient": () =>
    import("@/components/docs/dither-gradient").then((m) => ({
      default: m.DitherGradientDocs,
    })),
  "magnet-lines": () =>
    import("@/components/docs/magnet-lines").then((m) => ({
      default: m.MagnetLinesDocs,
    })),
  "matrix-rain": () =>
    import("@/components/docs/matrix-rain").then((m) => ({
      default: m.MatrixRainDocs,
    })),
  "pixel-canvas": () =>
    import("@/components/docs/pixel-canvas").then((m) => ({
      default: m.PixelCanvasDocs,
    })),
  "pixel-image-trail": () =>
    import("@/components/docs/pixel-image-trail").then((m) => ({
      default: m.PixelImageTrailDocs,
    })),
  "scroll-choreography": () =>
    import("@/components/docs/scroll-choreography").then((m) => ({
      default: m.ScrollChoreographyDocs,
    })),
  "scroll-tilted-grid": () =>
    import("@/components/docs/scroll-tilted-grid").then((m) => ({
      default: m.ScrollTiltedGridDocs,
    })),
  "letter-cascade": () =>
    import("@/components/docs/letter-cascade").then((m) => ({
      default: m.LetterCascadeDocs,
    })),
  "text-repel": () =>
    import("@/components/docs/text-repel").then((m) => ({
      default: m.TextRepelDocs,
    })),
  "text-morph": () =>
    import("@/components/docs/text-morph").then((m) => ({
      default: m.TextMorphDocs,
    })),
  "flipping-word-swap": () =>
    import("@/components/docs/flipping-word-swap").then((m) => ({
      default: m.FlippingWordSwapDocs,
    })),
  "kinetic-text-reveal": () =>
    import("@/components/docs/kinetic-text-reveal").then((m) => ({
      default: m.KineticTextRevealDocs,
    })),
  "cursor-driven-particle-typography": () =>
    import("@/components/docs/cursor-driven-particle-typography").then((m) => ({
      default: m.CursorDrivenParticleTypographyDocs,
    })),
  "image-trail": () =>
    import("@/components/docs/image-trail").then((m) => ({
      default: m.ImageTrailDocs,
    })),
  "image-ripple-effect": () =>
    import("@/components/docs/image-ripple-effect").then((m) => ({
      default: m.ImageRippleEffectDocs,
    })),
  "ripple-transition": () =>
    import("@/components/docs/ripple-transition").then((m) => ({
      default: m.RippleTransitionDocs,
    })),
  "infinite-image-field": () =>
    import("@/components/docs/infinite-image-field").then((m) => ({
      default: m.InfiniteImageFieldDocs,
    })),
  "fisheye-infinite-grid": () =>
    import("@/components/docs/fisheye-infinite-grid").then((m) => ({
      default: m.FisheyeInfiniteGridDocs,
    })),
  "layered-stack": () =>
    import("@/components/docs/layered-stack").then((m) => ({
      default: m.LayeredStackDocs,
    })),
  "orbit-card-stack": () =>
    import("@/components/docs/orbit-card-stack").then((m) => ({
      default: m.OrbitCardStackDocs,
    })),
  "wheel-carousel": () =>
    import("@/components/docs/wheel-carousel").then((m) => ({
      default: m.WheelCarouselDocs,
    })),
  "liquid-glass-carousel": () =>
    import("@/components/docs/liquid-glass-carousel").then((m) => ({
      default: m.LiquidGlassCarouselDocs,
    })),
  "spiral-3d-slider": () =>
    import("@/components/docs/spiral-3d-slider").then((m) => ({
      default: m.Spiral3DSliderDocs,
    })),
  "newsletter-bookshelf": () =>
    import("@/components/docs/newsletter-bookshelf").then((m) => ({
      default: m.NewsletterBookshelfDocs,
    })),
  signature: () =>
    import("@/components/docs/signature").then((m) => ({
      default: m.SignatureDocs,
    })),
  "eye-tracking": () =>
    import("@/components/docs/eye-tracking").then((m) => ({
      default: m.EyeTrackingDocs,
    })),
};

/**
 * Get the dynamic import function for a docs component.
 * Returns null if the component doesn't exist in the registry.
 */
export function getDocsImporter(slug: string) {
  return docsImportMap[slug] ?? null;
}

/**
 * Get all available component slugs for static generation.
 */
export function getDocsSlugs(): string[] {
  return Object.keys(docsImportMap);
}
