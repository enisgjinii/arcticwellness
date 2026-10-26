import * as THREE from "three";
import { makeSpeckle, makeWaterNormal, makeWood, type WoodSet } from "./textures";

export interface Assets {
  deck: WoodSet;
  cladding: WoodSet;
  fence: WoodSet;
  interior: WoodSet;
  lawn: THREE.CanvasTexture;
  gravel: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
}

let cache: Assets | null = null;

/** Lazily builds every procedural texture once; client-only (uses canvas). */
export function getAssets(): Assets {
  if (cache) return cache;
  const lawn = makeSpeckle({ base: 0.62, variance: 0.1, blobs: 260, seed: 4 });
  lawn.repeat.set(34, 34);
  const gravel = makeSpeckle({ base: 0.72, variance: 0.38, blobs: 1100, seed: 8 });
  const stone = makeSpeckle({ base: 0.62, variance: 0.18, blobs: 160, seed: 13 });
  const waterNormal = makeWaterNormal();
  waterNormal.repeat.set(2, 2);
  cache = {
    deck: makeWood({ orientation: "h", boards: 8, seams: true, joints: true, seed: 21 }),
    cladding: makeWood({ orientation: "v", boards: 7, seams: true, seed: 5 }),
    fence: makeWood({ orientation: "v", boards: 1, seams: false, seed: 9, size: 256 }),
    interior: makeWood({ orientation: "h", boards: 6, seams: true, seed: 17, size: 256 }),
    lawn,
    gravel,
    stone,
    waterNormal,
  };
  return cache;
}
