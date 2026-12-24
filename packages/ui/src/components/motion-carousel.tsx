"use client";

import * as React from "react";

import { cn } from "@workspace/ui/lib/utils";

/*
 * MotionCarousel
 * --------------
 * An endless ribbon of image cards drawn with WebGL2.
 *
 * How it works, in short:
 * - Every card is a finely subdivided quad. The vertex shader bends that quad
 *   in three dimensions: a gentle bow at rest, plus a speed-driven curl, lean
 *   and wave while the ribbon is moving, plus a small ripple and tilt under
 *   the pointer.
 * - The fragment shader cuts the rounded corners with a signed distance
 *   field, crops the image like `object-fit: cover`, splits red and blue a
 *   little when the ribbon moves fast and adds a soft hover highlight.
 * - The floor is one full-screen triangle that casts a ray per pixel onto a
 *   horizontal plane and draws an anti-aliased grid that fades with distance.
 * - Motion is a single scroll value (`pos`, in px). Dragging writes to it
 *   directly, a release keeps the throw velocity and lets friction eat it, and
 *   a click or arrow key starts a spring towards a card.
 *
 * Without WebGL2 it falls back to a plain horizontally scrolling strip.
 */

export interface MotionCarouselItem {
  src: string;
  alt?: string;
  href?: string;
}

export interface MotionCarouselProps {
  /** Images to show. Card widths follow each image's aspect ratio. */
  items?: MotionCarouselItem[];
  /** Card height as a fraction of the container height. */
  cardHeight?: number;
  /** Upper limit for the card height, in px. */
  maxCardHeight?: number;
  /** Space between cards, in px. */
  gap?: number;
  /** Card corner radius, in px. */
  radius?: number;
  /** Background colour behind the ribbon. Transparent sits on the host surface. */
  background?: string;
  /** Draw the perspective grid floor. */
  floor?: boolean;
  /** Any CSS colour for the floor lines. */
  floorColor?: string;
  /** Auto-scroll speed in px per second. 0 turns it off. */
  drift?: number;
  /** How deeply the ribbon bows away from the camera at rest (0 to 1). */
  curve?: number;
  className?: string;
  style?: React.CSSProperties;
}

const photo = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;

const DEFAULT_ITEMS: MotionCarouselItem[] = [
  { src: photo("1734792314921-e2ab82d18921", 640, 900), alt: "Glossy blue swirl on black" },
  { src: photo("1706101299176-292d8c5e470e", 720, 960), alt: "Translucent blue glass in soft light" },
  { src: photo("1741277938635-dd700ca5fcde", 760, 960), alt: "Iridescent chrome ribbons" },
  { src: photo("1627637819794-fba32f82be16", 640, 820), alt: "Layered blue fins on deep navy" },
  { src: photo("1650943574955-ac02c65cfc71", 720, 960), alt: "Spiral of dark blades with teal edges" },
  { src: photo("1794155532314-b0df9384c5dd", 640, 900), alt: "Glossy blue liquid ripples" },
  { src: photo("1771599940657-f9f151abed45", 640, 860), alt: "Iridescent glass torus on black" },
  { src: photo("1759583545970-0106ff47353f", 760, 960), alt: "Dark glass structure with reflections" },
  { src: photo("1779082550299-4fc2eb5fee89", 640, 820), alt: "Blue glass curves on black" },
  { src: photo("1775887065658-988ef1c262c6", 720, 960), alt: "Iridescent curves on black" },
];

/* ------------------------------------------------------------------ */
/* Tuned constants. All of these were set by eye.                      */
/* ------------------------------------------------------------------ */

const FOV = (30 * Math.PI) / 180; // vertical field of view
const RIBBON_ROLL = 0.024; // the ribbon rises slightly to the right (rad)
const RIBBON_YAW = 0.05; // ...and its right side sits a little further back (rad)
const BOW = 0.3; // depth of the rest bow, per unit of `curve`
const CURL = 0.22; // how far the outer cards swing forward at full speed
const CLOTH = 0.22; // depth of the cloth flutter at full speed, as a fraction of card height
const EDGE = 0.045; // in-plane edge wobble at full speed, as a fraction of card height
const LEAN = 0.025; // slight shear in the direction of travel at full speed
const SPEED_SCALE = 1800; // px/s that counts as "fast"
const FRICTION = 2.1; // momentum decay per second (higher stops sooner)
const SPRING_STIFFNESS = 70; // click / arrow-key glide
const SPRING_DAMPING = 2 * Math.sqrt(SPRING_STIFFNESS); // critically damped
const RIPPLE_AMPLITUDE = 11; // px of hover ripple
const HOVER_TILT = 0.09; // rad of hover tilt at the card edge
const PARALLAX = { x: 0.045, y: 0.03 }; // rad of camera swing from the pointer
const INTRO_DURATION = 1.9; // s
const WHEEL_SPEED = 1.2; // ribbon px per wheel px
const CLICK_SLOP = 6; // px a press may move and still count as a click
const SEGMENTS_X = 32;
const SEGMENTS_Y = 18;

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const CARD_VERT = /* glsl */ `#version 300 es
in vec2 a_pos;               // -0.5..0.5 grid over the card

uniform mat4 u_viewProj;
uniform mat4 u_model;
uniform vec2 u_size;         // card size in px
uniform float u_center;      // card centre along the ribbon, px from the active spot
uniform float u_halfW;       // half the viewport width in px
uniform float u_curve;       // rest bow
uniform float u_vel;         // signed speed, roughly -1..1
uniform float u_time;
uniform vec3 u_hover;        // pointer in card px (y up) + hover amount
uniform vec2 u_tilt;         // hover tilt around y and x
uniform float u_ripple;      // ripple amplitude in px

out vec2 v_local;
out vec2 v_uv;

void main() {
  vec2 local = a_pos * u_size;
  v_local = local;
  v_uv = vec2(a_pos.x + 0.5, 0.5 - a_pos.y);

  // Ripple: rings that travel outwards from the pointer.
  vec3 p = vec3(local, 0.0);
  float d = length(local - u_hover.xy);
  p.z += u_hover.z * u_ripple * sin(d * 0.045 - u_time * 6.0) * exp(-d * 0.0045);

  // Tilt around the card centre.
  float cy = cos(u_tilt.x), sy = sin(u_tilt.x);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  float cx = cos(u_tilt.y), sx = sin(u_tilt.y);
  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);

  // Place it on the ribbon and bend the ribbon.
  float s = u_center + p.x;
  float n = clamp(s / u_halfW, -2.6, 2.6);
  float n2 = n * n;
  float speed = abs(u_vel);

  float z = p.z - u_curve * ${BOW.toFixed(3)} * u_halfW * n2   // bow away at rest
          + speed * ${CURL.toFixed(3)} * u_halfW * n2;         // ends curl forward with speed

  // Cloth: while moving, the ribbon flutters like fabric in the wind. Two
  // travelling waves push the surface in and out of the screen (perspective
  // turns that into wavy edges), and a smaller pair nudges it in the plane
  // so the outlines wobble too. The waves run in the direction of travel.
  float dir = u_vel < 0.0 ? -1.0 : 1.0;
  float t = u_time * dir;
  float h = u_size.y;
  z += speed * h * ${CLOTH.toFixed(3)} * (
         0.65 * sin(s * 0.0062 + p.y * 0.0045 - t * 3.1) +
         0.35 * sin(s * 0.0115 - p.y * 0.0070 - t * 2.2 + 1.3));
  vec2 xy = vec2(s, p.y);
  xy.y += speed * h * ${EDGE.toFixed(3)} * sin(s * 0.0080 - t * 2.6);
  xy.x += speed * h * ${EDGE.toFixed(3)} * 0.6 * sin(p.y * 0.0120 + s * 0.0030 - t * 2.3);
  xy.x -= u_vel * p.y * ${LEAN.toFixed(3)};    // a hint of drag-lean

  gl_Position = u_viewProj * u_model * vec4(xy, z, 1.0);
}`;

const CARD_FRAG = /* glsl */ `#version 300 es
precision highp float;

in vec2 v_local;
in vec2 v_uv;

uniform sampler2D u_tex;
uniform float u_hasTex;
uniform vec3 u_tint;         // placeholder colour while loading / on error
uniform vec2 u_size;
uniform float u_radius;
uniform vec2 u_uvScale;      // object-fit: cover
uniform float u_vel;
uniform vec3 u_hover;
uniform float u_alpha;

out vec4 outColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float sd = roundedBox(v_local, u_size * 0.5, u_radius);
  float aa = max(fwidth(sd), 0.0001);
  float coverage = 1.0 - smoothstep(-aa, aa, sd);
  if (coverage <= 0.0) discard;

  vec2 uv = (v_uv - 0.5) * u_uvScale + 0.5;
  vec3 col;
  if (u_hasTex > 0.5) {
    // Red and blue drift apart a little when the ribbon is moving.
    vec2 split = vec2(u_vel * 0.006, 0.0);
    col.r = texture(u_tex, uv + split).r;
    col.g = texture(u_tex, uv).g;
    col.b = texture(u_tex, uv - split).b;
  } else {
    col = mix(u_tint * 0.45, u_tint, v_uv.y);
  }

  // Soft light where the pointer is.
  float d = length(v_local - u_hover.xy);
  float glow = exp(-(d * d) / (u_size.y * u_size.y * 0.05));
  col += u_hover.z * 0.14 * glow;

  float a = coverage * u_alpha;
  outColor = vec4(col * a, a);
}`;

const FLOOR_VERT = /* glsl */ `#version 300 es
in vec2 a_pos;
out vec2 v_ndc;
void main() {
  v_ndc = a_pos;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FLOOR_FRAG = /* glsl */ `#version 300 es
precision highp float;

in vec2 v_ndc;

uniform mat3 u_camRot;       // view space -> world space rotation
uniform vec3 u_camPos;
uniform vec2 u_tanHalf;      // tan(fov/2) * aspect, tan(fov/2)
uniform float u_floorY;
uniform float u_cell;
uniform float u_fade;        // distance over which the grid fades out
uniform vec4 u_color;        // premultiplied later
uniform float u_alpha;

out vec4 outColor;

void main() {
  vec3 dir = normalize(u_camRot * vec3(v_ndc * u_tanHalf, -1.0));
  if (dir.y > -0.0005) discard;
  float t = (u_floorY - u_camPos.y) / dir.y;
  vec3 hit = u_camPos + dir * t;

  vec2 g = hit.xz / u_cell;
  vec2 w = fwidth(g);
  vec2 lines = abs(fract(g - 0.5) - 0.5) / max(w, 1e-4);
  float line = 1.0 - min(min(lines.x, lines.y), 1.0);
  // Thin out where the cells get smaller than a couple of pixels.
  line *= 1.0 - smoothstep(0.25, 0.6, max(w.x, w.y));

  float dist = length(hit.xz - u_camPos.xz);
  float fade = exp(-dist / u_fade);

  float a = min(1.0, line * fade * u_color.a * 1.8) * u_alpha;
  outColor = vec4(u_color.rgb * a, a);
}`;

/* ------------------------------------------------------------------ */
/* Small matrix helpers (column-major, like WebGL expects)             */
/* ------------------------------------------------------------------ */

type Mat4 = Float32Array;

function perspective(fovy: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r]! * b[c * 4 + k]!;
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

function rotation(axis: "x" | "y" | "z", angle: number): Mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if (axis === "x") {
    m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
  } else if (axis === "y") {
    m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
  } else {
    m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
  }
  return m;
}

function translation(x: number, y: number, z: number): Mat4 {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}

/** Project a world point to CSS pixels inside the canvas. */
function project(m: Mat4, x: number, y: number, z: number, w: number, h: number) {
  const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
  const cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
  const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
  return { x: ((cx / cw) * 0.5 + 0.5) * w, y: (0.5 - (cy / cw) * 0.5) * h };
}

/* ------------------------------------------------------------------ */
/* GL helpers                                                          */
/* ------------------------------------------------------------------ */

function compile(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const;
  for (const [type, src] of shaders) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "shader error");
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "link error");
  }
  return program;
}

function uniforms(gl: WebGL2RenderingContext, program: WebGLProgram, names: string[]) {
  const out: Record<string, WebGLUniformLocation | null> = {};
  for (const name of names) out[name] = gl.getUniformLocation(program, name);
  return out;
}

/** Resolve any CSS colour to [r, g, b, a] in 0..1 using a 1px canvas. */
function parseColor(color: string): [number, number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [1, 1, 1, 0.08];
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (!a) return [0, 0, 0, 0];
  // getImageData returns un-premultiplied values.
  return [r! / 255, g! / 255, b! / 255, a / 255];
}

const wrap = (value: number, length: number) =>
  ((((value + length / 2) % length) + length) % length) - length / 2;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function MotionCarousel({
  items = DEFAULT_ITEMS,
  cardHeight = 0.6,
  maxCardHeight = 650,
  gap = 12,
  radius = 20,
  background = "transparent",
  floor = true,
  floorColor = "rgba(128, 128, 128, 0.2)",
  drift = 0,
  curve = 0.2,
  className,
  style,
}: MotionCarouselProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = React.useState(false);
  const [activeLabel, setActiveLabel] = React.useState("");

  // Props that may change every render are read by the render loop through a
  // ref, so changing them never tears down the WebGL context.
  const settings = React.useRef({ cardHeight, maxCardHeight, gap, radius, floor, floorColor, drift, curve });
  settings.current = { cardHeight, maxCardHeight, gap, radius, floor, floorColor, drift, curve };

  // Only restart the scene when the actual image list changes.
  const itemsKey = items.map((item) => `${item.src}|${item.href ?? ""}|${item.alt ?? ""}`).join("\n");
  const itemsRef = React.useRef(items);
  itemsRef.current = items;

  React.useEffect(() => {
    const root = rootRef.current;
    const list = itemsRef.current;
    if (!root || list.length === 0) return;

    // A fresh canvas per run: the cleanup releases the old context with
    // loseContext(), and getContext() on that same canvas would hand back the
    // dead context when the effect re-runs (back navigation, Strict Mode).
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 block h-full w-full";
    root.prepend(canvas);

    // Typed as non-null so the hoisted helpers below keep the type; checked right away.
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true })!;
    if (!gl) {
      canvas.remove();
      setFallback(true);
      return;
    }

    let cardProgram: WebGLProgram;
    let floorProgram: WebGLProgram;
    try {
      cardProgram = compile(gl, CARD_VERT, CARD_FRAG);
      floorProgram = compile(gl, FLOOR_VERT, FLOOR_FRAG);
    } catch (error) {
      console.warn("MotionCarousel: falling back to a plain strip.", error);
      canvas.remove();
      setFallback(true);
      return;
    }

    const cardU = uniforms(gl, cardProgram, [
      "u_viewProj", "u_model", "u_size", "u_center", "u_halfW", "u_curve", "u_vel", "u_time",
      "u_hover", "u_tilt", "u_ripple", "u_tex", "u_hasTex", "u_tint", "u_radius", "u_uvScale", "u_alpha",
    ]);
    const floorU = uniforms(gl, floorProgram, [
      "u_camRot", "u_camPos", "u_tanHalf", "u_floorY", "u_cell", "u_fade", "u_color", "u_alpha",
    ]);

    /* --- Geometry: one subdivided unit quad shared by every card --- */
    const verts: number[] = [];
    for (let y = 0; y <= SEGMENTS_Y; y++) {
      for (let x = 0; x <= SEGMENTS_X; x++) verts.push(x / SEGMENTS_X - 0.5, y / SEGMENTS_Y - 0.5);
    }
    const indices: number[] = [];
    for (let y = 0; y < SEGMENTS_Y; y++) {
      for (let x = 0; x < SEGMENTS_X; x++) {
        const i = y * (SEGMENTS_X + 1) + x;
        indices.push(i, i + 1, i + SEGMENTS_X + 1, i + 1, i + SEGMENTS_X + 2, i + SEGMENTS_X + 1);
      }
    }
    const cardVao = gl.createVertexArray();
    gl.bindVertexArray(cardVao);
    const cardVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cardVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const cardLoc = gl.getAttribLocation(cardProgram, "a_pos");
    gl.enableVertexAttribArray(cardLoc);
    gl.vertexAttribPointer(cardLoc, 2, gl.FLOAT, false, 0, 0);
    const cardIbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cardIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const floorVao = gl.createVertexArray();
    gl.bindVertexArray(floorVao);
    const floorVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, floorVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const floorLoc = gl.getAttribLocation(floorProgram, "a_pos");
    gl.enableVertexAttribArray(floorLoc);
    gl.vertexAttribPointer(floorLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    /* --- Textures --- */
    type Slot = { tex: WebGLTexture | null; aspect: number; ready: boolean; settled: boolean; tint: [number, number, number] };
    const slots: Slot[] = list.map((_, i) => {
      const hue = (i * 47) % 360;
      const c = `hsl(${hue} 18% 26%)`;
      const [r, g, b] = parseColor(c);
      return { tex: null, aspect: 0.75, ready: false, settled: false, tint: [r, g, b] };
    });
    const images = list.map((item, i) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => {
        const slot = slots[i]!;
        slot.settled = true;
        if (disposed || !img.naturalWidth) return;
        slot.aspect = img.naturalWidth / img.naturalHeight;
        try {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          slot.tex = tex;
          slot.ready = true;
        } catch {
          // Tainted (no CORS headers): keep the gradient placeholder.
        }
        wake();
      };
      img.onerror = () => {
        slots[i]!.settled = true;
        wake();
      };
      img.src = item.src;
      return img;
    });

    /* --- State --- */
    // Loop bookkeeping, declared first because image and resize callbacks use it.
    let raf = 0;
    let last = 0;
    let disposed = false;
    let lastLabel = "";
    let onScreen = false;
    let placed = false;
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reducedQuery.matches;

    let width = 1;
    let height = 1;
    let pos = 0; // scroll along the ribbon, px
    let vel = 0; // momentum, px/s
    let glideTarget: number | null = null;
    let springVel = 0;
    let shownPos = 0; // pos plus the intro offset; what is actually drawn
    let lastShown = Number.NaN;
    let smoothVel = 0; // px/s, smoothed, drives every speed effect
    let time = 0;

    let introStart = -1; // seconds; -1 until images are ready and we are visible
    const mountedAt = performance.now();

    const pointer = { x: 0.5, y: 0.5, inside: false }; // normalised
    const parallax = { x: 0, y: 0 };
    const hover = { card: -1, x: 0, y: 0, amount: 0, tiltX: 0, tiltY: 0 };

    let drag: null | {
      id: number;
      startX: number;
      startY: number;
      startPos: number;
      moved: boolean;
      samples: { t: number; x: number }[];
    } = null;

    // Cards laid out along the ribbon. The item list is repeated until the
    // ribbon is comfortably wider than the screen so the loop never shows.
    type Card = { item: number; center: number; w: number };
    let cards: Card[] = [];
    let ribbonLength = 1;
    let cardH = 1;
    let viewProj: Mat4 = new Float32Array(16);
    let model: Mat4 = new Float32Array(16);
    let pv: Mat4 = new Float32Array(16);
    let camDistance = 1;
    let activeCard = 0;

    function layout() {
      const s = settings.current;
      cardH = Math.max(40, Math.min(height * s.cardHeight, s.maxCardHeight));
      const maxW = width * 0.82;
      const base = list.map((_, i) => Math.min(cardH * slots[i]!.aspect, maxW));
      const oneLoop = base.reduce((sum, w) => sum + w + s.gap, 0);
      const copies = Math.max(1, Math.ceil((width * 2.6) / oneLoop));
      cards = [];
      let x = 0;
      for (let c = 0; c < copies; c++) {
        for (let i = 0; i < list.length; i++) {
          const w = base[i]!;
          cards.push({ item: i, center: x + w / 2, w });
          x += w + s.gap;
        }
      }
      ribbonLength = x;
    }

    /** Where card j sits relative to the active spot for a given scroll. */
    const offsetOf = (j: number, at: number) => wrap(cards[j]!.center - at, ribbonLength);

    function nearestCard(at: number) {
      let best = 0;
      let bestD = Infinity;
      for (let j = 0; j < cards.length; j++) {
        const d = Math.abs(offsetOf(j, at));
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      }
      return best;
    }

    function updateCamera() {
      camDistance = height / 2 / Math.tan(FOV / 2);
      const proj = perspective(FOV, width / height, 10, camDistance * 6);
      const view = multiply(
        translation(0, 0, -camDistance),
        multiply(rotation("x", parallax.y), rotation("y", parallax.x)),
      );
      viewProj = multiply(proj, view);
      // On narrow screens the lean would push cards off-screen, so ease it out.
      const k = Math.min(1, width / 900);
      model = multiply(rotation("z", RIBBON_ROLL * k), rotation("y", RIBBON_YAW * k));
      pv = multiply(viewProj, model);
    }

    /** Screen-space box of a card at its rest pose, for hit testing. */
    function cardBox(j: number) {
      const c = cards[j]!;
      const s = settings.current;
      const halfW = width / 2;
      const bow = (x: number) => {
        const n = Math.max(-2.6, Math.min(2.6, x / halfW));
        return -s.curve * BOW * halfW * n * n;
      };
      const center = offsetOf(j, shownPos);
      const l = center - c.w / 2;
      const r = center + c.w / 2;
      const left = project(pv, l, 0, bow(l), width, height);
      const right = project(pv, r, 0, bow(r), width, height);
      const top = project(pv, center, cardH / 2, bow(center), width, height);
      const bottom = project(pv, center, -cardH / 2, bow(center), width, height);
      return { left: left.x, right: right.x, top: top.y, bottom: bottom.y, center };
    }

    function hitTest(px: number, py: number) {
      for (let j = 0; j < cards.length; j++) {
        if (Math.abs(offsetOf(j, shownPos)) > width * 1.5) continue;
        const b = cardBox(j);
        if (px >= b.left && px <= b.right && py >= b.top && py <= b.bottom) {
          return { card: j, u: (px - b.left) / (b.right - b.left), v: (py - b.top) / (b.bottom - b.top) };
        }
      }
      return null;
    }

    function glideTo(j: number, from = glideTarget ?? pos) {
      const target = from + offsetOf(j, from);
      if (reduced) {
        pos = target;
        vel = 0;
        glideTarget = null;
        return;
      }
      vel = 0;
      springVel = glideTarget === null ? 0 : springVel;
      glideTarget = target;
    }

    function openCard(j: number) {
      const href = list[cards[j]!.item]?.href;
      if (href) window.location.assign(href);
    }

    /* --- Sizing --- */
    function resize() {
      const rect = root!.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      wake();
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    resize();

    /* --- Input --- */
    const local = (e: { clientX: number; clientY: number }) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      const p = local(e);
      drag = { id: e.pointerId, startX: p.x, startY: p.y, startPos: pos, moved: false, samples: [{ t: e.timeStamp, x: p.x }] };
      vel = 0;
      glideTarget = null;
      canvas!.setPointerCapture(e.pointerId);
      wake();
    }

    function onPointerMove(e: PointerEvent) {
      const p = local(e);
      pointer.x = p.x / width;
      pointer.y = p.y / height;
      pointer.inside = true;
      if (drag && e.pointerId === drag.id) {
        const dx = p.x - drag.startX;
        if (!drag.moved && Math.hypot(dx, p.y - drag.startY) > CLICK_SLOP) drag.moved = true;
        if (drag.moved) pos = drag.startPos - dx;
        drag.samples.push({ t: e.timeStamp, x: p.x });
        while (drag.samples.length > 2 && e.timeStamp - drag.samples[0]!.t > 100) drag.samples.shift();
      }
      wake();
    }

    function onPointerUp(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return;
      const p = local(e);
      if (drag.moved) {
        const first = drag.samples[0]!;
        const dt = (e.timeStamp - first.t) / 1000;
        if (dt > 0.001 && e.timeStamp - drag.samples[drag.samples.length - 1]!.t < 80) {
          vel = Math.max(-9000, Math.min(9000, -(p.x - first.x) / dt));
        }
      } else if (e.type === "pointerup") {
        const hit = hitTest(p.x, p.y);
        if (hit) {
          const settled = glideTarget === null && Math.abs(offsetOf(hit.card, pos)) < cards[hit.card]!.w * 0.25;
          if (hit.card === activeCard && settled) openCard(hit.card);
          else glideTo(hit.card, pos);
        }
      }
      drag = null;
      // Touch has no hover, so forget the pointer once the finger lifts.
      if (e.pointerType !== "mouse") pointer.inside = false;
      wake();
    }

    function onPointerLeave(e: PointerEvent) {
      if (e.pointerType === "mouse") pointer.inside = false;
    }

    function onWheel(e: WheelEvent) {
      // Any wheel or trackpad scroll moves the ribbon, whichever axis is
      // dominant. Steps are fed into the glide spring so a notched mouse
      // wheel slides smoothly instead of jumping.
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      vel = 0;
      const delta = d * scale * WHEEL_SPEED;
      if (reduced) {
        glideTarget = null;
        pos += delta;
      } else {
        glideTarget = (glideTarget ?? pos) + delta;
      }
      wake();
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const from = glideTarget ?? pos;
        const current = nearestCard(from);
        const step = e.key === "ArrowRight" ? 1 : -1;
        glideTo((current + step + cards.length) % cards.length, from);
        wake();
      } else if (e.key === "Enter") {
        openCard(activeCard);
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("keydown", onKeyDown);

    const onReducedChange = () => {
      reduced = reducedQuery.matches;
      wake();
    };
    reducedQuery.addEventListener("change", onReducedChange);

    /* --- Visibility: only animate while on screen and the tab is shown --- */
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting;
      wake();
    });
    intersection.observe(root);
    const onVisibility = () => wake();
    document.addEventListener("visibilitychange", onVisibility);

    /* --- Context loss: hand over to the fallback strip --- */
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    /* --- Frame loop --- */

    function wake() {
      if (disposed || raf || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function frame(now: number) {
      raf = 0;
      if (disposed || !onScreen || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
      last = now;
      time += dt;
      const s = settings.current;

      layout();
      if (!placed) {
        // Start with the first card resting on the active spot.
        placed = true;
        pos = cards[0]!.center;
      }

      /* Intro: wait for the images (or 1.5 s), then slide in from the right. */
      if (introStart < 0 && (slots.every((x) => x.settled) || now - mountedAt > 1500)) {
        introStart = time;
      }
      let introOffset = width * 1.3;
      let fade = 0;
      if (introStart >= 0) {
        const t = reduced ? 1 : Math.min(1, (time - introStart) / INTRO_DURATION);
        const eased = 1 - Math.pow(1 - t, 4);
        introOffset = width * 1.3 * (1 - eased);
        fade = Math.min(1, reduced ? 1 : (time - introStart) / 0.5);
      }

      /* Physics */
      if (!drag) {
        if (glideTarget !== null) {
          const force = SPRING_STIFFNESS * (glideTarget - pos) - SPRING_DAMPING * springVel;
          springVel += force * dt;
          pos += springVel * dt;
          if (Math.abs(glideTarget - pos) < 0.3 && Math.abs(springVel) < 4) {
            pos = glideTarget;
            glideTarget = null;
            springVel = 0;
          }
        } else if (vel !== 0) {
          pos += vel * dt;
          vel *= Math.exp(-FRICTION * dt);
          if (Math.abs(vel) < 4) vel = 0;
        }
        if (s.drift && !reduced && hover.card < 0 && glideTarget === null && fade >= 1) {
          pos += s.drift * dt;
        }
      }
      shownPos = pos - introOffset;
      const rawVel = Number.isNaN(lastShown) ? 0 : (shownPos - lastShown) / dt;
      lastShown = shownPos;
      smoothVel += (rawVel - smoothVel) * (1 - Math.exp(-dt * 9));
      if (Math.abs(smoothVel) < 0.5) smoothVel = 0;
      const speed = reduced ? 0 : Math.tanh(smoothVel / SPEED_SCALE);

      /* Camera parallax follows the pointer. */
      const px = pointer.inside && !reduced ? pointer.x - 0.5 : 0;
      const py = pointer.inside && !reduced ? pointer.y - 0.5 : 0;
      const ease = 1 - Math.exp(-dt * 3);
      parallax.x += (px * PARALLAX.x - parallax.x) * ease;
      parallax.y += (py * PARALLAX.y - parallax.y) * ease;
      updateCamera();

      /* Hover */
      activeCard = nearestCard(glideTarget ?? pos);
      const hit = pointer.inside && !drag ? hitTest(pointer.x * width, pointer.y * height) : null;
      const hoverEase = 1 - Math.exp(-dt * 8);
      if (hit) {
        if (hit.card !== hover.card) {
          hover.amount = hover.card < 0 ? hover.amount : 0;
          hover.card = hit.card;
          hover.x = (hit.u - 0.5) * cards[hit.card]!.w;
          hover.y = (0.5 - hit.v) * cardH;
        }
        const c = cards[hit.card]!;
        hover.x += ((hit.u - 0.5) * c.w - hover.x) * hoverEase;
        hover.y += ((0.5 - hit.v) * cardH - hover.y) * hoverEase;
        hover.amount += (1 - hover.amount) * (1 - Math.exp(-dt * 5));
        hover.tiltX += ((hit.u - 0.5) * 2 * HOVER_TILT - hover.tiltX) * hoverEase;
        hover.tiltY += (-(0.5 - hit.v) * 2 * HOVER_TILT * 0.6 - hover.tiltY) * hoverEase;
      } else {
        hover.amount += (0 - hover.amount) * (1 - Math.exp(-dt * 4));
        hover.tiltX += (0 - hover.tiltX) * hoverEase;
        hover.tiltY += (0 - hover.tiltY) * hoverEase;
        if (hover.amount < 0.01) hover.card = -1;
      }
      canvas!.style.cursor = drag?.moved ? "grabbing" : hit ? "pointer" : "grab";

      /* Draw */
      gl.viewport(0, 0, canvas!.width, canvas!.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      if (s.floor) {
        const color = floorColorCache.get(s.floorColor);
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(floorProgram);
        gl.bindVertexArray(floorVao);
        // Camera rotation as view -> world (transpose of the view rotation).
        const rot = multiply(rotation("x", parallax.y), rotation("y", parallax.x));
        const camRot = new Float32Array([
          rot[0]!, rot[4]!, rot[8]!,
          rot[1]!, rot[5]!, rot[9]!,
          rot[2]!, rot[6]!, rot[10]!,
        ]);
        const camPos = [
          camRot[6]! * camDistance,
          camRot[7]! * camDistance,
          camRot[8]! * camDistance,
        ];
        const tanHalf = Math.tan(FOV / 2);
        gl.uniformMatrix3fv(floorU.u_camRot!, false, camRot);
        gl.uniform3f(floorU.u_camPos!, camPos[0]!, camPos[1]!, camPos[2]!);
        gl.uniform2f(floorU.u_tanHalf!, tanHalf * (width / height), tanHalf);
        gl.uniform1f(floorU.u_floorY!, -cardH * 0.56);
        gl.uniform1f(floorU.u_cell!, cardH * 0.46);
        gl.uniform1f(floorU.u_fade!, camDistance * 1.4);
        gl.uniform4f(floorU.u_color!, color[0], color[1], color[2], color[3]);
        gl.uniform1f(floorU.u_alpha!, fade);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(cardProgram);
      gl.bindVertexArray(cardVao);
      gl.uniformMatrix4fv(cardU.u_viewProj!, false, viewProj);
      gl.uniformMatrix4fv(cardU.u_model!, false, model);
      gl.uniform1f(cardU.u_halfW!, width / 2);
      gl.uniform1f(cardU.u_curve!, s.curve);
      gl.uniform1f(cardU.u_vel!, speed);
      gl.uniform1f(cardU.u_time!, time);
      gl.uniform1f(cardU.u_radius!, s.radius);
      gl.uniform1f(cardU.u_alpha!, fade);
      gl.uniform1f(cardU.u_ripple!, reduced ? 0 : RIPPLE_AMPLITUDE);
      gl.uniform1i(cardU.u_tex!, 0);
      gl.activeTexture(gl.TEXTURE0);

      const reach = width * 1.4;
      for (let j = 0; j < cards.length; j++) {
        const c = cards[j]!;
        const center = offsetOf(j, shownPos);
        if (Math.abs(center) - c.w / 2 > reach) continue;
        const slot = slots[c.item]!;
        const isHover = j === hover.card;
        gl.uniform2f(cardU.u_size!, c.w, cardH);
        gl.uniform1f(cardU.u_center!, center);
        gl.uniform3f(cardU.u_hover!, isHover ? hover.x : 0, isHover ? hover.y : 0, isHover ? hover.amount : 0);
        gl.uniform2f(
          cardU.u_tilt!,
          isHover && !reduced ? hover.tiltX * hover.amount : 0,
          isHover && !reduced ? hover.tiltY * hover.amount : 0,
        );
        // Crop like object-fit: cover when the card was clamped narrower.
        const cardAspect = c.w / cardH;
        const fit = cardAspect / slot.aspect;
        gl.uniform2f(cardU.u_uvScale!, fit < 1 ? fit : 1, fit < 1 ? 1 : 1 / fit);
        gl.uniform1f(cardU.u_hasTex!, slot.ready ? 1 : 0);
        gl.uniform3f(cardU.u_tint!, slot.tint[0], slot.tint[1], slot.tint[2]);
        gl.bindTexture(gl.TEXTURE_2D, slot.ready ? slot.tex : null);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.bindVertexArray(null);

      /* Screen-reader label for the active card */
      const label = list[cards[activeCard]!.item]?.alt ?? "";
      const text = `Image ${cards[activeCard]!.item + 1} of ${list.length}${label ? `: ${label}` : ""}`;
      if (text !== lastLabel) {
        lastLabel = text;
        setActiveLabel(text);
      }

      /* Keep going while anything is still moving. */
      const busy =
        introStart < 0 ||
        fade < 1 ||
        introOffset > 0.5 ||
        !!drag ||
        glideTarget !== null ||
        vel !== 0 ||
        smoothVel !== 0 ||
        (s.drift !== 0 && !reduced) ||
        hover.amount > 0.001 ||
        pointer.inside ||
        Math.abs(parallax.x) > 1e-4 ||
        Math.abs(parallax.y) > 1e-4;
      if (busy) raf = requestAnimationFrame(frame);
    }

    // Parse the floor colour once per distinct value.
    const floorColorCache = {
      key: "",
      value: [1, 1, 1, 0.08] as [number, number, number, number],
      get(color: string) {
        if (color !== this.key) {
          this.key = color;
          this.value = parseColor(color);
        }
        return this.value;
      },
    };

    wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedQuery.removeEventListener("change", onReducedChange);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      root.removeEventListener("keydown", onKeyDown);
      for (const img of images) {
        img.onload = null;
        img.onerror = null;
      }
      for (const slot of slots) if (slot.tex) gl.deleteTexture(slot.tex);
      gl.deleteBuffer(cardVbo);
      gl.deleteBuffer(cardIbo);
      gl.deleteBuffer(floorVbo);
      gl.deleteVertexArray(cardVao);
      gl.deleteVertexArray(floorVao);
      gl.deleteProgram(cardProgram);
      gl.deleteProgram(floorProgram);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [itemsKey, fallback]);

  if (fallback) {
    return (
      <div
        className={cn("relative flex h-full w-full items-center overflow-hidden", className)}
        style={{ background, ...style }}
      >
        <div
          className="flex h-full w-full snap-x snap-mandatory items-center overflow-x-auto px-[10%] [scrollbar-width:none]"
          style={{ gap }}
        >
          {items.map((item, i) => {
            const image = (
              <img
                src={item.src}
                alt={item.alt ?? ""}
                draggable={false}
                className="h-full w-auto max-w-none object-cover"
                style={{ borderRadius: radius }}
              />
            );
            return (
              <div
                key={`${item.src}-${i}`}
                className="shrink-0 snap-center"
                style={{ height: `min(${cardHeight * 100}%, ${maxCardHeight}px)` }}
              >
                {item.href ? (
                  <a href={item.href} className="block h-full rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                    {image}
                  </a>
                ) : (
                  image
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Image carousel. Use the left and right arrow keys to move."
      tabIndex={0}
      className={cn(
        "relative h-full w-full touch-pan-y select-none overflow-hidden outline-none",
        "focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset",
        className,
      )}
      style={{ background, ...style }}
    >
      <p className="sr-only" aria-live="polite">
        {activeLabel}
      </p>
    </div>
  );
}
