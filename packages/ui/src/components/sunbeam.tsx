"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@workspace/ui/lib/utils";

interface SunbeamProps {
  /** Additional CSS classes for the wrapper. Give it a height. */
  className?: string;
  /** Number of light shafts, 1 to 12. */
  beams?: number;
  /** Overall brightness, 0 to 1. */
  intensity?: number;
  /** Drift speed multiplier. */
  speed?: number;
  /** Content rendered above the light. */
  children?: ReactNode;
}

export function Sunbeam({
  className,
  beams = 5,
  intensity = 0.6,
  speed = 1,
  children,
}: SunbeamProps) {
  const reduceMotion = useReducedMotion();
  const count = Math.max(1, Math.min(12, Math.round(beams)));
  const strength = Math.max(0, Math.min(1, intensity));
  const pace = Math.max(0.2, speed);

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-[#07090d]",
        className
      )}
    >
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute -top-1/4 left-1/2 h-1/2 w-[140%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(255,236,190,0.4),transparent_70%)]" />
        {Array.from({ length: count }).map((_, index) => {
          const left = ((index + 0.5) / count) * 100;
          const duration = (9 + ((index * 3) % 5)) / pace;
          const delay = (index * 0.9) % 4;
          return (
            <motion.div
              key={index}
              className="absolute -top-1/3 h-[170%] w-[7%] origin-top rotate-[24deg] bg-gradient-to-b from-[rgba(255,240,200,0.7)] via-[rgba(255,220,150,0.18)] to-transparent blur-xl"
              style={{ left: `${left}%`, opacity: strength * 0.8 }}
              animate={
                reduceMotion
                  ? undefined
                  : {
                      opacity: [
                        strength * 0.25,
                        strength * 0.85,
                        strength * 0.3,
                      ],
                      x: ["-6%", "6%", "-6%"],
                    }
              }
              transition={{
                duration,
                delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          );
        })}
      </div>
      {children ? <div className="relative z-10">{children}</div> : null}
    </div>
  );
}
