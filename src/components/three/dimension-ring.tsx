/**
 * The nine scoring dimensions as a ring of bars you can spin and hover — the
 * same numbers the table below it lists, in a form you can read at a glance.
 *
 * It is a chart before it is an effect: bar height is the published weight and
 * nothing else, and the caption underneath always names what is highlighted, so
 * the visual never says more than the data does.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  damp,
  makeDotTexture,
  mountScene,
  type Scene3D,
  type SceneEnv,
  type ScenePalette,
} from "./scene-kit";

export type RingDimension = {
  label: string;
  /** Fits on a floating tag; the caption still shows the full label. */
  short: string;
  weight: number;
};

type RingConfig = {
  dimensions: readonly RingDimension[];
  labels: Array<HTMLElement | null>;
  onHover: (index: number | null) => void;
};

export default function DimensionRing({
  dimensions,
  className,
}: {
  dimensions: readonly RingDimension[];
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<Array<HTMLElement | null>>([]);
  const [active, setActive] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const config: RingConfig = {
      dimensions,
      labels: labelsRef.current,
      onHover: setActive,
    };

    try {
      const teardown = mountScene(host, (env) => createRing(env, config));
      setReady(true);
      return () => {
        teardown();
        setReady(false);
      };
    } catch {
      // No WebGL. The table below carries the same numbers, so the section
      // still makes its point without this.
      return;
    }
  }, [dimensions]);

  const hovered = active === null ? null : dimensions[active];

  return (
    <div className={className}>
      <div ref={hostRef} className="relative h-[260px] select-none sm:h-[340px]">
        <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
          {dimensions.map((dimension, index) => (
            <span
              key={dimension.label}
              ref={(element) => {
                labelsRef.current[index] = element;
              }}
              // No `style` prop on purpose: the scene writes transform and
              // opacity straight onto the node every frame, and React would
              // undo that on each hover-driven re-render if it owned the prop.
              // `opacity-0` keeps the tag hidden until the first layout pass.
              className={`absolute left-0 top-0 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10px] font-medium tabular opacity-0 transition-colors duration-200 ${
                active === index
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border bg-background/70 text-muted-foreground"
              }`}
            >
              {dimension.short} {dimension.weight}%
            </span>
          ))}
        </div>
      </div>

      <p className="mt-2 h-5 text-center text-xs text-muted-foreground">
        {hovered ? (
          <span>
            <span className="text-foreground">{hovered.label}</span> — {hovered.weight}% of the
            overall score
          </span>
        ) : ready ? (
          "Drag to spin · hover a bar for its dimension"
        ) : null}
      </p>
    </div>
  );
}

/* --------------------------------- scene -------------------------------- */

const RING_RADIUS = 2.5;
const BAR_WIDTH = 0.44;

function createRing(env: SceneEnv, config: RingConfig): Scene3D {
  const { renderer, palette, reducedMotion, invalidate } = env;
  const { dimensions } = config;

  const weights = dimensions.map((dimension) => dimension.weight);
  const minWeight = Math.min(...weights);
  const maxWeight = Math.max(...weights);
  // Bars start at a visible stub rather than zero so the lightest dimension is
  // still a bar, and the span stays proportional to the spread of the weights.
  const heightOf = (weight: number) =>
    0.85 + ((weight - minWeight) / Math.max(maxWeight - minWeight, 1)) * 1.85;

  const scene = new THREE.Scene();
  const group = new THREE.Group();
  scene.add(group);

  const camera = new THREE.PerspectiveCamera(38, env.width / env.height, 0.1, 100);
  camera.position.set(0, 2.7, 7.4);
  camera.lookAt(0, 0.95, 0);

  /* --- bars ------------------------------------------------------------- */

  const barGeometry = new THREE.BoxGeometry(BAR_WIDTH, 1, BAR_WIDTH);
  barGeometry.translate(0, 0.5, 0); // pivot at the base, so scale.y is height

  const shadowTexture = makeDotTexture();
  const shadowGeometry = new THREE.PlaneGeometry(1.5, 1.5);

  const bars: THREE.Mesh[] = [];
  const barMaterials: THREE.MeshStandardMaterial[] = [];
  const shadowMaterials: THREE.MeshBasicMaterial[] = [];
  const anchors: THREE.Object3D[] = [];
  const angles: number[] = [];
  const heights: number[] = [];
  const hover: number[] = [];

  dimensions.forEach((dimension, index) => {
    const angle = (index / dimensions.length) * Math.PI * 2;
    const x = Math.sin(angle) * RING_RADIUS;
    const z = Math.cos(angle) * RING_RADIUS;
    const height = heightOf(dimension.weight);

    const material = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 });
    const bar = new THREE.Mesh(barGeometry, material);
    bar.position.set(x, 0, z);
    bar.scale.y = height;
    bar.rotation.y = -angle;
    bar.userData.index = index;
    group.add(bar);

    const shadowMaterial = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      color: 0x000000,
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.position.set(x, 0.005, z);
    shadow.rotation.x = -Math.PI / 2;
    group.add(shadow);

    const anchor = new THREE.Object3D();
    anchor.position.set(x, height + 0.34, z);
    group.add(anchor);

    bars.push(bar);
    barMaterials.push(material);
    shadowMaterials.push(shadowMaterial);
    anchors.push(anchor);
    angles.push(angle);
    heights.push(height);
    hover.push(0);
  });

  /* --- floor ------------------------------------------------------------ */

  const floorGeometry = new THREE.RingGeometry(RING_RADIUS - 0.5, RING_RADIUS + 0.5, 96);
  const floorMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  /* --- light ------------------------------------------------------------ */

  const ambient = new THREE.AmbientLight(0xffffff, 1.1);
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(3.5, 6, 4);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8);
  rim.position.set(-4, 2, -3);
  scene.add(ambient, key, rim);

  /* --- colour ----------------------------------------------------------- */

  const baseColors = dimensions.map(() => new THREE.Color());
  const highlightColor = new THREE.Color();

  const applyPalette = (next: ScenePalette) => {
    const low = next.muted.clone().lerp(next.background, next.dark ? 0.25 : 0.35);
    dimensions.forEach((dimension, index) => {
      const t = (dimension.weight - minWeight) / Math.max(maxWeight - minWeight, 1);
      // Heavier dimensions read as accent, lighter ones recede toward the
      // neutral the rest of the page uses for secondary information.
      baseColors[index].copy(low).lerp(next.accent, 0.25 + t * 0.75);
      barMaterials[index].color.copy(baseColors[index]);
      barMaterials[index].emissive.copy(next.accent);
      shadowMaterials[index].opacity = next.dark ? 0.5 : 0.22;
    });

    highlightColor
      .copy(next.accent)
      .lerp(next.dark ? new THREE.Color(1, 1, 1) : next.foreground, 0.2);
    floorMaterial.color.copy(next.muted);
    ambient.intensity = next.dark ? 0.75 : 1.1;
    key.intensity = next.dark ? 1.7 : 2.1;
  };

  applyPalette(palette);

  /* --- layout ----------------------------------------------------------- */

  let viewWidth = env.width;
  let viewHeight = env.height;
  const projected = new THREE.Vector3();

  const layoutLabels = () => {
    for (let index = 0; index < anchors.length; index++) {
      const element = config.labels[index];
      if (!element) continue;

      anchors[index].getWorldPosition(projected).project(camera);
      const x = (projected.x * 0.5 + 0.5) * viewWidth;
      const y = (-projected.y * 0.5 + 0.5) * viewHeight;

      // Tags on the far side of the ring fade rather than fight the front ones.
      const facing = Math.cos(angles[index] + group.rotation.y);
      const opacity = THREE.MathUtils.clamp((facing + 0.35) / 1.2, 0, 1);

      element.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      element.style.opacity = (0.12 + opacity * 0.88).toFixed(3);
    }
  };

  /* --- interaction ------------------------------------------------------- */

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerInside = false;
  let pickPending = false;
  let activeIndex: number | null = null;
  let spin = -0.35;
  let dragging = false;
  let dragFrom = 0;
  let spinFrom = 0;

  const pick = () => {
    pickPending = false;
    let next: number | null = null;
    if (pointerInside && !dragging) {
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(bars, false)[0];
      if (hit) next = hit.object.userData.index as number;
    }
    if (next === activeIndex) return;
    activeIndex = next;
    config.onHover(next);
  };

  const canvas = renderer.domElement;
  canvas.style.cursor = "grab";
  canvas.style.touchAction = "pan-y"; // never swallow a vertical scroll

  const onDragStart = (event: PointerEvent) => {
    dragging = true;
    dragFrom = event.clientX;
    spinFrom = spin;
    canvas.style.cursor = "grabbing";
    canvas.setPointerCapture(event.pointerId);
  };

  const onDragMove = (event: PointerEvent) => {
    if (!dragging) return;
    spin = spinFrom + ((event.clientX - dragFrom) / Math.max(viewWidth, 1)) * Math.PI * 2.2;
    group.rotation.y = spin;
    if (reducedMotion) {
      layoutLabels();
      invalidate();
    }
  };

  const onDragEnd = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = "grab";
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  };

  canvas.addEventListener("pointerdown", onDragStart);
  canvas.addEventListener("pointermove", onDragMove);
  canvas.addEventListener("pointerup", onDragEnd);
  canvas.addEventListener("pointercancel", onDragEnd);

  group.rotation.y = spin;
  layoutLabels();

  const frame = (elapsed: number, delta: number) => {
    if (pickPending) pick();

    // Spinning stops while you are reading a bar or holding the ring.
    if (!dragging && activeIndex === null) spin += delta * 0.16;
    if (!dragging) group.rotation.y = spin;

    for (let index = 0; index < bars.length; index++) {
      const target = index === activeIndex ? 1 : 0;
      hover[index] = damp(hover[index], target, 9, delta);
      const lift = hover[index];

      barMaterials[index].emissiveIntensity = lift * 0.55;
      barMaterials[index].color.copy(baseColors[index]).lerp(highlightColor, lift * 0.6);

      const breathe = Math.sin(elapsed * 1.1 + index * 0.7) * 0.012;
      bars[index].scale.y = heights[index] * (1 + breathe + lift * 0.06);
      bars[index].scale.x = bars[index].scale.z = 1 + lift * 0.12;
      anchors[index].position.y = heights[index] * (1 + breathe + lift * 0.06) + 0.34 + lift * 0.1;
    }

    layoutLabels();
  };

  return {
    scene,
    camera,
    frame: reducedMotion ? undefined : frame,
    resize(width, height) {
      viewWidth = width;
      viewHeight = height;
      layoutLabels();
    },
    pointer(x, y, inside) {
      ndc.set(x, y);
      pointerInside = inside;
      if (reducedMotion) {
        pick();
        invalidate();
      } else {
        pickPending = true;
      }
    },
    palette: applyPalette,
    dispose() {
      canvas.removeEventListener("pointerdown", onDragStart);
      canvas.removeEventListener("pointermove", onDragMove);
      canvas.removeEventListener("pointerup", onDragEnd);
      canvas.removeEventListener("pointercancel", onDragEnd);
      config.onHover(null);
    },
  };
}
