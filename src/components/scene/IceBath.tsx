"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { IceBathId } from "@/lib/config";
import { getAssets } from "./assets";
import { extrudeUp, flatShape, ringUp, roundedRect, useGeometry } from "./geo";
import { live } from "./live";

interface Style {
  w: number;
  d: number;
  r: number;
  h: number;
  stave: string;
  staveRough: number;
  rim: string;
  liner: string;
  water: string;
  band: "steel" | "black" | "grooves";
  textured: boolean;
}

const STYLES: Record<IceBathId, Style> = {
  fjell: { w: 1.9, d: 1.0, r: 0.5, h: 0.82, stave: "#c4975f", staveRough: 0.75, rim: "#2a2b2e", liner: "#7fa6ae", water: "#1f6f7c", band: "steel", textured: true },
  "fjell-black": { w: 1.9, d: 1.0, r: 0.5, h: 0.82, stave: "#2b2c2f", staveRough: 0.62, rim: "#131416", liner: "#1d3438", water: "#175963", band: "black", textured: true },
  fjord: { w: 2.0, d: 0.9, r: 0.16, h: 0.84, stave: "#6a7580", staveRough: 0.5, rim: "#d1ccc1", liner: "#8db1b8", water: "#22737f", band: "grooves", textured: false },
};

/** Cylindrical-style UVs for the side walls of a rounded-rect extrusion; flat caps use planar UVs. */
function radialUV(geo: THREE.BufferGeometry, w: number, d: number, r: number, tile: number) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const perim = 2 * (w - 2 * r) + 2 * (d - 2 * r) + 2 * Math.PI * r;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) {
    const us: number[] = [];
    for (let k = 0; k < 3; k++) {
      const j = i + k;
      const x = pos.getX(j);
      const y = pos.getY(j);
      const z = pos.getZ(j);
      if (Math.abs(nor.getY(j)) > 0.7) {
        uv[j * 2] = x / tile;
        uv[j * 2 + 1] = z / tile;
        us.push(NaN);
      } else {
        const th = Math.atan2(z / (d / 2), x / (w / 2));
        us.push(((th / (Math.PI * 2)) * perim) / tile);
        uv[j * 2 + 1] = y / tile;
      }
    }
    if (!Number.isNaN(us[0])) {
      const period = perim / tile;
      const mx = Math.max(...us);
      const mn = Math.min(...us);
      if (mx - mn > period / 2) for (let k = 0; k < 3; k++) if (us[k] < 0) us[k] += period;
      for (let k = 0; k < 3; k++) uv[(i + k) * 2] = us[k];
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export function IceBath({ type }: { type: IceBathId }) {
  const st = STYLES[type];
  const a = useMemo(() => getAssets(), []);
  const { w, d, r, h } = st;
  const wall = 0.14;
  const waterY = h - 0.17;

  const body = useGeometry(
    () => radialUV(ringUp({ w, d, r }, { w: w - wall * 2, d: d - wall * 2, r: Math.max(0.05, r - wall) }, h, 0), w, d, r, 1),
    [type],
  );
  const rim = useGeometry(() => ringUp({ w: w + 0.06, d: d + 0.06, r: r + 0.03 }, { w: w - wall * 2, d: d - wall * 2, r: Math.max(0.05, r - wall) }, 0.05, h), [type]);
  const liner = useGeometry(() => extrudeUp(roundedRect(w - wall * 2, d - wall * 2, Math.max(0.05, r - wall)), h - 0.1, 0.1), [type]);
  const water = useGeometry(
    () => flatShape(roundedRect(w - wall * 2 + 0.01, d - wall * 2 + 0.01, Math.max(0.05, r - wall)), waterY),
    [type],
  );
  const band = (y: number, over = 0.028) =>
    ringUp({ w: w + over, d: d + over, r: r + over / 2 }, { w: w - 0.002, d: d - 0.002, r }, 0.03, y);
  const bandLow = useGeometry(() => band(0.16), [type]);
  const bandHigh = useGeometry(() => band(h - 0.22), [type]);
  const groove1 = useGeometry(() => band(0.3, 0.012), [type]);
  const groove2 = useGeometry(() => band(0.52, 0.012), [type]);
  const groove3 = useGeometry(() => band(0.7, 0.012), [type]);
  const led = useGeometry(() => ringUp({ w: w + 0.05, d: d + 0.05, r: r + 0.025 }, { w: w - 0.01, d: d - 0.01, r }, 0.025, 0.015), [type]);

  const mats = useMemo(() => {
    const staveMat = new THREE.MeshStandardMaterial({
      map: st.textured ? a.cladding.map : null,
      roughnessMap: st.textured ? a.cladding.data : null,
      bumpMap: st.textured ? a.cladding.data : null,
      bumpScale: 0.5,
      color: st.stave,
      roughness: st.staveRough,
      metalness: type === "fjord" ? 0.15 : 0,
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: st.rim, roughness: type === "fjord" ? 0.7 : 0.4, metalness: type === "fjord" ? 0 : 0.5 });
    const linerMat = new THREE.MeshStandardMaterial({ color: st.liner, roughness: 0.35, side: THREE.BackSide });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: st.water,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: 0.93,
      normalMap: a.waterNormal,
      normalScale: new THREE.Vector2(0.05, 0.05),
      envMapIntensity: 0.8,
      emissive: "#35d6e0",
      emissiveIntensity: 0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.1,
    });
    const steel = new THREE.MeshStandardMaterial({ color: st.band === "black" ? "#161719" : "#cfd3d6", roughness: st.band === "black" ? 0.5 : 0.28, metalness: 1 });
    const groove = new THREE.MeshStandardMaterial({ color: "#2f363c", roughness: 0.8 });
    const led = new THREE.MeshStandardMaterial({ color: "#7fb8c2", emissive: "#3fd2e4", emissiveIntensity: 0, roughness: 0.4 });
    const stool = new THREE.MeshStandardMaterial({ map: a.deck.map, roughnessMap: a.deck.data, color: "#c9a37a", roughness: 0.85 });
    return { staveMat, rimMat, linerMat, waterMat, steel, groove, led, stool };
  }, [a, st, type]);

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const light = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    a.waterNormal.offset.x += dt * 0.012;
    a.waterNormal.offset.y += dt * 0.007;
    mats.waterMat.emissiveIntensity = live.night * 0.5 + live.dusk * 0.05;
    mats.led.emissiveIntensity = 0.02 + live.night * 1.6;
    if (light.current) light.current.intensity = live.night * 4;
  });

  return (
    <group>
      <mesh geometry={body} material={mats.staveMat} castShadow receiveShadow />
      <mesh geometry={rim} material={mats.rimMat} castShadow receiveShadow />
      <mesh geometry={liner} material={mats.linerMat} />
      <mesh geometry={water} material={mats.waterMat} />
      {st.band !== "grooves" ? (
        <>
          <mesh geometry={bandLow} material={mats.steel} castShadow />
          <mesh geometry={bandHigh} material={mats.steel} castShadow />
        </>
      ) : (
        <>
          <mesh geometry={groove1} material={mats.groove} />
          <mesh geometry={groove2} material={mats.groove} />
          <mesh geometry={groove3} material={mats.groove} />
        </>
      )}
      <mesh geometry={led} material={mats.led} />
      <mesh position={[0, 0.14, d / 2 + 0.4]} material={mats.stool} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.28, 0.38]} />
      </mesh>
      <pointLight ref={light} position={[0, h + 0.5, d / 2 + 0.3]} color="#7fe6ee" distance={4.5} decay={1.6} intensity={0} />
    </group>
  );
}
