/**
 * The hero backdrop: a slowly turning cloud of founders, with an edge lit up
 * every second or so as a match is made along it.
 *
 * It is the product's own metaphor rather than an abstract particle field —
 * points are people, edges are compatibility, and the travelling pulse is a
 * connection forming. Everything is drawn in the accent token at low contrast
 * and fogged into the page background, so the hero copy in front of it stays
 * the thing you read first.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  damp,
  easeInOut,
  makeDotTexture,
  mountScene,
  seededRandom,
  type Scene3D,
  type SceneEnv,
  type ScenePalette,
} from "./scene-kit";

export default function FounderNetwork({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    try {
      return mountScene(host, createNetwork);
    } catch {
      // No WebGL — the hero is designed to read without the backdrop, so this
      // is deliberately silent rather than reported.
      return;
    }
  }, []);

  return <div ref={hostRef} aria-hidden className={className} />;
}

/* ------------------------------- geometry ------------------------------- */

/** Neighbours closer than this get an edge; roughly twice the mean spacing. */
const LINK_DISTANCE = 2.15;
const MAX_LINKS_PER_NODE = 3;
const MAX_PULSES = 4;

type Pulse = { edge: number; t: number; speed: number };

function createNetwork(env: SceneEnv): Scene3D {
  const { width, palette, reducedMotion } = env;
  const random = seededRandom(20260727);

  // Small screens carry a lighter cloud: same composition, fewer points to
  // rasterise on the phone GPUs most likely to see it.
  const count = width < 640 ? 90 : width < 1100 ? 150 : 220;

  /* --- nodes ------------------------------------------------------------ */

  const nodePositions = new Float32Array(count * 3);
  // How far each node leans toward the accent rather than the muted token —
  // fixed per node so the cloud has depth without flickering.
  const nodeTone = new Float32Array(count);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    // A shell rather than a solid ball, widened on x so it fills a hero.
    const radius = 3.2 * (0.6 + 0.4 * random());
    nodePositions[i * 3] = Math.cos(theta) * ring * radius * 1.75;
    nodePositions[i * 3 + 1] = y * radius * 0.95;
    nodePositions[i * 3 + 2] = Math.sin(theta) * ring * radius * 1.2;
    nodeTone[i] = random();
  }

  /* --- edges ------------------------------------------------------------ */

  const edges: Array<[number, number]> = [];
  const degree = new Uint8Array(count);
  const neighbours: Array<{ index: number; distance: number }> = [];

  for (let i = 0; i < count; i++) {
    if (degree[i] >= MAX_LINKS_PER_NODE) continue;
    neighbours.length = 0;
    for (let j = i + 1; j < count; j++) {
      if (degree[j] >= MAX_LINKS_PER_NODE) continue;
      const dx = nodePositions[i * 3] - nodePositions[j * 3];
      const dy = nodePositions[i * 3 + 1] - nodePositions[j * 3 + 1];
      const dz = nodePositions[i * 3 + 2] - nodePositions[j * 3 + 2];
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance < LINK_DISTANCE) neighbours.push({ index: j, distance });
    }
    neighbours.sort((a, b) => a.distance - b.distance);
    for (const neighbour of neighbours) {
      if (degree[i] >= MAX_LINKS_PER_NODE) break;
      edges.push([i, neighbour.index]);
      degree[i] += 1;
      degree[neighbour.index] += 1;
    }
  }

  const edgePositions = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], index) => {
    edgePositions.set(nodePositions.subarray(a * 3, a * 3 + 3), index * 6);
    edgePositions.set(nodePositions.subarray(b * 3, b * 3 + 3), index * 6 + 3);
  });

  /* --- objects ---------------------------------------------------------- */

  const dot = makeDotTexture();

  const nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute("position", new THREE.BufferAttribute(nodePositions, 3));
  nodeGeometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const nodeMaterial = new THREE.PointsMaterial({
    size: 0.085,
    map: dot,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const nodes = new THREE.Points(nodeGeometry, nodeMaterial);

  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute("position", new THREE.BufferAttribute(edgePositions, 3));
  edgeGeometry.setAttribute(
    "color",
    new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3),
  );
  const edgeMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const links = new THREE.LineSegments(edgeGeometry, edgeMaterial);

  // Pulses ride a four-vertex point cloud rather than sprites so they cost one
  // draw call and share the cloud's lifecycle. An idle pulse is parked far away
  // and coloured to match the background.
  const pulseGeometry = new THREE.BufferGeometry();
  pulseGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(MAX_PULSES * 3).fill(999), 3),
  );
  pulseGeometry.setAttribute(
    "color",
    new THREE.BufferAttribute(new Float32Array(MAX_PULSES * 3), 3),
  );
  const pulseMaterial = new THREE.PointsMaterial({
    size: 0.26,
    map: dot,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const pulsePoints = new THREE.Points(pulseGeometry, pulseMaterial);
  pulsePoints.frustumCulled = false;

  const cloud = new THREE.Group();
  cloud.add(links, nodes, pulsePoints);
  cloud.rotation.y = -0.4;

  const scene = new THREE.Scene();
  scene.add(cloud);

  const camera = new THREE.PerspectiveCamera(42, env.width / env.height, 0.1, 100);
  camera.position.set(0, 0, 9);

  /* --- colour ----------------------------------------------------------- */

  const nodeColors = nodeGeometry.attributes.color as THREE.BufferAttribute;
  const edgeColors = edgeGeometry.attributes.color as THREE.BufferAttribute;
  const pulseColors = pulseGeometry.attributes.color as THREE.BufferAttribute;

  // Base colours are kept separately so a highlight can be written straight
  // into the attribute each frame and restored from here on the next one.
  const baseNodeColors = new Float32Array(count * 3);
  const baseEdgeColors = new Float32Array(edges.length * 6);
  const highlight = new THREE.Color();
  const idle = new THREE.Color();

  const applyPalette = (next: ScenePalette) => {
    const soft = next.muted.clone().lerp(next.background, next.dark ? 0.15 : 0.25);
    const strong = next.accent;
    const scratch = new THREE.Color();

    for (let i = 0; i < count; i++) {
      scratch.copy(soft).lerp(strong, nodeTone[i] * nodeTone[i]);
      scratch.toArray(baseNodeColors, i * 3);
    }

    const edgeTint = next.accent.clone().lerp(next.muted, 0.45);
    for (let i = 0; i < edges.length; i++) {
      edgeTint.toArray(baseEdgeColors, i * 6);
      edgeTint.toArray(baseEdgeColors, i * 6 + 3);
    }

    // On white, a highlight has to get darker to read; on a dark surface it has
    // to get brighter. Same idea inverted, which is what the token pair means.
    highlight
      .copy(next.accent)
      .lerp(next.dark ? new THREE.Color(1, 1, 1) : next.foreground, next.dark ? 0.4 : 0.2);
    idle.copy(next.background);

    nodeColors.array.set(baseNodeColors);
    edgeColors.array.set(baseEdgeColors);
    nodeColors.needsUpdate = true;
    edgeColors.needsUpdate = true;

    for (let i = 0; i < MAX_PULSES; i++) idle.toArray(pulseColors.array as Float32Array, i * 3);
    pulseColors.needsUpdate = true;

    nodeMaterial.opacity = next.dark ? 0.95 : 0.8;
    edgeMaterial.opacity = next.dark ? 0.34 : 0.2;
    pulseMaterial.blending = next.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    pulseMaterial.needsUpdate = true;

    // Fogging to the page background is what gives the cloud its depth; the
    // canvas is transparent, so far points dissolve into the section behind it.
    scene.fog = new THREE.Fog(next.background.getHex(), 6, 17);
  };

  applyPalette(palette);

  /* --- animation -------------------------------------------------------- */

  // Fixed slots rather than a growing list: a pulse's slot is also its vertex
  // in the pulse cloud, so the two can never drift apart mid-frame.
  const pulses: Array<Pulse | null> = Array.from({ length: MAX_PULSES }, () => null);
  let spawnIn = 0.6;
  let pointerX = 0;
  let pointerY = 0;
  let tiltX = 0;
  let tiltY = 0;

  const restoreHighlights = () => {
    for (const pulse of pulses) {
      if (!pulse) continue;
      const [a, b] = edges[pulse.edge];
      nodeColors.array.set(baseNodeColors.subarray(a * 3, a * 3 + 3), a * 3);
      nodeColors.array.set(baseNodeColors.subarray(b * 3, b * 3 + 3), b * 3);
      edgeColors.array.set(
        baseEdgeColors.subarray(pulse.edge * 6, pulse.edge * 6 + 6),
        pulse.edge * 6,
      );
    }
  };

  const scratch = new THREE.Color();
  const pulsePositions = pulseGeometry.attributes.position as THREE.BufferAttribute;

  const frame = (elapsed: number, delta: number) => {
    restoreHighlights();

    spawnIn -= delta;
    if (spawnIn <= 0 && edges.length > 0) {
      const slot = pulses.indexOf(null);
      if (slot !== -1) {
        pulses[slot] = {
          edge: Math.floor(Math.random() * edges.length),
          t: 0,
          speed: 0.45 + Math.random() * 0.35,
        };
        spawnIn = 0.8 + Math.random() * 1.4;
      }
    }

    for (let i = 0; i < MAX_PULSES; i++) {
      const pulse = pulses[i];
      if (!pulse) {
        // Parked well outside the frustum so an idle slot draws nothing.
        (pulsePositions.array as Float32Array).fill(999, i * 3, i * 3 + 3);
        continue;
      }

      pulse.t += delta * pulse.speed;
      if (pulse.t >= 1) {
        pulses[i] = null;
        idle.toArray(pulseColors.array as Float32Array, i * 3);
        (pulsePositions.array as Float32Array).fill(999, i * 3, i * 3 + 3);
        continue;
      }

      const [a, b] = edges[pulse.edge];
      const progress = easeInOut(pulse.t);
      // Brightest mid-flight, fading in and out at the endpoints.
      const intensity = Math.sin(pulse.t * Math.PI);

      for (let axis = 0; axis < 3; axis++) {
        const from = nodePositions[a * 3 + axis];
        const to = nodePositions[b * 3 + axis];
        (pulsePositions.array as Float32Array)[i * 3 + axis] = from + (to - from) * progress;
      }

      scratch.copy(idle).lerp(highlight, intensity);
      scratch.toArray(pulseColors.array as Float32Array, i * 3);

      // The edge and both founders on it brighten as the pulse crosses.
      scratch.fromArray(baseEdgeColors, pulse.edge * 6).lerp(highlight, intensity * 0.9);
      scratch.toArray(edgeColors.array as Float32Array, pulse.edge * 6);
      scratch.toArray(edgeColors.array as Float32Array, pulse.edge * 6 + 3);

      for (const node of [a, b] as const) {
        const proximity = node === a ? 1 - progress : progress;
        scratch.fromArray(baseNodeColors, node * 3).lerp(highlight, proximity * 0.85);
        scratch.toArray(nodeColors.array as Float32Array, node * 3);
      }
    }

    nodeColors.needsUpdate = true;
    edgeColors.needsUpdate = true;
    pulseColors.needsUpdate = true;
    pulsePositions.needsUpdate = true;

    cloud.rotation.y += delta * 0.05;

    tiltX = damp(tiltX, -pointerY * 0.16, 2.4, delta);
    tiltY = damp(tiltY, pointerX * 0.16, 2.4, delta);
    cloud.rotation.x = Math.sin(elapsed * 0.13) * 0.07 + tiltX;
    cloud.rotation.z = Math.sin(elapsed * 0.09) * 0.03 + tiltY * 0.3;

    camera.position.x = damp(camera.position.x, pointerX * 0.55, 2, delta);
    camera.position.y = damp(camera.position.y, pointerY * 0.35, 2, delta);
    camera.lookAt(0, 0, 0);
  };

  return {
    scene,
    camera,
    // A still frame is the whole scene for anyone who asked for reduced motion.
    frame: reducedMotion ? undefined : frame,
    pointer(x, y, inside) {
      pointerX = inside ? x : 0;
      pointerY = inside ? y : 0;
    },
    palette: applyPalette,
  };
}
