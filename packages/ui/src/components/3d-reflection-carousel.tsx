"use client";

import { cn } from "@workspace/ui/lib/utils";
import {
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  FramebufferTexture,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  VideoTexture,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import {
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface ReflectionCarouselItem {
  /** Still image shown on the panel. */
  src: string;
  /** Optional muted loop. The still is used while loading and for reduced motion. */
  video?: string;
  /** Accessible description for the media. */
  alt: string;
  /** Optional title drawn over the panel until it is hovered. Use a slash or newline to split it across two lines. */
  title?: string;
  /** Optional smaller line under the title. */
  subtitle?: string;
  /** Optional destination for the panel. */
  href?: string;
  /** Open the destination in a new tab. Defaults to false. */
  newTab?: boolean;
}

export interface ReflectionCarouselProps {
  /** Media arranged around the ring, with the first item at the front. */
  items: ReflectionCarouselItem[];
  /** Additional classes for the stage. */
  className?: string;
  /** Panel that starts at the front of the ring. */
  initialSlide?: number;
  /** Force a colour scheme, or follow the surrounding page. */
  theme?: "light" | "dark" | "system";
  /** Rotate the ring while idle. */
  autoRotate?: boolean;
  /** Idle rotation speed in panels per second. */
  autoRotateSpeed?: number;
  /** Play video panels when visible. */
  playVideos?: boolean;
  /** Pause idle rotation while a panel is hovered. */
  pauseOnHover?: boolean;
  /** Allow the ring to be dragged. */
  dragRotation?: boolean;
  /** Allow rotation with the wheel or trackpad. */
  wheelRotation?: boolean;
  /** Allow ArrowLeft / ArrowRight / Home / End navigation. */
  keyboardNavigation?: boolean;
  /** Render the water reflection beneath the ring. */
  reflection?: boolean;
  /** Opacity of the water reflection, between 0 and 1. */
  reflectionStrength?: number;
  /** Show the glass lens over the hovered panel. */
  lens?: boolean;
  /** Title size as a fraction of the panel height. */
  titleSize?: number;
  /** CSS font-family for the titles. Defaults to the inherited font. */
  titleFont?: string;
  /** Panel height in world units. */
  panelHeight?: number;
  /** Camera height above the ring centre. */
  viewOffset?: number;
  /** Backdrop colour behind the transparent canvas. */
  backgroundColor?: string;
  /** Accessible name for the carousel region. */
  ariaLabel?: string;
  /** Enable pointer, wheel, and keyboard interaction. */
  interactive?: boolean;
}

const TAU = Math.PI * 2;
const BASE_RADIUS = 5;
const REFLECTION_GAP = 0.035;
const CAMERA_DISTANCE = 7;
// Water simulation resolution. The reflection is soft, so a coarse grid is enough.
const FLUID_SIZE = 128;
// Cap the supersampled back buffer at roughly 4K worth of pixels.
const PIXEL_BUDGET = 3840 * 2160;

export const REFLECTION_CAROUSEL_DEFAULT_ITEMS: ReflectionCarouselItem[] = [
  {
    src: "/images/spiral-3d-slider/prism-portrait.jpg",
    alt: "Portrait washed in green light and a magenta prism haze",
    title: "Prism / Bloom",
  },
  {
    src: "/images/spiral-3d-slider/red-echo.jpg",
    alt: "Red fashion portrait swept through a long exposure",
    title: "Red / Echo",
  },
  {
    src: "/images/spiral-3d-slider/blue-profile.jpg",
    alt: "Profile illuminated by vivid blue motion trails",
    title: "Blue / Hour",
  },
  {
    src: "/images/spiral-3d-slider/camera-reflection.jpg",
    alt: "Monochrome photographer reflected through moving glass",
    title: "Silver / Frame",
  },
  {
    src: "/images/spiral-3d-slider/green-portrait.jpg",
    alt: "Shadowed portrait traced by muted green light",
    title: "Green / Veil",
  },
  {
    src: "/images/spiral-3d-slider/orange-haze.jpg",
    alt: "Warm portrait dissolving through a soft orange exposure",
    title: "Amber / Haze",
  },
  {
    src: "/images/spiral-3d-slider/silver-motion.jpg",
    alt: "Silver portrait stretched into a quiet horizontal blur",
    title: "Silver / Motion",
  },
  {
    src: "/images/spiral-3d-slider/crimson-profile.jpg",
    alt: "Crimson profile emerging from a green studio shadow",
    title: "Crimson / Profile",
  },
];

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Both textures contain display-encoded RGB. Grade the media before compositing
// the lettering, so the lettering keeps its warm white as the panel brightens.
const fragmentShader = `
  uniform sampler2D uMedia;
  uniform sampler2D uTitle;
  uniform vec2 uCrop;
  uniform float uHover;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vNormal;

  #ifdef WATER
    uniform float uStrength;
    uniform sampler2D uFluid;
    uniform vec2 uViewport;
    const float texel = 1. / ${FLUID_SIZE}.;
  #endif

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    float facing = abs(dot(normal, view));
    float light = .6 + .4 * pow(facing, .45);
    vec2 uv = (vUv - .5) * uCrop + .5;
    float alpha = 1.;
    #ifdef WATER
      // The water lives in screen space, so a stroke across two panels
      // leaves one continuous wake.
      vec2 screen = gl_FragCoord.xy / uViewport;
      vec2 slope = vec2(
        texture2D(uFluid, screen + vec2(texel, 0.)).r - texture2D(uFluid, screen - vec2(texel, 0.)).r,
        texture2D(uFluid, screen + vec2(0., texel)).r - texture2D(uFluid, screen - vec2(0., texel)).r
      );
      uv -= slope * uCrop * .5;
      vec2 blur = vec2(.003, .006) * (.3 + vUv.y) * uCrop;
      vec3 rgb = texture2D(uMedia, uv).rgb * .4;
      rgb += .15 * (texture2D(uMedia, uv + vec2(blur.x, 0.)).rgb
                   + texture2D(uMedia, uv - vec2(blur.x, 0.)).rgb
                   + texture2D(uMedia, uv + vec2(0., blur.y)).rgb
                   + texture2D(uMedia, uv - vec2(0., blur.y)).rgb);
      vec3 surface = normalize(vec3(-slope, .02));
      float glint = pow(max(0., dot(surface, vec3(.57735))), 30.);
      float wet = smoothstep(0., .1, texture2D(uFluid, screen).r);
      rgb += glint * wet * 5.;
      alpha = uStrength * pow(1. - vUv.y, 2.6);
    #else
      vec3 rgb = texture2D(uMedia, uv).rgb;
    #endif
    rgb = max(vec3(0.), (rgb - .5) * 1.3 + .5) * mix(.87, 1.5, uHover);

    vec3 tangent = vec3(normal.z, 0., -normal.x);
    vec2 drift = vec2(dot(view, tangent), view.y) * .035;
    // Read just the mask to avoid a dark fringe from transparent mipmap pixels.
    float ink = texture2D(uTitle, vUv - drift).a;
    vec3 ivory = vec3(241., 241., 230.) / 255.;
    rgb = mix(rgb, ivory, ink * .96 * (1. - uHover)) * light;
    #ifdef WATER
      rgb *= vec3(.78, .84, .85);
    #endif
    if (!gl_FrontFacing) rgb *= .055;
    // A hairline of shadow keeps neighbouring panels from merging.
    vec2 inset = min(vUv, 1. - vUv);
    rgb *= smoothstep(0., .0015, min(inset.x, inset.y));
    gl_FragColor = vec4(rgb, alpha);
  }
`;

// A small crop of the rendered gallery lets the lens refract across seams
// without rendering the whole scene a second time.
function createLens() {
  // Large enough for the lens at a supersampled pixel ratio.
  const snapshot = new FramebufferTexture(512, 512);
  snapshot.minFilter = snapshot.magFilter = LinearFilter;
  const origin = new Vector2();
  const opacity = { value: 0 };
  const geometry = new CircleGeometry(0.14, 64);
  const material = new ShaderMaterial({
    uniforms: {
      uCrop: { value: snapshot },
      uOrigin: { value: origin },
      uOpacity: opacity,
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader,
    fragmentShader: `
      uniform sampler2D uCrop;
      uniform vec2 uOrigin;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = 2. * vUv - 1.;
        float r = length(p);
        vec3 normal = vec3(p, sqrt(max(0., 1. - r * r)));
        vec2 size = vec2(textureSize(uCrop, 0));
        vec2 uv = (gl_FragCoord.xy - uOrigin) / size;
        vec2 bend = p / max(fwidth(p), vec2(.001)) / size;
        uv -= bend * (.57 - .33 * r * r);
        vec2 split = bend * .055;
        vec3 glass = vec3(texture2D(uCrop, clamp(uv + split, 0., 1.)).r,
                          texture2D(uCrop, clamp(uv, 0., 1.)).g,
                          texture2D(uCrop, clamp(uv - split, 0., 1.)).b);
        float shine = max(0., dot(normal, normalize(vec3(-.55, .75, 1.))));
        glass *= 1.1;
        glass += vec3(.9, .96, 1.) * (.75 * pow(shine, 36.) + .2 * smoothstep(.72, 1., r));
        glass = mix(glass, vec3(.88, .96, 1.), .48 * pow(1. - normal.z, 2.8));

        // Signed distance to the shaft and the two arms of the arrow.
        float shaft = length(vec2(p.x - clamp(p.x, -.45, .43), p.y));
        vec2 q = vec2(.43 - p.x, abs(p.y));
        vec2 arm = vec2(.34, .31);
        float head = length(q - arm * clamp(dot(q, arm) / dot(arm, arm), 0., 1.));
        float ink = 1. - smoothstep(.025, .025 + fwidth(p.x), min(shaft, head));
        gl_FragColor = vec4(mix(glass, vec3(1.), ink), uOpacity * .96);
      }
    `,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 10;
  const center = new Vector3();
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    center.copy(mesh.position).project(camera);
    origin.set(
      Math.round(
        ((center.x + 1) * renderer.domElement.width) / 2 -
          snapshot.image.width / 2,
      ),
      Math.round(
        ((center.y + 1) * renderer.domElement.height) / 2 -
          snapshot.image.height / 2,
      ),
    );
    renderer.copyFramebufferToTexture(snapshot, origin);
  };
  return {
    mesh,
    opacity,
    dispose() {
      geometry.dispose();
      snapshot.dispose();
      material.dispose();
    },
  };
}

const screenQuadVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, .999, 1.);
  }
`;

// Slow fog behind the ring. It is drawn first and fills every pixel, so the
// canvas is opaque wherever the backdrop colour is known.
function createMist(background: [number, number, number], dark: boolean) {
  const time = { value: 0 };
  const aspect = { value: 1 };
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms: {
      uTime: time,
      uAspect: aspect,
      uBackground: { value: new Vector3(...background) },
      uTone: { value: dark ? 1 : -0.6 },
    },
    vertexShader: screenQuadVertex,
    fragmentShader: `
      uniform float uTime;
      uniform float uAspect;
      uniform vec3 uBackground;
      uniform float uTone;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f *= f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
                   mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
      }

      void main() {
        vec2 p = (vUv - .5) * vec2(uAspect, 1.);
        vec2 q = p * 5. + vec2(uTime * .012, 0.);
        float fog = 0.;
        float amount = .5;
        for (int i = 0; i < 4; i++) {
          fog += amount * noise(q);
          q = mat2(1.6, -1.2, 1.2, 1.6) * q + 7.3;
          amount *= .5;
        }
        // Two bands: a haze above the ring and a faint one on the floor.
        float bands = exp(-pow((vUv.y - .83) * 5., 2.))
                    + .18 * exp(-pow((vUv.y - .12) * 7., 2.));
        float vignette = 1. - smoothstep(.25, 1.35, length(p));
        vec3 haze = vec3(.055, .071, .077) * pow(fog, 2.5) * bands * vignette;
        float grain = (hash(gl_FragCoord.xy) - .5) * .003;
        gl_FragColor = vec4(max(uBackground + haze * uTone + grain, 0.), 1.);
      }
    `,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  return {
    mesh,
    time,
    aspect,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

// A small stable-fluids solver. Pointer strokes push dye around a velocity
// field; the reflection reads the dye's slope to refract and catch light.
function createFluid(renderer: WebGLRenderer) {
  const target = () =>
    new WebGLRenderTarget(FLUID_SIZE, FLUID_SIZE, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
    });
  const pair = () => {
    let read = target();
    let write = target();
    return {
      get read() {
        return read;
      },
      get write() {
        return write;
      },
      swap() {
        [read, write] = [write, read];
      },
      dispose() {
        read.dispose();
        write.dispose();
      },
    };
  };
  const velocity = pair();
  const dye = pair();
  const pressure = pair();
  const divergence = target();
  const curl = target();

  const header = `
    uniform sampler2D uA;
    uniform sampler2D uB;
    varying vec2 vUv;
    const vec2 dx = vec2(1. / ${FLUID_SIZE}., 0.);
    const vec2 dy = vec2(0., 1. / ${FLUID_SIZE}.);
  `;
  const pass = (body: string, extra: Record<string, { value: unknown }> = {}) =>
    new ShaderMaterial({
      uniforms: { uA: { value: null }, uB: { value: null }, ...extra },
      vertexShader: screenQuadVertex,
      fragmentShader: header + body,
      depthTest: false,
      depthWrite: false,
    });

  const point = new Vector2();
  const amount = new Vector3();
  const splat = pass(
    `
    uniform vec2 uPoint;
    uniform vec3 uAmount;
    uniform float uAspect;
    void main() {
      vec2 p = vUv - uPoint;
      p.x *= uAspect;
      vec3 base = texture2D(uA, vUv).rgb;
      gl_FragColor = vec4(base + exp(-dot(p, p) / .0012) * uAmount, 1.);
    }
  `,
    {
      uPoint: { value: point },
      uAmount: { value: amount },
      uAspect: { value: 1 },
    },
  );
  const advect = pass(
    `
    uniform float uDt;
    uniform float uKeep;
    void main() {
      vec2 from = vUv - uDt * texture2D(uA, vUv).xy * dx.x;
      gl_FragColor = vec4(uKeep * texture2D(uB, from).rgb, 1.);
    }
  `,
    { uDt: { value: 0 }, uKeep: { value: 1 } },
  );
  const vorticity = pass(`
    void main() {
      float l = texture2D(uA, vUv - dx).y;
      float r = texture2D(uA, vUv + dx).y;
      float t = texture2D(uA, vUv + dy).x;
      float b = texture2D(uA, vUv - dy).x;
      gl_FragColor = vec4(.5 * (r - l - t + b), 0., 0., 1.);
    }
  `);
  const swirl = pass(
    `
    uniform float uDt;
    void main() {
      float l = texture2D(uB, vUv - dx).x;
      float r = texture2D(uB, vUv + dx).x;
      float t = texture2D(uB, vUv + dy).x;
      float b = texture2D(uB, vUv - dy).x;
      vec2 force = .5 * vec2(abs(t) - abs(b), abs(r) - abs(l));
      force /= length(force) + .0001;
      force *= 20. * texture2D(uB, vUv).x * vec2(1., -1.);
      gl_FragColor = vec4(texture2D(uA, vUv).xy + force * uDt, 0., 1.);
    }
  `,
    { uDt: { value: 0 } },
  );
  const diverge = pass(`
    void main() {
      float l = texture2D(uA, vUv - dx).x;
      float r = texture2D(uA, vUv + dx).x;
      float t = texture2D(uA, vUv + dy).y;
      float b = texture2D(uA, vUv - dy).y;
      vec2 c = texture2D(uA, vUv).xy;
      // Reflect the flow at the borders so dye does not pile up there.
      if (vUv.x - dx.x < 0.) l = -c.x;
      if (vUv.x + dx.x > 1.) r = -c.x;
      if (vUv.y + dy.y > 1.) t = -c.y;
      if (vUv.y - dy.y < 0.) b = -c.y;
      gl_FragColor = vec4(.5 * (r - l + t - b), 0., 0., 1.);
    }
  `);
  const fade = pass(`
    void main() {
      gl_FragColor = vec4(.8 * texture2D(uA, vUv).x, 0., 0., 1.);
    }
  `);
  const relax = pass(`
    void main() {
      float l = texture2D(uA, vUv - dx).x;
      float r = texture2D(uA, vUv + dx).x;
      float t = texture2D(uA, vUv + dy).x;
      float b = texture2D(uA, vUv - dy).x;
      gl_FragColor = vec4(.25 * (l + r + t + b - texture2D(uB, vUv).x), 0., 0., 1.);
    }
  `);
  const project = pass(`
    void main() {
      float l = texture2D(uA, vUv - dx).x;
      float r = texture2D(uA, vUv + dx).x;
      float t = texture2D(uA, vUv + dy).x;
      float b = texture2D(uA, vUv - dy).x;
      vec2 v = texture2D(uB, vUv).xy - .5 * vec2(r - l, t - b);
      gl_FragColor = vec4(v, 0., 1.);
    }
  `);
  const materials = [
    splat,
    advect,
    vorticity,
    swirl,
    diverge,
    fade,
    relax,
    project,
  ];

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);
  const quad = new Mesh(geometry, splat);
  quad.frustumCulled = false;
  scene.add(quad);
  const run = (
    material: ShaderMaterial,
    output: WebGLRenderTarget,
    a: WebGLRenderTarget,
    b?: WebGLRenderTarget,
  ) => {
    material.uniforms.uA!.value = a.texture;
    material.uniforms.uB!.value = b?.texture ?? null;
    quad.material = material;
    renderer.setRenderTarget(output);
    renderer.render(scene, camera);
  };

  const queue: number[][] = [];
  return {
    get texture() {
      return dye.read.texture;
    },
    /** Position in 0–1 with y up, motion in grid cells per second. */
    push(x: number, y: number, vx: number, vy: number, aspect: number) {
      queue.push([x, y, vx, vy, aspect]);
    },
    step(dt: number) {
      const previous = renderer.getRenderTarget();
      for (const [x, y, vx, vy, aspect] of queue.splice(0)) {
        point.set(x!, y!);
        splat.uniforms.uAspect!.value = aspect;
        amount.set(vx!, vy!, 0);
        run(splat, velocity.write, velocity.read);
        velocity.swap();
        amount.setScalar(0.9);
        run(splat, dye.write, dye.read);
        dye.swap();
      }
      run(vorticity, curl, velocity.read);
      swirl.uniforms.uDt!.value = dt;
      run(swirl, velocity.write, velocity.read, curl);
      velocity.swap();
      run(diverge, divergence, velocity.read);
      run(fade, pressure.write, pressure.read);
      pressure.swap();
      for (let i = 0; i < 24; i++) {
        run(relax, pressure.write, pressure.read, divergence);
        pressure.swap();
      }
      run(project, velocity.write, pressure.read, velocity.read);
      velocity.swap();
      advect.uniforms.uDt!.value = dt;
      advect.uniforms.uKeep!.value = 1;
      run(advect, velocity.write, velocity.read, velocity.read);
      velocity.swap();
      // Dye lingers for several seconds, like a wake settling.
      advect.uniforms.uKeep!.value = Math.pow(0.998, dt * 60);
      run(advect, dye.write, velocity.read, dye.read);
      dye.swap();
      renderer.setRenderTarget(previous);
    },
    dispose() {
      velocity.dispose();
      dye.dispose();
      pressure.dispose();
      divergence.dispose();
      curl.dispose();
      materials.forEach((material) => material.dispose());
      geometry.dispose();
    },
  };
}

// Resolve any CSS colour, including oklch, to display-encoded RGB.
function readBackground(element: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = window.getComputedStyle(element).backgroundColor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a === 255
    ? ([r! / 255, g! / 255, b! / 255] as [number, number, number])
    : null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function createTitleTexture(
  item: ReflectionCarouselItem,
  aspect: number,
  titleSize: number,
  family: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = Math.round(canvas.width / aspect);
  const ctx = canvas.getContext("2d")!;
  const lines = (item.title ?? "")
    .toUpperCase()
    .split(/\s*\/\s*|\n/)
    .filter(Boolean);
  const size = canvas.height * clamp(titleSize, 0.05, 0.4);
  ctx.font = `500 ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const widest = Math.max(
    1,
    ...lines.map((line) => ctx.measureText(line).width),
  );
  const fit = Math.min(1, (canvas.width * 0.84) / widest);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(fit, fit);
  const leading = size * 0.96;
  lines.forEach((line, index) => {
    ctx.fillText(line, 0, (index - (lines.length - 1) / 2) * leading);
  });
  if (item.subtitle) {
    ctx.font = `400 ${size * 0.34}px ${family}`;
    ctx.globalAlpha = 0.8;
    ctx.fillText(
      item.subtitle.toUpperCase(),
      0,
      (lines.length / 2 + 0.35) * leading,
      canvas.width * 0.9,
    );
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function createPanelGeometry(radius: number, height: number, arc: number) {
  const geometry = new PlaneGeometry(1, height, 128, 2);
  const positions = geometry.attributes.position;
  if (positions) {
    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index);
      positions.setXYZ(
        index,
        Math.sin(x * arc) * radius,
        positions.getY(index),
        Math.cos(x * arc) * radius,
      );
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function ReflectionCarousel({
  items,
  className,
  initialSlide = 0,
  theme = "system",
  autoRotate = true,
  autoRotateSpeed = 0.14,
  playVideos = true,
  pauseOnHover = true,
  dragRotation = true,
  wheelRotation = true,
  keyboardNavigation = true,
  reflection = true,
  reflectionStrength = 0.8,
  lens = true,
  titleSize = 0.145,
  titleFont,
  panelHeight = 1.12,
  viewOffset = 0.28,
  backgroundColor,
  ariaLabel = "3D reflection carousel",
  interactive = true,
}: ReflectionCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useRef<(key: string | number) => void>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
    theme === "light" ? "light" : "dark",
  );
  const visibleItems = useMemo(() => items.slice(0, 12), [items]);

  useEffect(() => {
    if (theme !== "system") {
      setResolvedTheme(theme);
      return;
    }

    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const resolveTheme = () => {
      setResolvedTheme(
        root.classList.contains("dark") ||
          (!root.classList.contains("light") && mediaQuery.matches)
          ? "dark"
          : "light",
      );
    };
    const observer = new MutationObserver(resolveTheme);

    resolveTheme();
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });
    mediaQuery.addEventListener("change", resolveTheme);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener("change", resolveTheme);
    };
  }, [theme]);

  const isDark = resolvedTheme === "dark";

  const settings = useRef({
    autoRotate,
    autoRotateSpeed,
    playVideos,
    pauseOnHover,
    dragRotation,
    wheelRotation,
    lens,
  });
  useEffect(() => {
    settings.current = {
      autoRotate,
      autoRotateSpeed,
      playVideos,
      pauseOnHover,
      dragRotation,
      wheelRotation,
      lens,
    };
  }, [
    autoRotate,
    autoRotateSpeed,
    playVideos,
    pauseOnHover,
    dragRotation,
    wheelRotation,
    lens,
  ]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || !visibleItems.length) return;

    const length = visibleItems.length;
    const count = length >= 8 ? length : length * Math.ceil(12 / length);
    const height = Math.max(panelHeight, 0.2);
    const slot = TAU / count;
    const arc = slot - 0.005;
    const aspect = (arc * BASE_RADIUS) / height;
    const font =
      titleFont ||
      window.getComputedStyle(stage).fontFamily ||
      "system-ui, sans-serif";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    const scene = new Scene();
    const camera = new PerspectiveCamera(60, 1, 0.05, 60);
    camera.position.set(0, viewOffset, CAMERA_DISTANCE);
    camera.lookAt(0, 0, BASE_RADIUS);

    const ring = new Group();
    scene.add(ring);
    const backdrop = readBackground(stage);
    const mist = backdrop && createMist(backdrop, isDark);
    if (mist) scene.add(mist.mesh);
    const fluid = reflection ? createFluid(renderer) : null;
    const viewport = new Vector2(1, 1);
    const glass = createLens();
    scene.add(glass.mesh);

    const geometry = createPanelGeometry(BASE_RADIUS, height, arc);
    const fallback = document.createElement("canvas");
    fallback.width = fallback.height = 1;
    const ctx = fallback.getContext("2d")!;
    ctx.fillStyle = isDark ? "#111" : "#ddd";
    ctx.fillRect(0, 0, 1, 1);
    const placeholder = new CanvasTexture(fallback);
    const loader = new TextureLoader();
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    let visible = true;

    // One decoder and one pair of textures per source, even when the ring
    // repeats the same project several times.
    const assets = visibleItems.map((item) => {
      const media = { value: placeholder as Texture };
      const crop = new Vector2(1, 1);
      const title = {
        value: createTitleTexture(item, aspect, titleSize, font),
      };
      const still = loader.load(item.src);
      still.anisotropy = anisotropy;
      const video = item.video ? document.createElement("video") : null;
      if (video) {
        video.crossOrigin = "anonymous";
        video.playsInline = true;
        video.muted = true;
        video.loop = true;
      }
      const movie = video && new VideoTexture(video);
      let playing = false;
      return {
        uniforms: {
          uMedia: media,
          uCrop: { value: crop },
          uTitle: title,
        },
        retitle() {
          title.value.dispose();
          title.value = createTitleTexture(item, aspect, titleSize, font);
        },
        update(wanted: boolean) {
          if (video && item.video && playing !== wanted) {
            playing = wanted;
            if (wanted) {
              if (!video.src) video.src = item.video;
              void video.play().catch(() => {
                // Autoplay may be blocked. Keep the still until playback starts.
              });
            } else {
              video.pause();
            }
          }
          const ready =
            video &&
            movie &&
            !video.error &&
            video.readyState >= 2 &&
            (!wanted || !video.paused);
          const texture =
            ready && settings.current.playVideos && !motion.matches
              ? movie
              : still.image
                ? still
                : placeholder;
          if (media.value === texture) return;
          media.value = texture;
          const ratio =
            texture === movie && video
              ? video.videoWidth / video.videoHeight
              : texture.image.width / texture.image.height;
          crop.set(Math.min(1, aspect / ratio), Math.min(1, ratio / aspect));
        },
        pause() {
          playing = false;
          video?.pause();
        },
        dispose() {
          movie?.dispose();
          if (video) {
            video.pause();
            video.removeAttribute("src");
            video.load();
          }
          still.dispose();
          title.value.dispose();
        },
      };
    });

    // A few strokes so the water already holds light when the gallery appears.
    if (fluid && !motion.matches) {
      for (let i = 0; i < 8; i++) {
        fluid.push(
          Math.random(),
          Math.random() * 0.4,
          (Math.random() - 0.5) * 900,
          (Math.random() - 0.5) * 900,
          1,
        );
      }
    }

    // Redraw the titles once a web font has arrived.
    let disposed = false;
    void document.fonts
      ?.load(`500 64px ${font}`)
      .then(() => {
        if (!disposed) assets.forEach((asset) => asset.retitle());
      })
      .catch(() => {
        // Keep the fallback lettering.
      });

    const fluidTexture = { value: fluid?.texture ?? placeholder };
    const panels = Array.from({ length: count }, (_, index) => {
      const hover = { value: 0 };
      const uniforms = { ...assets[index % length]!.uniforms, uHover: hover };
      const material = new ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        side: DoubleSide,
      });
      const mesh = new Mesh(geometry, material);
      mesh.rotation.y = index * slot;
      mesh.userData.index = index;
      ring.add(mesh);

      let mirror: Mesh<PlaneGeometry, ShaderMaterial> | undefined;
      if (reflection) {
        const water = new ShaderMaterial({
          uniforms: {
            ...uniforms,
            uStrength: { value: clamp(reflectionStrength, 0, 1) },
            uFluid: fluidTexture,
            uViewport: { value: viewport },
          },
          vertexShader,
          fragmentShader,
          defines: { WATER: 1 },
          transparent: true,
          depthWrite: false,
        });
        mirror = new Mesh(geometry, water);
        mirror.scale.y = -1;
        mirror.position.y = -height - REFLECTION_GAP;
        mirror.rotation.y = mesh.rotation.y;
        ring.add(mirror);
      }
      return { hover, mesh, mirror };
    });

    const resize = () => {
      const width = Math.max(stage.clientWidth, 1);
      const pixels = Math.max(stage.clientHeight, 1);
      // Supersample toward a 4K back buffer: the curved panels and fine
      // titles shimmer at the native ratio of most displays.
      const dpr = clamp(
        Math.max(window.devicePixelRatio || 1, 3840 / Math.max(width, pixels)),
        0.5,
        Math.min(3, Math.sqrt(PIXEL_BUDGET / (width * pixels))),
      );
      if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
      renderer.setSize(width, pixels, false);
      renderer.getDrawingBufferSize(viewport);
      // Fit the two tangents of the cylinder. Using panel corners causes
      // the projection to change with rotation during a resize.
      const tangent =
        BASE_RADIUS / Math.sqrt(CAMERA_DISTANCE ** 2 - BASE_RADIUS ** 2);
      camera.aspect = width / pixels;
      if (mist) mist.aspect.value = camera.aspect;
      // In tall frames, let the ring run off the sides instead of shrinking
      // it to fit, while keeping the front panel inside the frame.
      const framing = Math.max(
        camera.aspect,
        Math.min(1.35, camera.aspect * 1.8),
      );
      const halfFov = Math.max(tangent / (0.81 * framing), height / 1.72);
      camera.fov = (360 / Math.PI) * Math.atan(halfFov);
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    let target = initialSlide;
    let position = target;
    let lastInput = -Infinity;
    let dragging = false;
    let pointerInside = false;
    const pointer = new Vector2();
    const raycaster = new Raycaster();
    const normal = new Vector3();
    const forward = new Vector3(0, 0, 1);
    const direction = new Vector3();
    const hitAtPointer = () => {
      camera.updateMatrixWorld();
      ring.updateMatrixWorld();
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(ring.children, false)[0];
      if (!hit?.face) return null;
      normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
      direction.subVectors(camera.position, hit.point).normalize();
      return normal.dot(direction) > 0.08 ? hit : null;
    };

    const focusPanel = (index: number, period: number) => {
      target = index + Math.round((position - index) / period) * period;
    };
    const open = (index: number) => {
      const item = visibleItems[((index % length) + length) % length]!;
      if (!item.href) focusPanel(index, count);
      else if (item.newTab)
        window.open(item.href, "_blank", "noopener,noreferrer");
      else window.location.assign(item.href);
    };
    navigate.current = (key) => {
      lastInput = performance.now();
      if (typeof key === "number") focusPanel(key, length);
      else if (key === "Enter") open(Math.round(position));
      else if (key === "Home") focusPanel(0, length);
      else if (key === "End") focusPanel(length - 1, length);
      else target = Math.round(target) + (key === "ArrowRight" ? 1 : -1);
    };

    let lastStir: { x: number; y: number } | null = null;
    const stir = (event: PointerEvent) => {
      if (!fluid || motion.matches) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (lastStir) {
        // Pixels moved per event, scaled to grid cells per second.
        const scale = (FLUID_SIZE * 110) / rect.width;
        fluid.push(
          x / rect.width,
          1 - y / rect.height,
          (x - lastStir.x) * scale,
          (lastStir.y - y) * scale,
          rect.width / rect.height,
        );
      }
      lastStir = { x, y };
    };

    let activeId: number | null = null;
    let velocity = 0;
    let previousX = 0;
    let previousY = 0;
    let travel = 0;
    let lastMove = 0;
    const trackPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        (2 * (event.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (event.clientY - rect.top)) / rect.height,
      );
      pointerInside =
        event.pointerType !== "touch" &&
        Math.abs(pointer.x) <= 1 &&
        Math.abs(pointer.y) <= 1;
    };
    const down = (event: PointerEvent) => {
      if (activeId !== null || event.button !== 0) return;
      event.preventDefault();
      trackPointer(event);
      activeId = event.pointerId;
      previousX = event.clientX;
      previousY = event.clientY;
      lastInput = lastMove = performance.now();
      velocity = travel = 0;
      dragging = settings.current.dragRotation;
      canvas.setPointerCapture(activeId);
    };
    const move = (event: PointerEvent) => {
      if (activeId !== null && activeId !== event.pointerId) return;
      trackPointer(event);
      stir(event);
      if (activeId === null) return;
      const dx = event.clientX - previousX;
      travel += Math.hypot(dx, event.clientY - previousY);
      previousX = event.clientX;
      previousY = event.clientY;
      if (!dragging) return;
      const now = performance.now();
      const change = (-dx * 4.5) / canvas.clientWidth;
      target += change;
      velocity =
        velocity * 0.55 +
        (0.45 * change) / Math.max((now - lastMove) / 1000, 0.008);
      lastMove = now;
    };
    const leave = () => {
      pointerInside = false;
      pointer.set(0, 0);
      lastStir = null;
    };
    const release = (event: PointerEvent) => {
      if (activeId !== event.pointerId) return;
      canvas.releasePointerCapture(activeId);
      activeId = null;
      lastInput = performance.now();
      dragging = false;
      if (event.type === "pointercancel") return leave();
      trackPointer(event);
      if (travel <= 6) {
        const index = hitAtPointer()?.object.userData.index;
        if (index != null) open(index);
      } else if (!motion.matches && lastInput - lastMove < 100) {
        target += clamp(velocity * 0.24, -1.6, 1.6);
      }
      if (!pointerInside) leave();
    };
    const wheel = (event: WheelEvent) => {
      if (!settings.current.wheelRotation || event.ctrlKey || event.metaKey)
        return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? canvas.clientHeight
            : 1;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;
      target += clamp(delta * unit, -240, 240) * 0.0022;
      lastInput = performance.now();
    };
    const listeners = new AbortController();
    const { signal } = listeners;
    if (interactive) {
      canvas.addEventListener("pointerdown", down, { signal });
      canvas.addEventListener("pointermove", move, { signal });
      canvas.addEventListener("pointerenter", move, { signal });
      canvas.addEventListener("pointerleave", leave, { signal });
      canvas.addEventListener("pointerup", release, { signal });
      canvas.addEventListener("pointercancel", release, { signal });
      canvas.addEventListener("wheel", wheel, { passive: false, signal });
    }

    let frameId = 0;
    let previous = performance.now();
    let hovered = false;
    const frame = (now: number) => {
      const options = settings.current;
      const reduced = motion.matches;
      const dt = clamp((now - previous) / 1000, 0, 0.05);
      previous = now;
      const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));

      if (
        options.autoRotate &&
        !reduced &&
        activeId === null &&
        !(hovered && options.pauseOnHover) &&
        !stage.contains(document.activeElement) &&
        now - lastInput > 1100
      ) {
        target += options.autoRotateSpeed * dt;
      }
      position += (target - position) * ease(dragging ? 16 : 8.5);
      ring.rotation.y = -position * slot;
      const shift = pointerInside && !reduced ? 1 : 0;
      camera.position.x +=
        (pointer.x * 0.1 * shift - camera.position.x) * ease(3.5);
      camera.position.y +=
        (viewOffset - pointer.y * 0.13 * shift - camera.position.y) * ease(3.5);
      camera.lookAt(0, 0, BASE_RADIUS);
      const hit = pointerInside && !dragging ? hitAtPointer() : null;
      const index: number | undefined = hit?.object.userData.index;
      hovered = index != null;
      if (fluid && !reduced) {
        fluid.step(Math.max(dt, 1 / 240));
        fluidTexture.value = fluid.texture;
      }
      if (mist && !reduced) mist.time.value += dt;
      panels.forEach(({ hover }, i) => {
        hover.value += (Number(index === i) - hover.value) * ease(7);
      });
      assets.forEach((asset, i) => {
        let wanted = false;
        if (options.playVideos && !reduced && visibleItems[i]!.video) {
          for (let j = i; j < count; j += length) {
            if (Math.cos((j - position) * slot) > 0.6) {
              wanted = true;
              break;
            }
          }
        }
        asset.update(wanted);
      });

      const showLens = hovered && options.lens;
      if (showLens && hit) {
        glass.mesh.position.copy(hit.point).addScaledVector(normal, 0.028);
        glass.mesh.quaternion.setFromUnitVectors(forward, normal);
      }
      glass.opacity.value +=
        (Number(showLens) - glass.opacity.value) * ease(14);
      glass.mesh.visible = glass.opacity.value > 0.01;
      glass.mesh.scale.setScalar(0.82 + glass.opacity.value * 0.15);
      canvas.style.cursor = dragging
        ? "grabbing"
        : showLens
          ? "none"
          : index != null && visibleItems[index % length]?.href
            ? "pointer"
            : interactive && options.dragRotation
              ? "grab"
              : "default";
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(frame);
    };

    const syncVisibility = () => {
      cancelAnimationFrame(frameId);
      if (visible && !document.hidden) {
        previous = performance.now();
        frameId = requestAnimationFrame(frame);
      } else {
        assets.forEach((asset) => asset.pause());
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      syncVisibility();
    });
    observer.observe(stage);
    document.addEventListener("visibilitychange", syncVisibility, { signal });
    motion.addEventListener(
      "change",
      () => {
        lastStir = null;
      },
      { signal },
    );
    syncVisibility();

    return () => {
      disposed = true;
      navigate.current = null;
      cancelAnimationFrame(frameId);
      listeners.abort();
      observer.disconnect();
      resizeObserver.disconnect();
      assets.forEach((asset) => asset.dispose());
      panels.forEach(({ mesh, mirror }) => {
        mesh.material.dispose();
        mirror?.material.dispose();
      });
      geometry.dispose();
      placeholder.dispose();
      glass.dispose();
      fluid?.dispose();
      mist?.dispose();
      renderer.dispose();
    };
  }, [
    visibleItems,
    panelHeight,
    titleSize,
    titleFont,
    backgroundColor,
    reflection,
    initialSlide,
    isDark,
    reflectionStrength,
    viewOffset,
    interactive,
  ]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      !interactive ||
      !keyboardNavigation ||
      event.target !== event.currentTarget
    )
      return;
    if (
      !["ArrowLeft", "ArrowRight", "Home", "End", "Enter"].includes(event.key)
    )
      return;
    event.preventDefault();
    navigate.current?.(event.key);
  };

  return (
    <div
      ref={stageRef}
      className={cn(
        "relative isolate h-full w-full overflow-hidden text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2",
        className,
      )}
      style={{ backgroundColor: backgroundColor ?? (isDark ? "#000" : "#fff") }}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={interactive && keyboardNavigation ? 0 : undefined}
      onKeyDown={handleKeyDown}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 block h-full w-full"
        style={{
          touchAction: interactive && dragRotation ? "pan-y" : "auto",
          pointerEvents: interactive ? "auto" : "none",
        }}
      />
      <ul className="sr-only">
        {visibleItems.map((item, index) => (
          <li key={`${item.src}-${index}`}>
            {item.href && interactive ? (
              <a
                href={item.href}
                target={item.newTab ? "_blank" : undefined}
                rel={item.newTab ? "noopener noreferrer" : undefined}
                onFocus={() => navigate.current?.(index)}
              >
                {item.title ? `${item.title} — ${item.alt}` : item.alt}
              </a>
            ) : (
              <>{item.title ? `${item.title} — ${item.alt}` : item.alt}</>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
