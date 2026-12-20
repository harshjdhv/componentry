"use client";

import { useState } from "react";
import { cn } from "@workspace/ui/lib/utils";

export interface MediaAccordionItem {
  /** Unique value for the panel. */
  id: string;
  /** Panel title. */
  title: string;
  /** Short line revealed when the panel opens. */
  description?: string;
  /** Background image URL for the panel. */
  image: string;
  /** Alt text for the background image. */
  alt?: string;
}

interface MediaAccordionProps {
  /** Panels shown from left to right. */
  items: MediaAccordionItem[];
  /** Additional CSS classes for the wrapper. */
  className?: string;
  /** Index of the panel open on first render. */
  defaultIndex?: number;
}

export function MediaAccordion({
  items,
  className,
  defaultIndex = 0,
}: MediaAccordionProps) {
  const [active, setActive] = useState(defaultIndex);

  return (
    <div className={cn("flex h-[380px] w-full gap-2", className)}>
      {items.map((item, index) => {
        const isActive = index === active;
        return (
          <button
            key={item.id}
            type="button"
            onPointerEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
            aria-expanded={isActive}
            className={cn(
              "group relative min-w-0 overflow-hidden rounded-2xl text-left outline-none transition-[flex] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-2 focus-visible:ring-ring",
              isActive ? "flex-[3]" : "flex-1"
            )}
          >
            <img
              src={item.image}
              alt={item.alt ?? item.title}
              draggable={false}
              className={cn(
                "absolute inset-0 h-full w-full select-none object-cover transition-transform duration-700",
                isActive ? "scale-105" : "scale-100"
              )}
            />
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 bg-gradient-to-t transition-opacity duration-500",
                isActive
                  ? "from-black/80 via-black/25 to-transparent opacity-100"
                  : "from-black/75 to-black/20 opacity-90"
              )}
            />
            <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
              <span className="text-base font-semibold text-white drop-shadow-sm">
                {item.title}
              </span>
              {item.description ? (
                <span
                  className="overflow-hidden text-sm text-white/85 transition-all duration-500"
                  style={{
                    maxHeight: isActive ? "4.5rem" : "0rem",
                    opacity: isActive ? 1 : 0,
                  }}
                >
                  {item.description}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
