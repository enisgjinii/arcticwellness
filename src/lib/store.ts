import { create } from "zustand";
import {
  BED,
  ICE_BATHS,
  LIMITS,
  SAUNAS,
  byId,
  type CameraView,
  type FinishId,
  type IceBathId,
  type ItemKey,
  type LightingId,
  type ProjectType,
  type SaunaId,
} from "./config";

type Vec2 = [number, number];

interface Design {
  sauna: SaunaId;
  iceBath: IceBathId;
  finish: FinishId;
  lighting: LightingId;
  width: number;
  length: number;
  saunaPos: Vec2;
  bathPos: Vec2;
  /** quarter turns, 0..3 */
  saunaRot: number;
  bathRot: number;
  projectType: ProjectType;
  notes: string;
}

interface UiState {
  started: boolean;
  sceneReady: boolean;
  webglFailed: boolean;
  selected: ItemKey | null;
  dragging: boolean;
  orbit: boolean;
  summaryOpen: boolean;
  panelOpen: boolean;
  enquiryOpen: boolean;
  aboutOpen: boolean;
  cameraCmd: { view: CameraView; nonce: number } | { view: "zoom"; delta: number; nonce: number };
  toast: { id: number; msg: string } | null;
}

interface Actions {
  start: () => void;
  setSceneReady: () => void;
  setWebglFailed: () => void;
  setSauna: (id: SaunaId) => void;
  setIceBath: (id: IceBathId) => void;
  setFinish: (id: FinishId) => void;
  setLighting: (id: LightingId) => void;
  setWidth: (v: number) => void;
  setLength: (v: number) => void;
  setPos: (key: ItemKey, x: number, z: number) => void;
  rotate: (key: ItemKey) => void;
  setProjectType: (t: ProjectType) => void;
  setNotes: (n: string) => void;
  select: (key: ItemKey | null) => void;
  focus: (key: ItemKey) => void;
  setDragging: (d: boolean) => void;
  toggleOrbit: () => void;
  setView: (view: CameraView) => void;
  zoom: (delta: number) => void;
  set: (patch: Partial<UiState>) => void;
  showToast: (msg: string) => void;
  reset: () => void;
}

const DEFAULT_DESIGN: Design = {
  sauna: "nordic",
  iceBath: "fjell",
  finish: "natural",
  lighting: "day",
  width: LIMITS.width.def,
  length: LIMITS.length.def,
  saunaPos: [-2.1, -2.1],
  bathPos: [2.4, -0.7],
  saunaRot: 0,
  bathRot: 0,
  projectType: "residential",
  notes: "",
};

export type Store = Design & UiState & Actions;

/** Half extents (x, z) of an item given its footprint and quarter-turn rotation. */
export function halfExtents(s: Design, key: ItemKey): Vec2 {
  const fp =
    key === "sauna" ? byId(SAUNAS, s.sauna).footprint : byId(ICE_BATHS, s.iceBath).footprint;
  const rot = key === "sauna" ? s.saunaRot : s.bathRot;
  const swap = rot % 2 === 1;
  return swap ? [fp.d / 2, fp.w / 2] : [fp.w / 2, fp.d / 2];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const MARGIN = 0.15;
const GAP = 0.35;

/** Keep an item on the deck and out of the other item's footprint. */
function place(s: Design, key: ItemKey, x: number, z: number): Vec2 {
  const [hx, hz] = halfExtents(s, key);
  const maxX = Math.max(0, s.width / 2 - hx - MARGIN);
  const maxZ = Math.max(0, s.length / 2 - hz - MARGIN);
  let px = clamp(x, -maxX, maxX);
  let pz = clamp(z, -maxZ, maxZ);

  const other: ItemKey = key === "sauna" ? "bath" : "sauna";
  const [ox, oz] = other === "sauna" ? s.saunaPos : s.bathPos;
  const [ohx, ohz] = halfExtents(s, other);
  const dx = px - ox;
  const dz = pz - oz;
  const px2 = hx + ohx + GAP - Math.abs(dx);
  const pz2 = hz + ohz + GAP - Math.abs(dz);
  if (px2 > 0 && pz2 > 0) {
    // overlapping: push out along the axis of least penetration
    if (px2 < pz2) {
      px = ox + Math.sign(dx || 1) * (hx + ohx + GAP);
    } else {
      pz = oz + Math.sign(dz || 1) * (hz + ohz + GAP);
    }
    px = clamp(px, -maxX, maxX);
    pz = clamp(pz, -maxZ, maxZ);
  }
  return [px, pz];
}

/** Re-validate both placements after a change in size, product or rotation. */
function settle(s: Design): Pick<Design, "saunaPos" | "bathPos"> {
  const next: Design = { ...s };
  next.saunaPos = place(next, "sauna", ...next.saunaPos);
  next.bathPos = place(next, "bath", ...next.bathPos);
  next.saunaPos = place(next, "sauna", ...next.saunaPos);
  return { saunaPos: next.saunaPos, bathPos: next.bathPos };
}

let toastId = 0;

export const useStore = create<Store>((set, get) => ({
  ...DEFAULT_DESIGN,
  started: false,
  sceneReady: false,
  webglFailed: false,
  selected: null,
  dragging: false,
  orbit: false,
  summaryOpen: true,
  panelOpen: true,
  enquiryOpen: false,
  aboutOpen: false,
  cameraCmd: { view: "overview", nonce: 0 },
  toast: null,

  start: () => set({ started: true, cameraCmd: { view: "overview", nonce: get().cameraCmd.nonce + 1 } }),
  setSceneReady: () => set({ sceneReady: true }),
  setWebglFailed: () => set({ webglFailed: true, sceneReady: true }),

  setSauna: (id) => {
    set((s) => ({ sauna: id, ...settle({ ...s, sauna: id }) }));
    get().focus("sauna");
  },
  setIceBath: (id) => {
    set((s) => ({ iceBath: id, ...settle({ ...s, iceBath: id }) }));
    get().focus("bath");
  },
  setFinish: (id) => set({ finish: id }),
  setLighting: (id) => set({ lighting: id }),
  setWidth: (v) =>
    set((s) => {
      const width = clamp(v, LIMITS.width.min, LIMITS.width.max);
      return { width, ...settle({ ...s, width }) };
    }),
  setLength: (v) =>
    set((s) => {
      const length = clamp(v, LIMITS.length.min, LIMITS.length.max);
      return { length, ...settle({ ...s, length }) };
    }),
  setPos: (key, x, z) =>
    set((s) => {
      const p = place(s, key, x, z);
      return key === "sauna" ? { saunaPos: p } : { bathPos: p };
    }),
  rotate: (key) =>
    set((s) => {
      const next = key === "sauna" ? { ...s, saunaRot: (s.saunaRot + 1) % 4 } : { ...s, bathRot: (s.bathRot + 1) % 4 };
      return { saunaRot: next.saunaRot, bathRot: next.bathRot, ...settle(next) };
    }),
  setProjectType: (projectType) => set({ projectType }),
  setNotes: (notes) => set({ notes: notes.slice(0, 600) }),
  select: (selected) => set({ selected }),
  focus: (key) =>
    set((s) => ({ selected: key, cameraCmd: { view: key === "sauna" ? "sauna" : "bath", nonce: s.cameraCmd.nonce + 1 } })),
  setDragging: (dragging) => set({ dragging }),
  toggleOrbit: () => set((s) => ({ orbit: !s.orbit })),
  setView: (view) => set((s) => ({ cameraCmd: { view, nonce: s.cameraCmd.nonce + 1 }, orbit: false })),
  zoom: (delta) => set((s) => ({ cameraCmd: { view: "zoom", delta, nonce: s.cameraCmd.nonce + 1 } })),
  set: (patch) => set(patch),
  showToast: (msg) => set({ toast: { id: ++toastId, msg } }),
  reset: () =>
    set((s) => ({
      ...DEFAULT_DESIGN,
      selected: null,
      orbit: false,
      cameraCmd: { view: "overview", nonce: s.cameraCmd.nonce + 1 },
    })),
}));

export const BOUNDARY = (width: number, length: number) => ({
  hx: width / 2 + BED,
  hz: length / 2 + BED,
});

/* Non-reactive registry so UI can trigger a canvas capture without storing a function in state. */
let capture: (() => string | null) | null = null;
export const registerCapture = (fn: (() => string | null) | null) => {
  capture = fn;
};
export const captureFrame = () => capture?.() ?? null;
