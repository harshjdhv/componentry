"use client";

import * as React from "react";
import { cn } from "@workspace/ui/lib/utils";

/*
 * Aurora Flow
 * -----------
 * Technique: "glowing level sets".
 *
 * We build one smooth scalar field F(p, t) out of two simple shapes: a large
 * ellipse sitting low in the frame and a vertical line on the left. A smooth
 * union of the two gives a single curve that sweeps across the bottom and
 * curls up the left side. A slow sinusoidal domain warp bends that curve over
 * time so it breathes, folds and crosses itself.
 *
 * The light is drawn around the zero contour of F. Dividing F by the length
 * of its gradient turns it into an approximate distance to the curve, which
 * we feed into two falloffs: a narrow core (white-cyan) and a broad haze
 * (blue) that only spills outwards, which leaves a dark hollow inside.
 *
 * The same field is sampled again a little in the past, a few times. Each of
 * those echoes is fainter and wider, so the ribbon gets streaky trails that
 * follow its motion. All light is accumulated as energy and tone mapped with
 * 1 - exp(-x), so the highlights roll off softly instead of clipping, and a
 * tiny bit of noise is added at the end to hide 8-bit banding.
 *
 * The cursor swirl happens before any of this: pixels near the pointer are
 * rotated around it (strongest in the middle, fading out by `reach`) and
 * nudged against the pointer's velocity, so the light twists and drags.
 */

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 uRes;       // canvas size in device px
uniform float uTime;     // seconds, already scaled by speed
uniform float uScale;    // size / 100
uniform float uAngle;    // radians
uniform vec3 uBg;
uniform vec3 uColor1;    // haze
uniform vec3 uColor2;    // highlight
uniform float uLight;    // 1 on light backgrounds
uniform vec2 uMouse;     // device px, y up
uniform vec2 uVel;       // device px per second, smoothed
uniform float uSwirl;    // swirl angle in radians (already eased in/out)
uniform float uReach;    // swirl radius in device px

out vec4 outColor;

// A few layered sines push the plane around. Cheap and very smooth.
vec2 warp(vec2 p, float t) {
  p += vec2(
    0.22 * sin(p.y * 1.40 + t * 0.90) + 0.12 * sin(p.y * 2.70 - p.x * 1.10 - t * 0.60),
    0.20 * sin(p.x * 1.25 - t * 0.75) + 0.10 * sin(p.x * 2.30 + p.y * 1.70 + t * 1.10)
  );
  p += vec2(
    0.10 * sin(p.y * 3.10 + t * 0.50),
    0.08 * sin(p.x * 3.40 - t * 0.70)
  );
  return p;
}

// Polynomial smooth minimum: union of two shapes with a rounded joint.
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Negative inside the hollow, positive outside. Zero on the bright curve.
float field(vec2 p, float t) {
  vec2 q = warp(p, t);

  // Big flat ellipse whose top edge is the arc across the bottom.
  vec2 c = vec2(0.20 + 0.15 * sin(t * 0.31), -0.76 + 0.06 * sin(t * 0.47));
  vec2 r = vec2(1.10 + 0.14 * sin(t * 0.23), 0.55 + 0.07 * cos(t * 0.37));
  float arc = length((q - c) / r) - 1.0;

  // Left riser: everything left of this wavy line counts as "inside".
  float riser = (q.x + 0.44 + 0.16 * sin(q.y * 1.70 - t * 0.65)) * 1.8;

  return smin(arc, riser, 0.55);
}

// Signed distance-ish: F / |grad F| via central differences.
float curveDistance(vec2 p, float t) {
  const float e = 0.01;
  float f = field(p, t);
  vec2 g = vec2(
    field(p + vec2(e, 0.0), t) - field(p - vec2(e, 0.0), t),
    field(p + vec2(0.0, e), t) - field(p - vec2(0.0, e), t)
  ) / (2.0 * e);
  return f / max(length(g), 0.35);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 frag = gl_FragCoord.xy;

  // Cursor swirl: rotate around the pointer, plus a little drag.
  vec2 d = frag - uMouse;
  float fall = exp(-dot(d, d) / (uReach * uReach));
  float a = uSwirl * fall;
  float ca = cos(a), sa = sin(a);
  d = mat2(ca, sa, -sa, ca) * d;
  frag = uMouse + d - uVel * 0.12 * fall * min(abs(uSwirl), 1.0);

  // Height-normalized coordinates, then size and rotation.
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  p /= uScale;
  float cr = cos(uAngle), sr = sin(uAngle);
  p = mat2(cr, sr, -sr, cr) * p;

  float t = uTime * 0.42;

  // Accumulate light from the curve and its fading echoes.
  float core = 0.0;
  float haze = 0.0;
  float inner = 0.0;
  float far = 0.0;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float w = exp(-k * 0.6);
    float dist = curveDistance(p, t - k * 0.32);
    float sc = 0.058 * (1.0 + k * 0.5);
    core += w * exp(-(dist * dist) / (sc * sc));
    // Haze only spills outwards; the inside falls off fast (the hollow).
    haze += w * (dist > 0.0 ? exp(-dist / 0.30) : exp(dist / 0.05));
    inner += w * (dist > 0.0 ? exp(-dist / 0.11) : exp(dist / 0.035));
    // A very wide, dim wash on both sides keeps the frame from going flat black.
    far += w * exp(-abs(dist) / (dist > 0.0 ? 0.6 : 0.3));
  }
  core /= 2.1;
  haze /= 2.1;
  inner /= 2.1;
  far /= 2.1;

  // Faint ambient haze so the upper frame is never totally flat.
  float ambient = 0.06 * (0.6 + 0.4 * sin(p.x * 1.3 + t * 0.4) * sin(p.y * 1.1 - t * 0.3));
  ambient *= smoothstep(1.2, -0.4, p.y);

  // The broad haze is a muted blend of both colors; the core runs hot.
  // Far haze leans on color1, the glow hugging the curve on color2.
  vec3 hazeTint = mix(uColor1, uColor2, 0.15) * 0.9;
  vec3 energy =
    hazeTint * haze * 0.6 +
    uColor1 * far * 0.12 +
    uColor1 * ambient +
    uColor2 * (inner * 0.5 + core * 1.2) +
    vec3(core * core * 0.9);

  // Filmic roll-off.
  vec3 light = 1.0 - exp(-energy * 1.4);

  vec3 col;
  if (uLight > 0.5) {
    // On paper, the aurora is "ink": tint the background towards the colors.
    vec3 ink = mix(uColor1, uColor2, clamp(core * 1.5, 0.0, 1.0));
    float amt = 1.0 - exp(-(haze * 0.7 + inner * 0.6 + core * 1.4));
    col = mix(uBg, ink, clamp(amt * 0.85, 0.0, 1.0));
  } else {
    col = uBg + light * (1.0 - uBg);
  }

  // Dither to kill banding in the soft gradients.
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}
`;

export interface AuroraFlowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Base color behind the glow. Any CSS color, including var(--x, fallback). */
  background?: string;
  /** Haze color. */
  color1?: string;
  /** Highlight color. */
  color2?: string;
  /** Animation speed, 0 to 100. 50 is normal. */
  speed?: number;
  /** Scale of the aurora in percent, 50 to 200. */
  size?: number;
  /** Rotation in degrees, -180 to 180. */
  angle?: number;
  /** Cursor swirl strength in percent, 0 to 200. */
  hover?: number;
  /** Cursor swirl radius in px, 10 to 800. */
  reach?: number;
  /** Internal render scale in percent, 25 to 100. */
  resolution?: number;
  /** Freeze motion for visitors who prefer reduced motion. */
  reduceMotion?: boolean;
  /** Stop rendering while out of view. */
  pauseOffscreen?: boolean;
}

type RGB = [number, number, number];

const MAX_DPR = 2;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Resolve any CSS color (hex, rgb, hsl, named, var()) to 0..1 RGB. */
function resolveColor(el: HTMLElement, value: string, fallback: RGB): RGB {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = value;
  el.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const nums = computed.match(/[\d.]+/g);
  if (!probe.style.color || !nums || nums.length < 3) return fallback;
  return [Number(nums[0]) / 255, Number(nums[1]) / 255, Number(nums[2]) / 255];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("AuroraFlow shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AuroraFlow({
  background = "#0a090f",
  color1 = "#2e55f2",
  color2 = "#85e7ff",
  speed = 50,
  size = 100,
  angle = 0,
  hover = 120,
  reach = 260,
  resolution = 50,
  reduceMotion = true,
  pauseOffscreen = true,
  className,
  style,
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...props
}: AuroraFlowProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [supported, setSupported] = React.useState(true);

  // Latest props for the render loop, so changing them never rebuilds GL.
  const settings = React.useRef({
    speed,
    size,
    angle,
    hover,
    reach,
    resolution,
    reduceMotion,
    pauseOffscreen,
    colors: {
      bg: [0.04, 0.035, 0.06] as RGB,
      c1: [0.18, 0.33, 0.95] as RGB,
      c2: [0.52, 0.9, 1] as RGB,
    },
  });
  // Pointer state, written by event handlers, read by the loop.
  const pointer = React.useRef({ x: 0, y: 0, inside: false, moved: false });
  // Lets prop changes ask for a redraw while the loop is idle.
  const invalidate = React.useRef<() => void>(() => {});

  settings.current.speed = clamp(speed, 0, 100);
  settings.current.size = clamp(size, 50, 200);
  settings.current.angle = clamp(angle, -180, 180);
  settings.current.hover = clamp(hover, 0, 200);
  settings.current.reach = clamp(reach, 10, 800);
  settings.current.resolution = clamp(resolution, 25, 100);
  settings.current.reduceMotion = reduceMotion;
  settings.current.pauseOffscreen = pauseOffscreen;

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    settings.current.colors = {
      bg: resolveColor(root, background, [0.04, 0.035, 0.06]),
      c1: resolveColor(root, color1, [0.18, 0.33, 0.95]),
      c2: resolveColor(root, color2, [0.52, 0.9, 1]),
    };
    invalidate.current();
  }, [background, color1, color2]);

  React.useEffect(() => {
    invalidate.current();
  }, [speed, size, angle, hover, reach, resolution, reduceMotion, pauseOffscreen]);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      setSupported(false);
      return;
    }

    type GLState = {
      program: WebGLProgram;
      buffer: WebGLBuffer;
      vao: WebGLVertexArrayObject;
      u: Record<string, WebGLUniformLocation | null>;
    };
    let state: GLState | null = null;

    const setup = (): GLState | null => {
      const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return null;
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("AuroraFlow link error:", gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
      }
      // One oversized triangle covers the whole viewport.
      const buffer = gl.createBuffer();
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const names = [
        "uRes",
        "uTime",
        "uScale",
        "uAngle",
        "uBg",
        "uColor1",
        "uColor2",
        "uLight",
        "uMouse",
        "uVel",
        "uSwirl",
        "uReach",
      ];
      const u: GLState["u"] = {};
      for (const name of names) u[name] = gl.getUniformLocation(program, name);
      return { program, buffer, vao, u };
    };

    state = setup();
    if (!state) {
      setSupported(false);
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frozen = () => settings.current.reduceMotion && motionQuery.matches;

    let raf = 0;
    let last = 0;
    let time = 7; // start mid-flow, not at a symmetric t = 0
    let visible = true;
    let pageVisible = !document.hidden;
    let lost = false;
    // Smoothed swirl state, in CSS px relative to the root.
    let mx = 0;
    let my = 0;
    let vx = 0;
    let vy = 0;
    let swirlAmount = 0;
    let cssW = 1;
    let cssH = 1;

    const resize = () => {
      const rect = root.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const scale = (dpr * settings.current.resolution) / 100;
      const w = Math.max(1, Math.round(cssW * scale));
      const h = Math.max(1, Math.round(cssH * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const draw = () => {
      if (!state || lost) return;
      resize();
      const s = settings.current;
      const px = canvas.width / cssW;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(state.program);
      gl.bindVertexArray(state.vao);
      const { u } = state;
      const { bg, c1, c2 } = s.colors;
      gl.uniform2f(u.uRes!, canvas.width, canvas.height);
      gl.uniform1f(u.uTime!, time);
      gl.uniform1f(u.uScale!, s.size / 100);
      gl.uniform1f(u.uAngle!, (s.angle * Math.PI) / 180);
      gl.uniform3f(u.uBg!, bg[0], bg[1], bg[2]);
      gl.uniform3f(u.uColor1!, c1[0], c1[1], c1[2]);
      gl.uniform3f(u.uColor2!, c2[0], c2[1], c2[2]);
      const lum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
      gl.uniform1f(u.uLight!, lum > 0.5 ? 1 : 0);
      gl.uniform2f(u.uMouse!, mx * px, (cssH - my) * px);
      gl.uniform2f(u.uVel!, vx * px, -vy * px);
      gl.uniform1f(u.uSwirl!, swirlAmount * (s.hover / 100) * 2.2);
      gl.uniform1f(u.uReach!, s.reach * px);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const running = () =>
      !lost &&
      pageVisible &&
      (visible || !settings.current.pauseOffscreen) &&
      !frozen();

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      time += dt * (settings.current.speed / 50);

      // Ease the swirl in and out, and let the swirl centre trail the
      // pointer so fast moves leave a little wake.
      const p = pointer.current;
      if (p.moved) {
        if (swirlAmount < 0.05) {
          mx = p.x;
          my = p.y;
          vx = 0;
          vy = 0;
        }
        p.moved = false;
      }
      const follow = 1 - Math.exp(-dt * 7);
      const nx = mx + (p.x - mx) * follow;
      const ny = my + (p.y - my) * follow;
      const k = 1 - Math.exp(-dt * 5);
      if (dt > 0) {
        vx += ((nx - mx) / dt - vx) * k;
        vy += ((ny - my) / dt - vy) * k;
      }
      mx = nx;
      my = ny;
      const target = p.inside ? 1 : 0;
      swirlAmount += (target - swirlAmount) * (1 - Math.exp(-dt * 2.5));

      draw();
      if (running()) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      if (!running()) {
        // Still show one correct frame (reduced motion, prop changes).
        draw();
        return;
      }
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    invalidate.current = () => {
      stop();
      start();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (!raf) draw();
    });
    resizeObserver.observe(root);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (running()) start();
      else stop();
    });
    io.observe(root);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (running()) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onMotionChange = () => invalidate.current();
    motionQuery.addEventListener("change", onMotionChange);

    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      stop();
      state = null;
    };
    const onRestored = () => {
      lost = false;
      state = setup();
      if (!state) setSupported(false);
      else start();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);

    resize();
    start();

    return () => {
      stop();
      invalidate.current = () => {};
      resizeObserver.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (state && !gl.isContextLost()) {
        gl.deleteBuffer(state.buffer);
        gl.deleteVertexArray(state.vao);
        gl.deleteProgram(state.program);
      }
      state = null;
    };
  }, []);

  const trackPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current.x = e.clientX - rect.left;
    pointer.current.y = e.clientY - rect.top;
  };

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ backgroundColor: background, ...style }}
      onPointerEnter={(e) => {
        trackPointer(e);
        // Jump the swirl centre to the entry point instead of sliding in.
        if (!pointer.current.inside) pointer.current.moved = true;
        pointer.current.inside = true;
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        trackPointer(e);
        pointer.current.inside = true;
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        pointer.current.inside = false;
        onPointerLeave?.(e);
      }}
      {...props}
    >
      {supported ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 block h-full w-full"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            // Static stand-in: a bright arc low in the frame over a blue haze.
            background: `radial-gradient(120% 60% at 55% 115%, transparent 52%, ${color2} 58%, ${color1} 66%, transparent 85%), radial-gradient(60% 90% at 10% 80%, ${color1}, transparent 70%), ${background}`,
            opacity: 0.9,
          }}
        />
      )}
      {children ? <div className="relative h-full w-full">{children}</div> : null}
    </div>
  );
}
