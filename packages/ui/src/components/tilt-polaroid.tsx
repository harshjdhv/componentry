"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import type { PointerEvent } from "react";
import { cn } from "@workspace/ui/lib/utils";

interface TiltPolaroidProps {
  /** Image URL shown in the photo window. */
  image: string;
  /** Alt text for the image. */
  alt?: string;
  /** Caption written under the photo. */
  caption?: string;
  /** Maximum tilt in degrees on each axis. */
  maxTilt?: number;
  /** Additional CSS classes for the card. */
  className?: string;
}

export function TiltPolaroid({
  image,
  alt = "",
  caption,
  maxTilt = 12,
  className,
}: TiltPolaroidProps) {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 220,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 220,
    damping: 22,
  });
  const glareX = useTransform(px, [-0.5, 0.5], ["15%", "85%"]);
  const glareY = useTransform(py, [-0.5, 0.5], ["15%", "85%"]);

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width - 0.5);
    py.set((event.clientY - rect.top) / rect.height - 0.5);
  };
  const reset = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <motion.div
      onPointerMove={handleMove}
      onPointerLeave={reset}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
        transformStyle: "preserve-3d",
      }}
      className={cn(
        "relative w-[220px] rounded-[6px] bg-[#f5f1e8] p-[10px] pb-[46px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)]",
        className
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-[3px] bg-muted">
        <img
          src={image}
          alt={alt}
          draggable={false}
          className="h-full w-full select-none object-cover"
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            background: `radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.85), transparent 55%)`,
          }}
        />
      </div>
      <p className="absolute inset-x-0 bottom-[12px] px-2 text-center font-serif text-[15px] leading-none italic text-[#2a2622]">
        {caption ?? ""}
      </p>
    </motion.div>
  );
}
