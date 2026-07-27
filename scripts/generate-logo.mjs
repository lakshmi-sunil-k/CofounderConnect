/**
 * Renders the Cofounder Connect logo — two interlocked links as actual 3D
 * geometry — and bakes it into every asset the app and the browser need:
 *
 *   public/logo-mark.png         256px, used by <LogoBadge> everywhere in the UI
 *   public/favicon.ico           16-256px, optically sized per entry
 *   public/apple-touch-icon.png  180px, opaque, square (iOS masks its own corners)
 *
 * This is a small offline path tracer rather than a drawing: the two links are
 * tori that genuinely pass through one another — tilted in opposite directions
 * about X, so the left link is in front at the upper crossing and behind at the
 * lower one. The interlock is real geometry, so the shading, the occlusion and
 * the contact shadow all agree with each other. Lighting mirrors the landing
 * page scenes in src/components/three: warm key from the upper right, cool rim
 * from behind left, ambient bounce off the tile.
 *
 * Ray-marched by hand because a headless GPU is not worth a dependency for an
 * asset that changes once a year. Takes a few seconds.
 *
 *   npm run icons
 */

import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC_DIR = path.resolve(fileURLToPath(new URL("../public", import.meta.url)));

/* ------------------------------- colour ---------------------------------- */

/** oklch -> sRGB 0..1. The design tokens in styles.css are authored in oklch. */
function oklch(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
}

// --accent, lifted and dropped for the tile gradient. The tile is deliberately
// not --primary: that token inverts between themes and an icon is one fixed file.
const TILE_TOP = oklch(0.62, 0.155, 256);
const TILE_BOTTOM = oklch(0.42, 0.145, 262);
const LINK_ALBEDO = [0.97, 0.975, 1.0]; // near-white, faintly cool
const KEY = norm([0.48, 0.7, 0.62]);
const RIM = norm([-0.62, 0.2, -0.42]);

/* ------------------------------- vec3 ------------------------------------ */

function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/* ------------------------------ geometry --------------------------------- */

// Ring radius, tube radius and centre offset, in tile units where the tile
// spans -1..1. Sized so the mark occupies ~65% of the tile width.
const RING_R = 0.365;
const TUBE_R = 0.087;
const OFFSET = 0.208;
const TILT = (23 * Math.PI) / 180; // opposite about X — this is the interlock

const LINKS = [
  { cx: -OFFSET, tilt: +TILT },
  { cx: +OFFSET, tilt: -TILT },
];

/** Torus with its axis along Z (so it faces the camera), tilted about X. */
function sdLink(p, link, spec) {
  const x = p[0] - link.cx * spec.spread;
  const angle = -link.tilt * spec.tiltScale;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const y = p[1] * c - p[2] * s;
  const z = p[1] * s + p[2] * c;
  const q = Math.hypot(x, y) - RING_R;
  return Math.hypot(q, z) - spec.tube;
}

function map(p, spec) {
  const a = sdLink(p, LINKS[0], spec);
  const b = sdLink(p, LINKS[1], spec);
  return a < b ? a : b;
}

function normalAt(p, spec) {
  const e = 0.0012;
  return norm([
    map([p[0] + e, p[1], p[2]], spec) - map([p[0] - e, p[1], p[2]], spec),
    map([p[0], p[1] + e, p[2]], spec) - map([p[0], p[1] - e, p[2]], spec),
    map([p[0], p[1], p[2] + e], spec) - map([p[0], p[1], p[2] - e], spec),
  ]);
}

function march(ro, rd, spec) {
  let t = 0.1;
  for (let i = 0; i < 80; i++) {
    const d = map([ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t], spec);
    if (d < 0.0006) return t;
    t += d;
    if (t > 6) break;
  }
  return -1;
}

/** Standard SDF soft shadow — the penumbra widens with distance from the caster. */
function softShadow(origin, dir, spec) {
  let res = 1;
  let t = 0.03;
  for (let i = 0; i < 40; i++) {
    const d = map([origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t], spec);
    if (d < 0.0008) return 0;
    res = Math.min(res, (7 * d) / t);
    t += Math.min(Math.max(d, 0.012), 0.16);
    if (t > 2.2) break;
  }
  return Math.min(Math.max(res, 0), 1);
}

/* ------------------------------- shading --------------------------------- */

const EYE = [0, 0, 3.1];
const TILE_Z = -0.34; // the plane the links float above and cast onto

/** Rounded-square coverage in tile space, -1..1. */
function tileCoverage(u, v, radius) {
  const dx = Math.abs(u) - (1 - radius);
  const dy = Math.abs(v) - (1 - radius);
  if (dx < 0 && dy < 0) return true;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) <= radius;
}

function shadeLink(p, n, view, spec) {
  const shadow = 0.35 + 0.65 * softShadow(p, KEY, spec);
  const key = Math.max(dot(n, KEY), 0) * shadow;
  const rim = Math.max(dot(n, RIM), 0) * 0.45;

  // Ambient bounce: the tile is below and behind, so upward-facing surfaces
  // pick up sky and downward-facing ones pick up the blue of the tile.
  const sky = 0.5 + 0.5 * n[1];
  const ambient = mix(mul(TILE_BOTTOM, 0.55), [0.62, 0.66, 0.74], sky);

  let colour = [0, 0, 0];
  colour = add(colour, [
    LINK_ALBEDO[0] * (ambient[0] * 0.55 + key * 0.95 + rim * 0.55),
    LINK_ALBEDO[1] * (ambient[1] * 0.55 + key * 0.95 + rim * 0.6),
    LINK_ALBEDO[2] * (ambient[2] * 0.55 + key * 0.95 + rim * 0.7),
  ]);

  // Blinn-Phong highlight, plus a Fresnel edge so the tube reads as polished.
  const h = norm(add(KEY, mul(view, -1)));
  const specular = Math.pow(Math.max(dot(n, h), 0), 62) * 0.95 * shadow;
  const fresnel = Math.pow(1 - Math.max(dot(n, mul(view, -1)), 0), 3.5) * 0.35;
  return add(colour, [specular + fresnel, specular + fresnel, specular + fresnel * 1.1]);
}

function shadeTile(u, v, p, spec) {
  // Vertical gradient with a soft radial lift behind the mark, so the tile has
  // some depth of its own rather than reading as flat stock.
  const g = (v + 1) / 2; // 0 bottom .. 1 top
  let colour = mix(TILE_BOTTOM, TILE_TOP, g * g * (3 - 2 * g));
  const glow = Math.max(0, 1 - Math.hypot(u, v - 0.12) / 1.35);
  colour = mix(colour, TILE_TOP, glow * glow * 0.35);

  const shadow = softShadow(p, KEY, spec);
  colour = mul(colour, 0.58 + 0.42 * shadow);

  // Inner top highlight — the bevel every physical tile has.
  const edge = Math.max(0, 1 - (1 - v) / 0.09) * 0.5 + Math.max(0, 1 - (v + 1) / 0.16) * -0.12;
  return [colour[0] + edge * 0.5, colour[1] + edge * 0.55, colour[2] + edge * 0.6];
}

/* ------------------------------- render ---------------------------------- */

/**
 * Optical sizing. A shaded 3D object turns to mush in a 16px tab strip — the
 * highlight, the shadow and the hole through each ring all land inside a pixel.
 * So the smallest entry keeps the silhouette but drops to flat shading, the way
 * platform icon sets ship a simplified small variant. Between the two, a fatter
 * tube holds the ring holes open.
 */
function specFor(size) {
  // The flat variant has no depth to convey, so it drops the tilt too: head-on
  // circles keep the ring holes as wide as possible at 16px.
  if (size <= 20)
    return {
      tube: TUBE_R * 1.1,
      ss: 5,
      radius: 0.4,
      flat: true,
      tiltScale: 0,
      spread: 1.22,
      zoom: 1.14, // two ring holes need every pixel of width they can get
    };
  if (size <= 40)
    return { tube: TUBE_R * 1.45, ss: 4, radius: 0.42, tiltScale: 1, spread: 1.05, zoom: 1.05 };
  return { tube: TUBE_R, ss: 3, radius: 0.44, tiltScale: 1, spread: 1, zoom: 1 };
}

// The one flat colour the small icon uses, midway through the tile gradient.
const TILE_FLAT = mix(TILE_BOTTOM, TILE_TOP, 0.55);

const encodeSRGB = (v) =>
  Math.round(
    Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)) *
      255,
  );

function render(size, { tile = true, radius } = {}) {
  const spec = specFor(size);
  const SS = spec.ss;
  const scale = spec.zoom; // zooms the mark within the tile, not the tile itself
  const cornerRadius = radius ?? spec.radius;
  const height = size;
  const buf = Buffer.alloc(size * height * 4);

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (((px + (sx + 0.5) / SS) / size) * 2 - 1) / scale;
          const v = -(((py + (sy + 0.5) / SS) / height) * 2 - 1) / scale;

          const covered = tile ? tileCoverage(u * scale, v * scale, cornerRadius) : true;
          if (tile && !covered) continue;

          const target = [u, v, 0];
          const rd = norm([target[0] - EYE[0], target[1] - EYE[1], target[2] - EYE[2]]);
          const t = march(EYE, rd, spec);

          let colour;
          if (t > 0) {
            if (spec.flat) colour = [1, 1, 1];
            else {
              const p = add(EYE, mul(rd, t));
              colour = shadeLink(p, normalAt(p, spec), rd, spec);
            }
          } else if (tile) {
            if (spec.flat) colour = TILE_FLAT;
            else {
              const k = (TILE_Z - EYE[2]) / rd[2];
              colour = shadeTile(u * scale, v * scale, add(EYE, mul(rd, k)), spec);
            }
          } else {
            continue; // transparent outside the mark
          }

          r += colour[0];
          g += colour[1];
          b += colour[2];
          a += 1;
        }
      }

      const n = SS * SS;
      const i = (py * size + px) * 4;
      if (a > 0) {
        buf[i] = encodeSRGB(r / a);
        buf[i + 1] = encodeSRGB(g / a);
        buf[i + 2] = encodeSRGB(b / a);
      }
      buf[i + 3] = Math.round((a / n) * 255);
    }
  }
  return { buf, width: size, height };
}

/* --------------------------------- PNG ----------------------------------- */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG({ buf, width, height }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // truecolour + alpha
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: none
    buf.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* --------------------------------- ICO ----------------------------------- */

function encodeICO(images) {
  const pngs = images.map((image) => encodePNG(image));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length + images.length * 16;
  const entries = images.map((image, i) => {
    const e = Buffer.alloc(16);
    e[0] = image.width === 256 ? 0 : image.width; // 0 means 256 in the directory
    e[1] = image.height === 256 ? 0 : image.height;
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(pngs[i].length, 8);
    e.writeUInt32LE(offset, 12);
    offset += pngs[i].length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs]);
}

/* --------------------------------- run ----------------------------------- */

const write = (name, data) => {
  fs.writeFileSync(path.join(PUBLIC_DIR, name), data);
  console.log(`  ${name}  ${(data.length / 1024).toFixed(1)}kb`);
};

console.log("rendering logo…");
write("logo-mark.png", encodePNG(render(256)));
write("favicon.ico", encodeICO([16, 32, 48, 64, 128, 256].map((s) => render(s))));
// iOS renders any transparency as black and masks the corners itself.
write("apple-touch-icon.png", encodePNG(render(180, { radius: 0 })));
