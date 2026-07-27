/**
 * Shared plumbing for the WebGL scenes on the landing page.
 *
 * Every scene here is decoration: it sits behind or beside content that already
 * reads on its own, so the rules are the same for all of them —
 *
 * - Colours come from the CSS tokens in `styles.css`, resolved at runtime, so a
 *   scene never carries its own palette out of sync with the theme toggle.
 * - Nothing animates off-screen, in a hidden tab, or for a visitor who asked for
 *   reduced motion. A paused scene still renders a single frame so it looks
 *   composed rather than missing.
 * - `mountScene` returns its own teardown, and disposes every GPU resource the
 *   scene allocated. Route changes remount these components freely.
 *
 * Import this only from modules that are themselves loaded lazily — it pulls in
 * three, which has no business in the initial bundle.
 */
import * as THREE from "three";

export type ScenePalette = {
  dark: boolean;
  background: THREE.Color;
  foreground: THREE.Color;
  muted: THREE.Color;
  accent: THREE.Color;
  success: THREE.Color;
};

export type SceneEnv = {
  renderer: THREE.WebGLRenderer;
  width: number;
  height: number;
  palette: ScenePalette;
  reducedMotion: boolean;
  /**
   * Repaints a paused scene. Under reduced motion there is no loop, so a scene
   * that still reacts to input (hover, drag) calls this to show the result.
   */
  invalidate: () => void;
};

export type Scene3D = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Advance the simulation. Never called when the scene is paused. */
  frame?: (elapsed: number, delta: number) => void;
  resize?: (width: number, height: number) => void;
  /** Pointer in -1..1 container space; `inside` is false once it leaves. */
  pointer?: (x: number, y: number, inside: boolean) => void;
  palette?: (palette: ScenePalette) => void;
  dispose?: () => void;
};

/* ------------------------------- palette -------------------------------- */

let colorProbe: CanvasRenderingContext2D | null = null;

/**
 * Resolves any CSS colour string — including the `oklch()` the tokens are
 * written in, which three cannot parse — by asking the browser to paint one
 * pixel of it and reading the result back.
 */
function cssColorToThree(value: string, fallback: string): THREE.Color {
  const color = new THREE.Color();
  if (!colorProbe) {
    colorProbe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  }
  if (!colorProbe) return color.set(fallback);

  // Seeding with the fallback first means an unparseable value (an engine
  // without oklch support) leaves the fallback in place rather than black.
  colorProbe.fillStyle = fallback;
  colorProbe.fillStyle = value;
  colorProbe.fillRect(0, 0, 1, 1);
  const [r, g, b] = colorProbe.getImageData(0, 0, 1, 1).data;
  return color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

export function readPalette(): ScenePalette {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const token = (name: string, fallback: string) =>
    cssColorToThree(styles.getPropertyValue(name).trim(), fallback);

  return {
    dark: root.classList.contains("dark"),
    background: token("--background", "#ffffff"),
    foreground: token("--foreground", "#1a1d23"),
    muted: token("--muted-foreground", "#71757e"),
    accent: token("--accent", "#2f6fdd"),
    success: token("--success", "#2f8f5b"),
  };
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* -------------------------------- mount --------------------------------- */

/**
 * Creates a renderer sized to `container`, drives the scene `create` returns,
 * and hands back a teardown. Throws if WebGL is unavailable — callers should
 * treat that as "render nothing" rather than an error worth surfacing.
 */
export function mountScene(container: HTMLElement, create: (env: SceneEnv) => Scene3D): () => void {
  const reducedMotion = prefersReducedMotion();

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  let width = Math.max(container.clientWidth, 1);
  let height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height, false);

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  const clock = new THREE.Clock();
  let raf = 0;
  let onScreen = true;
  let tabVisible = !document.hidden;

  let view: Scene3D | null = null;
  const render = () => {
    if (view) renderer.render(view.scene, view.camera);
  };

  view = create({
    renderer,
    width,
    height,
    palette: readPalette(),
    reducedMotion,
    // A no-op while the loop is running — that frame is already coming.
    invalidate: () => {
      if (!raf) render();
    },
  });
  const scene3d: Scene3D = view;

  /* --- loop ------------------------------------------------------------- */

  const tick = () => {
    raf = requestAnimationFrame(tick);
    // Clamped so a backgrounded tab doesn't resume with one enormous step.
    scene3d.frame?.(clock.elapsedTime, Math.min(clock.getDelta(), 0.05));
    render();
  };

  const start = () => {
    if (raf || reducedMotion || !onScreen || !tabVisible) return;
    clock.getDelta(); // drop the gap accumulated while paused
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  };

  /* --- observers -------------------------------------------------------- */

  const resizeObserver = new ResizeObserver(() => {
    const next = { w: Math.max(container.clientWidth, 1), h: Math.max(container.clientHeight, 1) };
    if (next.w === width && next.h === height) return;
    width = next.w;
    height = next.h;
    renderer.setSize(width, height, false);
    scene3d.camera.aspect = width / height;
    scene3d.camera.updateProjectionMatrix();
    scene3d.resize?.(width, height);
    render();
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    },
    { rootMargin: "120px" },
  );
  intersectionObserver.observe(container);

  const onVisibility = () => {
    tabVisible = !document.hidden;
    if (tabVisible) start();
    else stop();
  };
  document.addEventListener("visibilitychange", onVisibility);

  // The theme toggle swaps a class on <html>; scenes re-read their tokens from
  // it rather than being told about the change through props.
  const themeObserver = new MutationObserver(() => {
    scene3d.palette?.(readPalette());
    if (!raf) render();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  /* --- pointer ---------------------------------------------------------- */

  // Tracked on the window so a scene sitting behind text still follows the
  // cursor while it is over that text.
  const onPointerMove = (event: PointerEvent) => {
    if (!scene3d.pointer) return;
    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    const inside = x >= -1 && x <= 1 && y >= -1 && y <= 1;
    scene3d.pointer(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1), inside);
  };
  const onPointerLeave = () => scene3d.pointer?.(0, 0, false);

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);

  render();
  start();

  return () => {
    stop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    themeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    scene3d.dispose?.();
    disposeTree(scene3d.scene);
    renderer.dispose();
    canvas.remove();
  };
}

/** Frees every geometry, material, and texture reachable from `root`. */
export function disposeTree(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as Partial<THREE.Mesh>;
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

/* -------------------------------- helpers -------------------------------- */

/**
 * Deterministic PRNG. The point clouds below are shaped by hand against a fixed
 * seed, so every visitor gets the composition that was actually tuned.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft radial dot, used as the sprite for every point and pulse in these scenes. */
export function makeDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.92)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Frame-rate independent damping — `speed` is roughly "per second". */
export function damp(current: number, target: number, speed: number, delta: number): number {
  return current + (target - current) * (1 - Math.exp(-speed * delta));
}

export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
