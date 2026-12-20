"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@workspace/ui/lib/utils";

const DIGITS = Array.from({ length: 10 }, (_, index) => String(index));

interface RollCounterProps {
  /** Target number. Changing it rolls the digits to the new value. */
  value: number;
  /** Additional CSS classes for the wrapper. */
  className?: string;
  /** Milliseconds the roll takes. */
  duration?: number;
  /** Decimal places to keep. */
  decimals?: number;
  /** Text placed before the number. */
  prefix?: string;
  /** Text placed after the number. */
  suffix?: string;
}

export function RollCounter({
  value,
  className,
  duration = 1.6,
  decimals = 0,
  prefix,
  suffix,
}: RollCounterProps) {
  const reduceMotion = useReducedMotion();
  const [current, setCurrent] = useState(reduceMotion ? value : 0);
  const previous = useRef(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      previous.current = value;
      setCurrent(value);
      return;
    }
    const from = previous.current;
    previous.current = value;
    const controls = animate(from, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setCurrent(latest),
    });
    return () => controls.stop();
  }, [value, duration, reduceMotion]);

  const formatted = current.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const characters = Array.from(formatted);
  const label = `${prefix ?? ""}${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix ?? ""}`;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex items-baseline font-mono leading-none tabular-nums",
        className
      )}
    >
      {prefix ? (
        <span aria-hidden="true" className="mr-[0.12em] text-[0.62em] opacity-60">
          {prefix}
        </span>
      ) : null}
      <span aria-hidden="true" className="inline-flex items-baseline">
        {characters.map((char, index) => {
          const digit = Number.parseInt(char, 10);
          if (Number.isNaN(digit)) {
            return (
              <span
                key={`${index}-${char}`}
                className="inline-block w-[0.4em] text-center"
              >
                {char}
              </span>
            );
          }
          return (
            <span
              key={index}
              className="relative inline-block h-[1em] w-[0.62em] overflow-hidden"
            >
              <motion.span
                className="flex flex-col items-center"
                animate={{ y: `${-digit}em` }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: "easeOut" }
                }
              >
                {DIGITS.map((item) => (
                  <span
                    key={item}
                    className="flex h-[1em] items-center justify-center"
                  >
                    {item}
                  </span>
                ))}
              </motion.span>
            </span>
          );
        })}
      </span>
      {suffix ? (
        <span aria-hidden="true" className="ml-[0.12em] text-[0.62em] opacity-60">
          {suffix}
        </span>
      ) : null}
    </span>
  );
}
