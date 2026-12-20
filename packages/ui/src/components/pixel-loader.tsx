"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@workspace/ui/lib/utils";

interface PixelLoaderProps {
  /** Accessible label announced to screen readers. */
  label?: string;
  /** Tiles per row and column, 2 to 8. */
  size?: number;
  /** Optional text rendered under the grid. */
  text?: string;
  /** Additional CSS classes for the wrapper. */
  className?: string;
}

export function PixelLoader({
  label = "Loading",
  size = 5,
  text,
  className,
}: PixelLoaderProps) {
  const reduceMotion = useReducedMotion();
  const grid = Math.max(2, Math.min(8, Math.round(size)));
  const span = grid * 2 - 2;

  return (
    <span
      role="status"
      aria-label={label}
      className={cn(
        "inline-flex flex-col items-center gap-4 text-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${grid}, 0.72rem)`,
          gap: "0.3rem",
        }}
      >
        {Array.from({ length: grid * grid }).map((_, index) => {
          const row = Math.floor(index / grid);
          const column = index % grid;
          const delay = span > 0 ? ((row + column) / span) * 0.9 : 0;
          return (
            <motion.span
              key={index}
              className="size-[0.72rem] rounded-[0.14rem] bg-foreground"
              initial={{ opacity: 0.1 }}
              animate={reduceMotion ? { opacity: 0.55 } : { opacity: [0.1, 1, 0.1] }}
              transition={
                reduceMotion
                  ? undefined
                  : { duration: 1.5, delay, repeat: Infinity, ease: "easeInOut" }
              }
            />
          );
        })}
      </span>
      {text ? (
        <span className="text-sm font-medium tracking-wide text-muted-foreground">
          {text}
        </span>
      ) : null}
    </span>
  );
}
