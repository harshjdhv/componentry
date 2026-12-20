"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@workspace/ui/lib/utils";

const DEFAULT_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@!?";

interface ScrambleTextProps {
  /** Final text the line decodes to. Changing it replays the decode. */
  text: string;
  /** Additional CSS classes for the text element. */
  className?: string;
  /** Characters used while a letter is still scrambled. */
  glyphs?: string;
  /** Total decode time in milliseconds. */
  duration?: number;
  /** Milliseconds before the decode starts. */
  delay?: number;
  /** Milliseconds a scrambled letter waits before drawing a new glyph. */
  frameRate?: number;
}

export function ScrambleText({
  text,
  className,
  glyphs = DEFAULT_GLYPHS,
  duration = 900,
  delay = 0,
  frameRate = 55,
}: ScrambleTextProps) {
  const reduceMotion = useReducedMotion();
  const finalChars = useMemo(() => Array.from(text), [text]);
  const [display, setDisplay] = useState(text);
  const randomRef = useRef<string[]>([]);

  useEffect(() => {
    if (reduceMotion || finalChars.length === 0) {
      setDisplay(text);
      return;
    }

    const pool = Array.from(glyphs || DEFAULT_GLYPHS);
    if (pool.length === 0) {
      setDisplay(text);
      return;
    }

    const fillRandom = (count: number) => {
      const next: string[] = [];
      for (let i = 0; i < count; i++) {
        next.push(pool[Math.floor(Math.random() * pool.length)] ?? " ");
      }
      randomRef.current = next;
    };

    fillRandom(finalChars.length);

    const start = performance.now() + delay;
    let lastGlyphAt = 0;
    let raf = 0;

    const revealAt = finalChars.map((char, index) => {
      if (char === " ") return 0;
      const fraction =
        finalChars.length <= 1 ? 1 : index / (finalChars.length - 1);
      return fraction * duration * 0.62;
    });

    const tick = (now: number) => {
      if (now < start) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - start;
      if (now - lastGlyphAt >= frameRate) {
        fillRandom(finalChars.length);
        lastGlyphAt = now;
      }
      if (elapsed >= duration) {
        setDisplay(text);
        return;
      }
      const out = finalChars.map((char, index) => {
        if (char === " ") return " ";
        const reveal = (revealAt[index] ?? 0) + duration * 0.38;
        return elapsed >= reveal ? char : (randomRef.current[index] ?? char);
      });
      setDisplay(out.join(""));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finalChars, text, glyphs, duration, delay, frameRate, reduceMotion]);

  return (
    <span
      role="text"
      aria-label={text}
      className={cn("inline-block whitespace-pre-wrap", className)}
    >
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
