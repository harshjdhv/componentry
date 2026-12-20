"use client";

import { useMemo } from "react";
import { cn } from "@workspace/ui/lib/utils";

interface CurvedTypeProps {
  /** Text to bend along the arc. */
  text: string;
  /** Additional CSS classes for the wrapper; set the font size here. */
  className?: string;
  /** Total angle the line spans, in degrees. */
  curve?: number;
  /** Which way the line bends. */
  direction?: "rise" | "dip";
  /** Distance between character centres, in em. */
  spacing?: number;
}

export function CurvedType({
  text,
  className,
  curve = 90,
  direction = "rise",
  spacing = 0.68,
}: CurvedTypeProps) {
  const chars = useMemo(() => Array.from(text), [text]);
  const count = chars.length;

  if (count === 0) {
    return null;
  }

  const step = count > 1 ? curve / (count - 1) : 0;
  const stepRad = (step * Math.PI) / 180;
  const radius =
    stepRad > 0.0001
      ? spacing / (2 * Math.sin(stepRad / 2))
      : spacing;
  const halfAngle = (((count - 1) * step) * Math.PI) / 360;
  const drop = radius * (1 - Math.cos(halfAngle));
  const width = 2 * radius * Math.sin(halfAngle) + spacing;
  const height = drop + 1.35;
  const pad = 0.12;

  return (
    <span
      role="img"
      aria-label={text}
      className={cn(
        "relative inline-block select-none whitespace-nowrap leading-none",
        className
      )}
      style={{ width: `${width}em`, height: `${height}em` }}
    >
      {chars.map((char, index) => {
        const theta = ((index - (count - 1) / 2) * step * Math.PI) / 180;
        const x = radius * Math.sin(theta);
        const lift = radius * (1 - Math.cos(theta));
        const y =
          direction === "dip" ? drop - lift + pad : lift + pad;
        const rotate =
          direction === "dip" ? -theta * (180 / Math.PI) : theta * (180 / Math.PI);
        return (
          <span
            key={`${index}-${char}`}
            aria-hidden="true"
            className="absolute top-0 left-1/2 inline-block"
            style={{
              transform: `translateX(-50%) translate(${x}em, ${y}em) rotate(${rotate}deg)`,
              transformOrigin: "50% 50%",
            }}
          >
            {char === " " ? "\u00A0" : char}
          </span>
        );
      })}
    </span>
  );
}
