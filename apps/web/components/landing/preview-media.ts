import type { ComponentMetadata } from "@/registry";

/** Preview videos live on R2 as `.webm` + `.mp4` + a `.webp` poster with the same base. */
export function previewMedia(component: ComponentMetadata) {
  const match = component.previewVideo?.match(/^(.*)\.(mov|mp4|webm)(\?.*)?$/i);
  if (!match) {
    return component.previewImage
      ? { poster: component.previewImage, webm: null, mp4: null }
      : null;
  }
  const [, base, , query = ""] = match;
  return {
    poster: `${base}.webp${query}`,
    webm: `${base}.webm${query}`,
    mp4: `${base}.mp4${query}`,
  };
}

export type PreviewMedia = NonNullable<ReturnType<typeof previewMedia>>;
