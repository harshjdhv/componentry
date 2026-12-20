"use client";

import { useDialKitController } from "dialkit";
import { AuroraFlow } from "@workspace/ui/components/aurora-flow";
import {
  DocsPlayground,
  gradientSwatch,
  jsxProp,
  useLiveCode,
} from "@/components/docs-playground";

const DEFAULTS = {
  background: "#0a090f",
  color1: "#2e55f2",
  color2: "#85e7ff",
  speed: 50,
  size: 100,
  angle: 0,
  hover: 120,
  reach: 260,
  resolution: 50,
  reduceMotion: false,
};
type Config = typeof DEFAULTS;

const PRESET_CONFIGS: Array<{ name: string; config: Config }> = [
  { name: "Glacier", config: DEFAULTS },
  {
    name: "Violet",
    config: {
      ...DEFAULTS,
      background: "#0b0a10",
      color1: "#2fd3f2",
      color2: "#7b61ff",
      size: 120,
      angle: 180,
      hover: 100,
    },
  },
  {
    name: "Ember",
    config: {
      ...DEFAULTS,
      background: "#100806",
      color1: "#ff5a1f",
      color2: "#ffc46b",
    },
  },
  {
    name: "Paper",
    config: {
      ...DEFAULTS,
      background: "#f4f2ee",
      color1: "#2e55f2",
      color2: "#ff7ab6",
    },
  },
];

const PRESETS = PRESET_CONFIGS.map(({ name, config }) => ({
  name,
  swatch: gradientSwatch([config.background, config.color1, config.color2]),
}));

type Slider = [number, number, number, number];
const color = (value: string) => ({ type: "color" as const, default: value });

const controls = {
  colors: {
    background: color(DEFAULTS.background),
    color1: color(DEFAULTS.color1),
    color2: color(DEFAULTS.color2),
  },
  speed: [DEFAULTS.speed, 0, 100, 1] as Slider,
  size: [DEFAULTS.size, 50, 200, 1] as Slider,
  angle: [DEFAULTS.angle, -180, 180, 1] as Slider,
  hover: [DEFAULTS.hover, 0, 200, 1] as Slider,
  reach: [DEFAULTS.reach, 10, 800, 10] as Slider,
  resolution: [DEFAULTS.resolution, 25, 100, 5] as Slider,
  reduceMotion: DEFAULTS.reduceMotion,
};

function generateCode(config: Config) {
  const props = (Object.keys(config) as Array<keyof Config>)
    .map((key) => jsxProp(key, config[key]))
    .join("\n    ");

  return `import { AuroraFlow } from "@/components/ui/aurora-flow"

<div className="h-screen w-full">
  <AuroraFlow
    ${props}
  />
</div>`;
}

const sameConfig = (a: Config, b: Config) =>
  (Object.keys(a) as Array<keyof Config>).every((key) => {
    const x = a[key];
    const y = b[key];
    return typeof x === "string" && typeof y === "string"
      ? x.toLowerCase() === y.toLowerCase()
      : x === y;
  });

export function AuroraFlowPlayground() {
  const dial = useDialKitController("Aurora Flow", controls, {
    id: "aurora-flow",
  });
  const { colors, ...rest } = dial.values;
  const config: Config = {
    background: colors.background,
    color1: colors.color1,
    color2: colors.color2,
    speed: rest.speed,
    size: rest.size,
    angle: rest.angle,
    hover: rest.hover,
    reach: rest.reach,
    resolution: rest.resolution,
    reduceMotion: rest.reduceMotion,
  };

  const preset =
    PRESET_CONFIGS.find((item) => sameConfig(item.config, config))?.name ??
    null;

  useLiveCode(generateCode(config));

  return (
    <DocsPlayground
      presets={PRESETS}
      preset={preset}
      presetsLabel="Palette"
      onPresetChange={(name) => {
        const next = PRESET_CONFIGS.find((item) => item.name === name)?.config;
        if (!next) return;
        const { background, color1, color2, ...motion } = next;
        dial.setValues({ ...motion, colors: { background, color1, color2 } });
      }}
    >
      <AuroraFlow {...config} className="h-full min-h-[560px] w-full" />
    </DocsPlayground>
  );
}
