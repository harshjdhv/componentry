"use client";

import { useEffect, useRef, useState } from "react";
import {
  ReflectionCarousel,
  type ReflectionCarouselItem,
} from "@workspace/ui/components/3d-reflection-carousel";

export function ThreeDReflectionCarouselPreview({
  items,
}: {
  items: ReflectionCarouselItem[];
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setPortrait(height > width);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={stageRef} className="h-full w-full">
      <ReflectionCarousel
        items={items}
        className="h-full min-h-0"
        panelHeight={portrait ? 1.7 : undefined}
        ariaLabel="Editorial gallery"
      />
    </div>
  );
}
