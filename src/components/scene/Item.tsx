"use client";

import { Html } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RotateCw } from "lucide-react";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { ICE_BATHS, SAUNAS, byId, type ItemKey } from "@/lib/config";
import { useStore } from "@/lib/store";
import { flatShape, roundedRect, useGeometry } from "./geo";
import { DECK_H } from "./live";

const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DECK_H);
const ndc = new THREE.Vector2();
const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();

/** Scales a freshly swapped model in so product changes feel deliberate, not abrupt. */
function Pop({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!g.current || t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 2.6);
    const e = 1 - Math.pow(1 - t.current, 3);
    const s = 0.9 + e * 0.1;
    g.current.scale.set(s, s, s);
  });
  return (
    <group ref={g} scale={0.9}>
      {children}
    </group>
  );
}

interface Props {
  itemKey: ItemKey;
  popKey: string;
  height: number;
  children: ReactNode;
}

/** A draggable, rotatable object that sits on the deck. */
export function Item({ itemKey, popKey, height, children }: Props) {
  const pos = useStore((s) => (itemKey === "sauna" ? s.saunaPos : s.bathPos));
  const rot = useStore((s) => (itemKey === "sauna" ? s.saunaRot : s.bathRot));
  const productId = useStore((s) => (itemKey === "sauna" ? s.sauna : s.iceBath));
  const selected = useStore((s) => s.selected === itemKey);
  const setPos = useStore((s) => s.setPos);
  const select = useStore((s) => s.select);
  const setDragging = useStore((s) => s.setDragging);
  const rotate = useStore((s) => s.rotate);

  const { camera, gl, controls } = useThree();
  const outer = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const fillMat = useRef<THREE.MeshBasicMaterial>(null);
  const hover = useRef(false);
  const drag = useRef<{ ox: number; oz: number } | null>(null);
  const turns = useRef({ last: rot, total: rot });
  const placed = useRef(false);

  const fp = itemKey === "sauna" ? byId(SAUNAS, productId).footprint : byId(ICE_BATHS, productId).footprint;
  const swap = rot % 2 === 1;
  const fw = swap ? fp.d : fp.w;
  const fd = swap ? fp.w : fp.d;

  const ringGeo = useGeometry(() => {
    const s = roundedRect(fw + 0.4, fd + 0.4, 0.32);
    s.holes.push(roundedRect(fw + 0.33, fd + 0.33, 0.28) as unknown as THREE.Path);
    return flatShape(s, 0);
  }, [fw, fd]);
  const fillGeo = useGeometry(() => flatShape(roundedRect(fw + 0.33, fd + 0.33, 0.28), 0), [fw, fd]);

  useEffect(() => {
    // accumulate quarter-turns so the model always spins forward
    const t = turns.current;
    t.total += (rot - t.last + 4) % 4;
    t.last = rot;
  }, [rot]);

  useEffect(() => {
    return () => {
      gl.domElement.style.cursor = "";
    };
  }, [gl]);

  useFrame((_, dt) => {
    const g = outer.current;
    const s = spin.current;
    if (!g || !s) return;
    if (!placed.current) {
      g.position.set(pos[0], DECK_H, pos[1]);
      placed.current = true;
    }
    const k = drag.current ? 26 : 9;
    g.position.x = THREE.MathUtils.damp(g.position.x, pos[0], k, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, pos[1], k, dt);
    s.rotation.y = THREE.MathUtils.damp(s.rotation.y, -turns.current.total * (Math.PI / 2), 8, dt);
    const target = drag.current ? 0.95 : selected ? 0.8 : hover.current ? 0.45 : 0;
    if (ringMat.current) ringMat.current.opacity = THREE.MathUtils.damp(ringMat.current.opacity, target, 12, dt);
    if (fillMat.current) fillMat.current.opacity = THREE.MathUtils.damp(fillMat.current.opacity, drag.current ? 0.16 : selected ? 0.07 : 0, 12, dt);
  });

  const toNdc = (ev: PointerEvent) => {
    const r = gl.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit);
  };

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    select(itemKey);
    const p = e.ray.intersectPlane(plane, hit.clone());
    if (!p) return;
    const [px, pz] = itemKey === "sauna" ? useStore.getState().saunaPos : useStore.getState().bathPos;
    drag.current = { ox: px - p.x, oz: pz - p.z };
    setDragging(true);
    const c = controls as unknown as { enabled: boolean } | null;
    if (c) c.enabled = false;
    gl.domElement.style.cursor = "grabbing";

    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const h = toNdc(ev);
      if (h) setPos(itemKey, h.x + d.ox, h.z + d.oz);
    };
    const end = () => {
      drag.current = null;
      setDragging(false);
      if (c) c.enabled = true;
      gl.domElement.style.cursor = hover.current ? "grab" : "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const label = useMemo(() => (itemKey === "sauna" ? byId(SAUNAS, productId).name + " sauna" : byId(ICE_BATHS, productId).name + " ice bath"), [itemKey, productId]);

  return (
    <group ref={outer}>
      <mesh geometry={ringGeo} position-y={0.012} renderOrder={5}>
        <meshBasicMaterial ref={ringMat} color="#ffffff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={fillGeo} position-y={0.01} renderOrder={4}>
        <meshBasicMaterial ref={fillMat} color="#ffffff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group
        ref={spin}
        onPointerDown={onDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          hover.current = true;
          if (!drag.current) gl.domElement.style.cursor = "grab";
        }}
        onPointerOut={() => {
          hover.current = false;
          if (!drag.current) gl.domElement.style.cursor = "";
        }}
      >
        <Pop key={popKey}>{children}</Pop>
      </group>
      {selected && (
        <Html position={[0, height + 0.55, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
          <div className="flex items-center gap-1 whitespace-nowrap rounded-full bg-[#1f2022]/85 py-1 pr-1 pl-3 text-[11px] font-medium tracking-wide text-[#f3efe8] shadow-lg backdrop-blur-md select-none">
            <span>{label}</span>
            <button
              type="button"
              aria-label={`Rotate ${label}`}
              className="pointer-events-auto flex size-7 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30 active:scale-95"
              onClick={() => rotate(itemKey)}
            >
              <RotateCw className="size-3.5" />
            </button>
          </div>
        </Html>
      )}
    </group>
  );
}
