"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@workspace/ui/lib/utils";

const DEFAULT_COLORS = ["#0f172a", "#1e1b4b", "#0e7490", "#7c3aed", "#db2777"];

const NOISE_URL =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

interface GrainFlowProps {
  /** Additional CSS classes for the wrapper. Give it a height. */
  className?: string;
  /** Colours blended into the slow rotating wash. */
  colors?: string[];
  /** Speed multiplier for the rotation. */
  speed?: number;
  /** Film grain strength from 0 to 1. */
  grain?: number;
  /** Content rendered above the wash. */
  children?: ReactNode;
}

export function GrainFlow({
  className,
  colors = DEFAULT_COLORS,
  speed = 1,
  grain = 0.45,
  children,
}: GrainFlowProps) {
  const reduceMotion = useReducedMotion();
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const first = palette[0] ?? "#000000";
  const pace = Math.max(0.1, speed);
  const stops = palette
    .map((color, index) => `${color} ${(index / palette.length) * 100}%`)
    .join(", ");

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-black",
        className
      )}
    >
      <motion.div
        aria-hidden="true"
        className="absolute -inset-[45%]"
        style={{
          background: `conic-gradient(from 0deg, ${stops}, ${first} 100%)`,
        }}
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 28 / pace, repeat: Infinity, ease: "linear" }}
      />
      <div aria-hidden="true" className="absolute inset-0 backdrop-blur-[70px]" />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.65) 100%)",
        }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 mix-blend-overlay"
        style={{
          backgroundImage: NOISE_URL,
          backgroundSize: "180px 180px",
          opacity: Math.max(0, Math.min(1, grain)),
        }}
        animate={
          reduceMotion
            ? undefined
            : { backgroundPosition: ["0px 0px", "180px 180px"] }
        }
        transition={{
          duration: 1.1 / pace,
          repeat: Infinity,
          ease: "linear",
        }}
      />
      {children ? <div className="relative z-10">{children}</div> : null}
    </div>
  );
}
