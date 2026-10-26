import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils } from "three";
import { useStore } from "@/lib/store";

/**
 * Mutable per-frame state shared between scene components. Kept outside React so the
 * animated deck size and lighting factors never trigger re-renders.
 */
export const live = {
  /** animated space size in metres */
  width: 9,
  length: 7,
  /** 0 = daylight, 1 = full night */
  night: 0,
  /** 0..1 how much warm golden-hour light */
  dusk: 0,
};

export const DECK_H = 0.14;

/** Driver: damps width/length toward the store and night/dusk toward the lighting mode. */
export function LiveDriver() {
  useFrame((_, dt) => {
    const s = useStore.getState();
    live.width = MathUtils.damp(live.width, s.width, 5, dt);
    live.length = MathUtils.damp(live.length, s.length, 5, dt);
    const nightT = s.lighting === "evening" ? 1 : s.lighting === "sunset" ? 0.3 : 0;
    const duskT = s.lighting === "sunset" ? 1 : 0;
    live.night = MathUtils.damp(live.night, nightT, 2.2, dt);
    live.dusk = MathUtils.damp(live.dusk, duskT, 2.2, dt);
  }, -10);
  return null;
}

/** Calls `layout` whenever the animated dimensions changed (and once on mount). */
export function useDimsLayout(layout: (w: number, l: number) => void) {
  const last = useRef({ w: -1, l: -1 });
  useFrame(() => {
    if (Math.abs(last.current.w - live.width) > 0.0005 || Math.abs(last.current.l - live.length) > 0.0005) {
      last.current = { w: live.width, l: live.length };
      layout(live.width, live.length);
    }
  });
}
