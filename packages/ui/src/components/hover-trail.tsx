"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@workspace/ui/lib/utils";

interface TrailPoint {
  id: number;
  x: number;
  y: number;
}

interface HoverTrailProps {
  /** Additional CSS classes for the wrapper. Give it a height. */
  className?: string;
  /** Content rendered inside the interactive area. */
  children?: ReactNode;
  /** Colour of each fading dot. Defaults to the text colour. */
  color?: string;
  /** Maximum number of dots kept on the trail. */
  length?: number;
  /** Diameter of a dot in pixels. */
  size?: number;
  /** How long a dot takes to fade, in milliseconds. */
  life?: number;
}

export function HoverTrail({
  className,
  children,
  color,
  length = 16,
  size = 26,
  life = 650,
}: HoverTrailProps) {
  const reduceMotion = useReducedMotion();
  const [points, setPoints] = useState<TrailPoint[]>([]);
  const idRef = useRef(0);
  const lastRef = useRef(0);
  const timers = useRef<number[]>([]);
  const max = Math.max(1, Math.round(length));

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (reduceMotion) return;
      const now = performance.now();
      if (now - lastRef.current < 30) return;
      lastRef.current = now;
      const rect = event.currentTarget.getBoundingClientRect();
      const point: TrailPoint = {
        id: idRef.current++,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      setPoints((prev) => [...prev.slice(-(max - 1)), point]);
      const timer = window.setTimeout(() => {
        setPoints((prev) => prev.filter((item) => item.id !== point.id));
      }, life);
      timers.current.push(timer);
    },
    [life, max, reduceMotion]
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPoints([])}
      className={cn(
        "relative isolate cursor-crosshair overflow-hidden rounded-xl bg-card",
        className
      )}
    >
      {children ? <div className="relative z-10">{children}</div> : null}
      <AnimatePresence>
        {points.map((point) => (
          <motion.span
            key={point.id}
            aria-hidden="true"
            className="pointer-events-none absolute z-20 rounded-full mix-blend-screen"
            style={{
              left: point.x,
              top: point.y,
              width: size,
              height: size,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              background: color ?? "currentColor",
            }}
            initial={{ scale: 0.3, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 0.28 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
