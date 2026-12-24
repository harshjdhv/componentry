"use client";

import * as React from "react";

import { cn } from "@workspace/ui/lib/utils";

/*
 * PaperTear
 * ---------
 * A picture you can rip open with the pointer to see another one behind it.
 *
 * How it works, in short:
 * - A coarse grid on the CPU stores how torn each spot is (0 to 1). The pointer
 *   paints into it and every frame it heals a little.
 * - The fragment shader reads that grid as a smooth texture, adds a permanent
 *   ragged hole, roughens the sum with fibre noise and cuts it at a threshold.
 *   Above the threshold is the hole, just below it the white paper rim, and
 *   just outside that a few loose flecks.
 *
 * Without WebGL2, or when an image cannot be used, it shows the plain cover.
 */

export type PaperTearTone = readonly [
  shadow: string,
  middle: string,
  highlight: string,
];

export interface PaperTearProps {
  /** Image on top, the one that tears. */
  cover?: string;
  /** Image behind the paper. */
  reveal?: string;
  /** Point of the reveal image (0 to 1) that sits in the middle of the permanent hole. */
  revealFocus?: readonly [x: number, y: number];
  /** Zoom of the reveal image. 1 is the smallest size that still fills the frame. */
  revealZoom?: number;
  /** Hex colours that cover shadows, middle tones and highlights are mapped to. Null keeps the original colours. */
  coverTone?: PaperTearTone | null;
  /** Same as coverTone, for the reveal image. */
  revealTone?: PaperTearTone | null;
  /** Hex colour of the torn paper edge. */
  paperColor?: string;
  /** Centre of the permanent hole (0 to 1). */
  holePosition?: readonly [x: number, y: number];
  /** Radius of the permanent hole as a fraction of the shorter side. 0 removes it. */
  holeSize?: number;
  /** Width of the pointer's tear, in px. */
  brushSize?: number;
  /** Seconds until a fresh tear has closed. */
  healTime?: number;
  /** Use a marble hand, coloured like the reveal image, as the mouse pointer. */
  handCursor?: boolean;
  /** Describes the artwork to screen readers. Leave empty when it is decorative. */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Content on top of the artwork. */
  children?: React.ReactNode;
}

const UNSPLASH = "https://images.unsplash.com/photo-";
const DEFAULT_COVER = `${UNSPLASH}1717890397332-76de5931e648?w=2000&q=80&fm=jpg`;
const DEFAULT_REVEAL = `${UNSPLASH}1754831619170-71596c06cfea?w=2200&q=80&fm=jpg`;
const DEFAULT_FOCUS = [0.445, 0.48] as const;
const DEFAULT_HOLE = [0.5, 0.5] as const;
const DEFAULT_COVER_TONE: PaperTearTone = ["#0072cf", "#6f9fd8", "#e2e3c6"];
const DEFAULT_REVEAL_TONE: PaperTearTone = ["#020a45", "#3a7bdc", "#cfe8ff"];

/* The marble hand that replaces the mouse pointer: a photo on a red backdrop. */
const HAND = {
  src: `${UNSPLASH}1553109349-c7dd33e542c3?rect=730,945,1225,1985&w=400&q=85&fm=jpg`,
  height: 150, // px on screen
  aspect: 1225 / 1985,
  tip: { x: 0.266, y: 0.03 }, // fingertip in the upright hand, 0 to 1
};

/* Tuning. */
const CELL = 6; // px per grid cell
const NOISE_SIZE = 512; // px, the noise tile repeats after this
const THRESHOLD = 0.5; // how torn a spot must be to open; the shader uses the same value
const STAMP_PEAK = 0.95; // how torn the middle of a fresh tear is
const PRESS_SCALE = 1.5; // a press tears wider than a move
const MAX_JUMP = 260; // px; a longer pointer jump does not draw a line
const OPEN_DURATION = 0.8; // s
const HOVER_OPEN = 0.18; // how much wider the hole gets under the pointer

const VERT = /* glsl */ `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D u_cover;
uniform sampler2D u_reveal;
uniform sampler2D u_field;    // how torn each spot is
uniform sampler2D u_noise;    // r: fibres, g: rim thickness, b: flecks
uniform vec2 u_res;           // px
uniform float u_dpr;
uniform vec2 u_fieldSize;     // px covered by the field texture
uniform vec4 u_coverBox;      // x, y, w, h in px
uniform vec4 u_revealBox;
uniform vec3 u_hole;          // centre and radius, px
uniform float u_open;
uniform vec3 u_paper;
uniform vec3 u_coverTone[3];
uniform vec3 u_revealTone[3];
uniform vec2 u_toned;         // cover, reveal

out vec4 outColor;

const float TAU = 6.2831853;
const float SPIKES = 13.0;

float hash(float n) { return fract(sin(n * 91.345 + 4.7) * 47453.5453); }

vec3 tone(vec3 c, vec3 stops[3], float on) {
  float l = smoothstep(0.02, 0.95, dot(c, vec3(0.299, 0.587, 0.114)));
  vec3 mapped = l < 0.5 ? mix(stops[0], stops[1], l * 2.0) : mix(stops[1], stops[2], l * 2.0 - 1.0);
  return mix(c, mapped, on);
}

// The permanent hole: an uneven polygon, a little taller than wide.
float hole(vec2 p) {
  if (u_hole.z < 1.0) return 0.0;
  vec2 q = (p - u_hole.xy) / (u_hole.z * vec2(0.95, 1.2));
  float a = (atan(q.y, q.x) / TAU + 0.5) * SPIKES;
  float i = floor(a);
  float edge = mix(hash(mod(i, SPIKES)), hash(mod(i + 1.0, SPIKES)), a - i);
  return 1.25 * smoothstep(1.25, 0.75, length(q) / (0.8 + 0.36 * edge));
}

float torn(vec2 p) {
  float f = max(texture(u_field, p / u_fieldSize).r, hole(p) * u_open);
  float fibres = texture(u_noise, p / ${NOISE_SIZE}.0).r - 0.5;
  return f + fibres * 1.05 * min(1.0, f * 14.0);   // only rough where something is torn
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y * u_dpr - gl_FragCoord.y) / u_dpr;

  vec3 color = tone(texture(u_cover, (p - u_coverBox.xy) / u_coverBox.zw).rgb, u_coverTone, u_toned.x);

  float f = torn(p);
  vec3 n = texture(u_noise, p / ${NOISE_SIZE}.0).rgb;
  float aa = clamp(fwidth(f), 0.002, 0.08);
  float rim = 0.035 + 0.085 * max(0.0, n.g - 0.05);
  float open = smoothstep(${THRESHOLD} - aa * 0.5, ${THRESHOLD} + aa * 0.5, f);
  float edge = ${THRESHOLD} - rim;
  float paper = smoothstep(edge - aa * 0.5, edge + aa * 0.5, f);
  float fleck = step(edge - 0.05, f) * smoothstep(0.66, 0.72, n.b);
  paper = max(paper, fleck);

  // The lifted edge drops a faint shadow on the cover.
  float lifted = smoothstep(edge - 0.06, edge + 0.02, torn(p - vec2(1.0, 4.0)));
  color *= 1.0 - 0.2 * lifted;
  color = mix(color, u_paper * (0.95 + 0.05 * n.b), paper);

  // And a deeper one on whatever is behind it.
  vec3 behind = tone(texture(u_reveal, (p - u_revealBox.xy) / u_revealBox.zw).rgb, u_revealTone, u_toned.y);
  float under = 1.0 - smoothstep(${THRESHOLD} - 0.06, ${THRESHOLD} + 0.12, torn(p - vec2(2.0, 7.0)));
  behind *= 1.0 - 0.28 * under;
  color = mix(color, behind, open);

  outColor = vec4(color, 1.0);
}
`;

const UNIFORMS = [
  "u_cover",
  "u_reveal",
  "u_field",
  "u_noise",
  "u_res",
  "u_dpr",
  "u_fieldSize",
  "u_coverBox",
  "u_revealBox",
  "u_hole",
  "u_open",
  "u_paper",
  "u_coverTone",
  "u_revealTone",
  "u_toned",
] as const;

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = Number.parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const toneToArray = (tone: PaperTearTone | null) =>
  new Float32Array((tone ?? ["#000", "#888", "#fff"]).flatMap(hexToRgb));

/** Repeating value noise, one byte per pixel. */
function makeNoise(size: number, cell: number, octaves: number, seed: number) {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const sum = new Float32Array(size * size);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = Math.max(1, Math.round(size / cell)) << o;
    const grid = Float32Array.from({ length: cells * cells }, random);
    const smooth = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * cells;
      const y0 = Math.floor(gy);
      const y1 = (y0 + 1) % cells;
      const ty = smooth(gy - y0);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells;
        const x0 = Math.floor(gx);
        const x1 = (x0 + 1) % cells;
        const tx = smooth(gx - x0);
        const top =
          grid[y0 * cells + x0]! * (1 - tx) + grid[y0 * cells + x1]! * tx;
        const bottom =
          grid[y1 * cells + x0]! * (1 - tx) + grid[y1 * cells + x1]! * tx;
        sum[y * size + x]! += amp * (top * (1 - ty) + bottom * ty);
      }
    }
    total += amp;
    amp *= 0.5;
  }
  return sum.map((v) => (v / total) * 255);
}

/** Cuts the hand out of its backdrop, turns it upright and tones it. */
function paintHand(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  tone: PaperTearTone | null,
) {
  const w = (canvas.width = img.naturalWidth);
  const h = (canvas.height = img.naturalHeight);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.setTransform(-1, 0, 0, -1, w, h); // the photo hangs down, a pointer points up
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const px = image.data;
  const stops = tone?.map(hexToRgb);
  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < px.length; i += 4) {
    const red = px[i]!;
    const green = px[i + 1]!;
    const blue = px[i + 2]!;
    const x = (i / 4) % w;
    const y = Math.floor(i / 4 / w);
    // The backdrop is far redder than marble, even in its brown shadows.
    const solid = 1 - smooth(50, 95, red - green);
    const wrist = 1 - smooth(0.7, 0.98, y / h);
    const border = x < 3 || y < 3 || x > w - 4 ? 0 : 1;
    px[i + 3] = 255 * solid * wrist * border;
    const l =
      smooth(
        -0.08,
        0.74, // a little brighter than the reveal, to stand out on it
        (red * 0.299 + green * 0.587 + blue * 0.114) / 255,
      ) * 2;
    for (let c = 0; c < 3; c++) {
      if (stops) {
        const from = stops[l < 1 ? 0 : 1]![c]!;
        const to = stops[l < 1 ? 1 : 2]![c]!;
        px[i + c] = 255 * (from + (to - from) * (l < 1 ? l : l - 1));
      } else if (c === 0) {
        px[i] = Math.min(red, green + 40); // take the red spill off the edges
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return true;
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost())
    console.error("PaperTear:", gl.getProgramInfoLog(program));
  return null;
}

export function PaperTear({
  cover = DEFAULT_COVER,
  reveal = DEFAULT_REVEAL,
  revealFocus = DEFAULT_FOCUS,
  revealZoom = 1,
  coverTone = DEFAULT_COVER_TONE,
  revealTone = DEFAULT_REVEAL_TONE,
  paperColor = "#fcfcfc",
  holePosition = DEFAULT_HOLE,
  holeSize = 0.21,
  brushSize = 130,
  healTime = 2,
  handCursor = true,
  label,
  className,
  style,
  children,
}: PaperTearProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const hostRef = React.useRef<HTMLDivElement>(null);
  const handRef = React.useRef<HTMLCanvasElement>(null);
  const wakeRef = React.useRef<() => void>(() => {});
  // Remembers which pair of images failed, so a new pair gets a fresh try.
  const scene = `${cover}\n${reveal}`;
  const [failedScene, setFailedScene] = React.useState<string | null>(null);
  const fallback = failedScene === scene;

  // Everything the loop can pick up without rebuilding the scene.
  const options = {
    revealFocus,
    revealZoom,
    coverTone,
    revealTone,
    paperColor,
    holePosition,
    holeSize,
    brushSize,
    healTime,
    handCursor,
  };
  const settings = React.useRef(options);
  React.useEffect(() => {
    settings.current = options;
    wakeRef.current();
  });

  React.useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host || fallback) return;
    const giveUp = () => setFailedScene(scene);
    if (!cover || !reveal) {
      giveUp();
      return;
    }

    // A canvas per run: a released WebGL context cannot be used again.
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .5s ease-out";
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
    });
    const program = gl && createProgram(gl);
    if (!gl || !program) {
      giveUp();
      return;
    }
    host.append(canvas);

    let disposed = false;
    let raf = 0;
    let last = 0;
    let onScreen = false;
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* --- GL setup --- */
    const u = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const textures: WebGLTexture[] = [];
    const makeTexture = (unit: number, wrap: number = gl.CLAMP_TO_EDGE) => {
      const texture = gl.createTexture();
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };

    /* --- Images: units 0 and 1 --- */
    const pictures = [cover, reveal].map((src, unit) => {
      const picture = {
        ready: false,
        w: 1,
        h: 1,
        img: null as HTMLImageElement | null,
      };
      makeTexture(unit);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(4),
      );
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed) return;
        try {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            img,
          );
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            gl.LINEAR_MIPMAP_LINEAR,
          );
          picture.w = img.naturalWidth;
          picture.h = img.naturalHeight;
          picture.ready = true;
        } catch {
          // Served without CORS headers, so WebGL may not read it.
        }
        // The tear needs both pictures.
        if (picture.ready) wake();
        else giveUp();
      };
      img.onerror = () => {
        if (!disposed) giveUp();
      };
      img.src = src;
      picture.img = img;
      return picture;
    });
    const [coverPic, revealPic] = pictures as [
      (typeof pictures)[number],
      (typeof pictures)[number],
    ];

    /* --- Noise: unit 3 --- */
    const channels = [
      makeNoise(NOISE_SIZE, 43, 5, 7),
      makeNoise(NOISE_SIZE, 26, 3, 29),
      makeNoise(NOISE_SIZE, 4, 2, 3),
    ];
    const noise = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
    channels.forEach((data, c) =>
      data.forEach((v, i) => (noise[i * 4 + c] = v)),
    );
    makeTexture(3, gl.REPEAT);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      NOISE_SIZE,
      NOISE_SIZE,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      noise,
    );

    /* --- Tear field: unit 2 --- */
    makeTexture(2);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    let cols = 1;
    let rows = 1;
    let field = new Float32Array(1);
    let bytes = new Uint8Array(1);
    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      cols = Math.ceil(width / CELL);
      rows = Math.ceil(height / CELL);
      field = new Float32Array(cols * rows);
      bytes = new Uint8Array(cols * rows);
      // Resizing clears the canvas, so draw now: waiting for the next frame would flash black.
      cancelAnimationFrame(raf);
      frame(performance.now());
    };

    const stamp = (x: number, y: number, radius: number) => {
      const r = radius / CELL;
      const cx = x / CELL - 0.5;
      const cy = y / CELL - 0.5;
      for (
        let j = Math.max(0, Math.ceil(cy - r));
        j <= Math.min(rows - 1, cy + r);
        j++
      ) {
        for (
          let i = Math.max(0, Math.ceil(cx - r));
          i <= Math.min(cols - 1, cx + r);
          i++
        ) {
          const q = 1 - ((i - cx) ** 2 + (j - cy) ** 2) / (r * r);
          const k = j * cols + i;
          if (q * STAMP_PEAK > field[k]!) field[k] = q * STAMP_PEAK;
        }
      }
    };
    // The outer part of a stamp stays below the threshold, so paint wider than the visible tear.
    const brushRadius = () =>
      (settings.current.brushSize / 2 / Math.sqrt(1 - THRESHOLD / STAMP_PEAK)) *
      Math.min(1, 0.5 + width / 1400);

    /* --- Input --- */
    const target = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };
    let previous: { x: number; y: number } | null = null;
    let hovering = false;
    let hover = 0;

    // Until the hand has loaded, on touch and over links, the normal pointer stays.
    const showHand = (e: PointerEvent, at: { x: number; y: number }) => {
      const hand = handRef.current;
      if (!hand) {
        root.style.cursor = "";
        return;
      }
      const control =
        e.target instanceof Element &&
        e.target.closest("a, button, input, textarea, select, label");
      const visible =
        settings.current.handCursor &&
        e.pointerType === "mouse" &&
        hand.dataset.ready === "true" &&
        !(control && root.contains(control));
      hand.style.translate = `${at.x}px ${at.y}px`; // not transform, which the press scale would shrink
      hand.style.opacity = visible ? "1" : "0";
      root.style.cursor = visible ? "none" : "";
    };
    const pressHand = (pressed: boolean) => {
      if (handRef.current) handRef.current.style.scale = pressed ? "0.94" : "1";
    };

    const locate = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onMove = (e: PointerEvent) => {
      const at = locate(e);
      hovering = true;
      showHand(e, at);
      target.x = (at.x / width) * 2 - 1;
      target.y = (at.y / height) * 2 - 1;
      if (previous) {
        const distance = Math.hypot(at.x - previous.x, at.y - previous.y);
        if (distance <= MAX_JUMP) {
          const steps = Math.max(1, Math.ceil(distance / CELL));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            stamp(
              previous.x + (at.x - previous.x) * t,
              previous.y + (at.y - previous.y) * t,
              brushRadius(),
            );
          }
        }
      }
      previous = at;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const at = locate(e);
      stamp(at.x, at.y, brushRadius() * PRESS_SCALE);
      previous = at;
      pressHand(true);
      wake();
    };
    const onUp = () => pressHand(false);
    const onLeave = () => {
      previous = null;
      hovering = false;
      pressHand(false);
      if (handRef.current) handRef.current.style.opacity = "0";
      root.style.cursor = "";
      wake();
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerdown", onDown, { passive: true });
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointercancel", onLeave);

    /* --- Frame loop --- */
    let openedFor = 0;
    let driftClock = 0;

    function wake() {
      if (disposed || raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function frame(now: number) {
      raf = 0;
      if (disposed || !onScreen || document.hidden || !gl) return;
      if (!pictures.every((p) => p.ready)) return; // an image callback wakes us
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const s = settings.current;
      const reduced = reducedQuery.matches;

      openedFor += dt;
      hover += ((hovering ? 1 : 0) - hover) * (1 - Math.exp(-dt * 3));
      if (!reduced) {
        const follow = 1 - Math.exp(-dt * 3.7);
        parallax.x += (target.x - parallax.x) * follow;
        parallax.y += (target.y - parallax.y) * follow;
        driftClock += dt * (1 - hover * 0.88); // the cover nearly stops while hovered
      }

      /* Heal the field and send it to the GPU. */
      const heal = (dt * (STAMP_PEAK - THRESHOLD)) / Math.max(0.05, s.healTime);
      let healing = false;
      for (let k = 0; k < field.length; k++) {
        const v = field[k]!;
        if (v > 0) {
          field[k] = Math.max(0, v - heal);
          healing = true;
        }
        bytes[k] = field[k]! * 255;
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        cols,
        rows,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        bytes,
      );

      /* Layout, all in px. */
      const radius =
        Math.min(width, height) * s.holeSize * (width < 700 ? 1.2 : 1);
      const holeX = width * s.holePosition[0];
      const holeY = height * s.holePosition[1];

      const coverScale =
        Math.max(width / coverPic.w, height / coverPic.h) * 1.1;
      const coverW = coverPic.w * coverScale;
      const coverH = coverPic.h * coverScale;
      const driftX = reduced ? 0 : Math.sin(driftClock * 0.16) * width * 0.02;
      const driftY = reduced
        ? 0
        : Math.sin(driftClock * 0.11 + 1.3) * height * 0.012;
      const coverX = (width - coverW) / 2 - parallax.x * 10 + driftX;
      const coverY = (height - coverH) / 2 - parallax.y * 6 + driftY;

      // The smallest scale at which the focus sits in the hole and no side shows a gap.
      const fx = Math.min(0.98, Math.max(0.02, s.revealFocus[0]));
      const fy = Math.min(0.98, Math.max(0.02, s.revealFocus[1]));
      const revealScale =
        Math.max(
          holeX / (fx * revealPic.w),
          (width - holeX) / ((1 - fx) * revealPic.w),
          holeY / (fy * revealPic.h),
          (height - holeY) / ((1 - fy) * revealPic.h),
        ) * Math.max(1, s.revealZoom);
      const revealW = revealPic.w * revealScale;
      const revealH = revealPic.h * revealScale;

      const t = reduced ? 1 : Math.min(1, openedFor / OPEN_DURATION);
      const eased = 1 - (1 - t) ** 3;

      /* Draw */
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1i(u.u_cover, 0);
      gl.uniform1i(u.u_reveal, 1);
      gl.uniform1i(u.u_field, 2);
      gl.uniform1i(u.u_noise, 3);
      gl.uniform2f(u.u_res, canvas.width / dpr, canvas.height / dpr);
      gl.uniform1f(u.u_dpr, dpr);
      gl.uniform2f(u.u_fieldSize, cols * CELL, rows * CELL);
      gl.uniform4f(u.u_coverBox, coverX, coverY, coverW, coverH);
      gl.uniform4f(
        u.u_revealBox,
        holeX - revealW * fx,
        holeY - revealH * fy,
        revealW,
        revealH,
      );
      gl.uniform3f(u.u_hole, holeX, holeY, radius);
      gl.uniform1f(u.u_open, 0.25 + 0.75 * eased + hover * HOVER_OPEN);
      gl.uniform3f(u.u_paper, ...hexToRgb(s.paperColor));
      gl.uniform3fv(u.u_coverTone, toneToArray(s.coverTone));
      gl.uniform3fv(u.u_revealTone, toneToArray(s.revealTone));
      gl.uniform2f(u.u_toned, s.coverTone ? 1 : 0, s.revealTone ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";

      // With reduced motion the picture only moves while a tear is healing.
      const settling = Math.abs((hovering ? 1 : 0) - hover) > 0.005;
      if (!reduced || healing || settling) raf = requestAnimationFrame(frame);
    }

    /* --- Lifecycle --- */
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    resize();
    const intersection = new IntersectionObserver((entries) => {
      onScreen = !!entries[entries.length - 1]?.isIntersecting;
      wake();
    });
    intersection.observe(root);
    const onContextLost = () => {
      if (!disposed) giveUp();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    document.addEventListener("visibilitychange", wake);
    reducedQuery.addEventListener("change", wake);
    wakeRef.current = wake;

    return () => {
      disposed = true;
      wakeRef.current = () => {};
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", wake);
      reducedQuery.removeEventListener("change", wake);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointerleave", onLeave);
      root.style.cursor = "";
      root.removeEventListener("pointercancel", onLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      for (const { img } of pictures) if (img) img.onload = img.onerror = null;
      for (const texture of textures) gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [cover, reveal, scene, fallback]);

  const handTone = revealTone?.join() ?? "";
  React.useEffect(() => {
    const canvas = handRef.current;
    if (!canvas || !handCursor) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tone = handTone
        ? (handTone.split(",") as unknown as PaperTearTone)
        : null;
      if (paintHand(canvas, img, tone)) canvas.dataset.ready = "true";
    };
    img.src = HAND.src;
    return () => {
      img.onload = null;
    };
  }, [handCursor, handTone]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative h-full w-full touch-pan-y overflow-hidden",
        className,
      )}
      style={{ backgroundColor: coverTone?.[1], ...style }}
    >
      <div
        ref={hostRef}
        className="absolute inset-0"
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        {fallback && cover && (
          <img src={cover} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      {children && <div className="relative h-full w-full">{children}</div>}
      {handCursor && (
        <canvas
          ref={handRef}
          aria-hidden
          className="pointer-events-none absolute z-10 opacity-0 drop-shadow-[5px_9px_7px_rgba(2,8,45,0.45)] transition-[opacity,scale] duration-150 ease-out"
          style={{
            height: HAND.height,
            width: HAND.height * HAND.aspect,
            left: -HAND.height * HAND.aspect * HAND.tip.x,
            top: -HAND.height * HAND.tip.y,
            transformOrigin: `${HAND.tip.x * 100}% ${HAND.tip.y * 100}%`,
          }}
        />
      )}
    </div>
  );
}
