"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@workspace/ui/lib/utils";

const DEFAULT_COLORS = ["#7c3aed", "#06b6d4", "#f43f5e", "#a3e635"];

interface Blob {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  size: string;
}

const BLOBS: Blob[] = [
  { top: "-18%", left: "-10%", size: "62%" },
  { top: "-22%", right: "-12%", size: "54%" },
  { bottom: "-20%", left: "6%", size: "58%" },
  { bottom: "-24%", right: "-8%", size: "52%" },
];

interface NeonMeshProps {
  /** Additional CSS classes for the wrapper. Give it a height. */
  className?: string;
  /** Colours of the drifting light blobs. */
  colors?: string[];
  /** Speed multiplier for the drift. */
  speed?: number;
  /** Content rendered above the mesh. */
  children?: ReactNode;
}

export function NeonMesh({
  className,
  colors = DEFAULT_COLORS,
  speed = 1,
  children,
}: NeonMeshProps) {
  const reduceMotion = useReducedMotion();
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const pace = Math.max(0.1, speed);

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-[#05060a]",
        className
      )}
    >
      <div aria-hidden="true" className="absolute inset-0">
        {BLOBS.map((blob, index) => {
          const { size, ...placement } = blob;
          const color = palette[index % palette.length] ?? DEFAULT_COLORS[0];
          const duration = (11 + index * 2.5) / pace;
          return (
            <motion.div
              key={index}
              className="absolute rounded-full opacity-60 mix-blend-screen blur-[70px]"
              style={{
                ...placement,
                width: size,
                height: size,
                background: color,
              }}
              animate={
                reduceMotion
                  ? undefined
                  : {
                      x: ["0%", index % 2 === 0 ? "18%" : "-16%", "0%"],
                      y: ["0%", index % 2 === 0 ? "-14%" : "16%", "0%"],
                      scale: [1, 1.18, 1],
                    }
              }
              transition={{
                duration,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          );
        })}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,rgba(5,6,10,0.7)_100%)]" />
      </div>
      {children ? <div className="relative z-10">{children}</div> : null}
    </div>
  );
}
