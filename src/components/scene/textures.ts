import * as THREE from "three";

/** Small deterministic PRNG so procedural textures are identical on every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const grey = (v: number) => {
  const n = Math.round(Math.max(0, Math.min(1, v)) * 255);
  return `rgb(${n},${n},${n})`;
};

export interface WoodOptions {
  /** "h": grain runs along U (decking). "v": grain runs along V (cladding, fence). */
  orientation: "h" | "v";
  boards: number;
  seams: boolean;
  /** draw staggered butt joints (decking) */
  joints?: boolean;
  seed?: number;
  size?: number;
}

export interface WoodSet {
  map: THREE.CanvasTexture;
  data: THREE.CanvasTexture;
}

/**
 * Greyscale wood grain. The material colour tints it, so one texture serves every finish.
 * Generated once per option set — no image downloads.
 */
export function makeWood(opts: WoodOptions): WoodSet {
  const { orientation, boards, seams, joints = false, seed = 7, size = 512 } = opts;
  const r = rng(seed);
  const W = size * 2;
  const H = size;
  const base = canvas(W, H);
  const ctx = base.getContext("2d")!;
  ctx.fillStyle = grey(0.85);
  ctx.fillRect(0, 0, W, H);

  const bh = H / boards;
  for (let b = 0; b < boards; b++) {
    const y0 = b * bh;
    const tone = 0.78 + r() * 0.17;
    ctx.fillStyle = grey(tone);
    ctx.fillRect(0, y0, W, bh);

    // long fibres
    const fibres = Math.round(bh * 0.9);
    for (let i = 0; i < fibres; i++) {
      const y = y0 + r() * bh;
      const amp = 0.4 + r() * 1.6;
      const freq = (0.002 + r() * 0.006) * Math.PI;
      const ph = r() * 6.28;
      ctx.strokeStyle = grey(tone - 0.05 - r() * 0.2);
      ctx.globalAlpha = 0.1 + r() * 0.3;
      ctx.lineWidth = 0.4 + r() * 1.1;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 16) {
        const yy = y + Math.sin(x * freq + ph) * amp;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // occasional knot with ring distortion
    if (r() > 0.55) {
      const kx = r() * W;
      const ky = y0 + bh * (0.25 + r() * 0.5);
      for (let k = 0; k < 6; k++) {
        ctx.strokeStyle = grey(0.45 + k * 0.04);
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 26 + k * 7, 4 + k * 1.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (joints) {
      const jx = r() * W;
      ctx.fillStyle = grey(0.22);
      ctx.fillRect(jx, y0, 2.5, bh);
    }
    if (seams) {
      ctx.fillStyle = grey(0.2);
      ctx.fillRect(0, y0, W, Math.max(1.5, bh * 0.06));
    }
  }

  // fine speckle so large flat areas don't look plastic
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 16;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  let final = base;
  if (orientation === "v") {
    final = canvas(H, W);
    const c2 = final.getContext("2d")!;
    c2.translate(0, W);
    c2.rotate(-Math.PI / 2);
    c2.drawImage(base, 0, 0);
  }

  const map = new THREE.CanvasTexture(final);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const data = new THREE.CanvasTexture(final);
  data.colorSpace = THREE.NoColorSpace;
  data.wrapS = data.wrapT = THREE.RepeatWrapping;
  data.anisotropy = 8;
  return { map, data };
}

/** Tileable speckle for lawn / gravel / stone. */
export function makeSpeckle(opts: { base: number; variance: number; size?: number; seed?: number; blobs?: number }) {
  const { base, variance, size = 256, seed = 3, blobs = 0 } = opts;
  const r = rng(seed);
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = grey(base);
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < blobs; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 2 + r() * 5;
    ctx.fillStyle = grey(base + (r() - 0.5) * variance * 2.4);
    ctx.globalAlpha = 0.8;
    for (const [ox, oy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * variance * 255;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Tileable ripple normal map for the plunge-bath water. */
export function makeWaterNormal(size = 128) {
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const waves = [
    [1, 2, 0.4, 1],
    [3, 1, 1.9, 0.7],
    [2, 5, 3.1, 0.5],
    [6, 3, 0.7, 0.35],
    [4, 7, 2.2, 0.25],
  ];
  const h = (u: number, v: number) => {
    let s = 0;
    for (const [kx, ky, ph, a] of waves) s += Math.sin(Math.PI * 2 * (kx * u + ky * v) + ph) * a;
    return s;
  };
  const e = 1 / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const dx = (h(u + e, v) - h(u - e, v)) * 0.5;
      const dy = (h(u, v + e) - h(u, v - e)) * 0.5;
      const nx = -dx * 0.9;
      const ny = -dy * 0.9;
      const nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
