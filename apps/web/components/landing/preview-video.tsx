"use client";

import { useEffect, useRef } from "react";
import type { PreviewMedia } from "@/components/landing/preview-media";

/** Plays only while on screen; reduced motion keeps the poster. */
export function Preview({ media, label }: { media: PreviewMedia; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  if (!media.webm && !media.mp4) {
    return <img src={media.poster} alt={label} loading="lazy" />;
  }
  return (
    <video ref={ref} poster={media.poster} muted loop playsInline preload="none" aria-label={label}>
      {media.webm && <source src={media.webm} type="video/webm" />}
      {media.mp4 && <source src={media.mp4} type="video/mp4" />}
    </video>
  );
}
