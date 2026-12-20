"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { EyeTracking } from "@workspace/ui/components/eye-tracking";
import { MagneticDock } from "@workspace/ui/components/magnetic-dock";
import { MACOS_DOCK_ITEMS } from "@workspace/ui/components/magnetic-dock-icons";
import { MagnetLines } from "@workspace/ui/components/magnet-lines";
import { ScrollBasedVelocity } from "@workspace/ui/components/scroll-based-velocity";
import { TextRepel } from "@workspace/ui/components/text-repel";

import s from "@/components/landing/home.module.css";

/*
 * Under the hero: a borderless bento of real components, running live. No
 * window chrome, just the component on a plain tile and its name in the corner.
 * Only the name links out, so playing inside a tile never navigates.
 */

const DOCK = MACOS_DOCK_ITEMS.filter((item) =>
  ["finder", "safari", "mail", "messages", "music", "settings"].includes(item.id),
);

function Tile({ slug, title, area, children }: { slug: string; title: string; area: string; children: ReactNode }) {
  return (
    <div className={s.tile} style={{ gridArea: area }}>
      <div className={s.tileBody}>{children}</div>
      <Link href={`/docs/components/${slug}`} className={s.tileLabel}>
        {title}
        <span aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}

export function StageLive() {
  return (
    <div className={s.bento}>
      <Tile slug="eye-tracking" title="Eye Tracking" area="eyes">
        <EyeTracking eyeSize={64} gap={18} variant="realistic" />
      </Tile>
      <Tile slug="magnetic-dock" title="Magnetic Dock" area="dock">
        <div className={s.dockBed}>
          <MagneticDock items={DOCK} iconSize={46} maxScale={1.6} position="bottom" variant="glass" />
        </div>
      </Tile>
      <Tile slug="magnet-lines" title="Magnet Lines" area="lines">
        <MagnetLines
          rows={13}
          columns={8}
          containerSize="100%"
          lineColor="var(--text)"
          lineWidth="3px"
          lineHeight="22px"
          baseAngle={-10}
          style={{ padding: "24px 20px 44px" }}
        />
      </Tile>
      <Tile slug="scroll-based-velocity" title="Scroll Velocity" area="velocity">
        <div className={s.velocity}>
          <ScrollBasedVelocity text="COMPONENTRY" default_velocity={3} className={s.velocityText} />
        </div>
      </Tile>
      <Tile slug="text-repel" title="Text Repel" area="repel">
        <TextRepel text="push me" className={s.repelText} radius={90} strength={40} />
      </Tile>
    </div>
  );
}
