"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FINISHES, byId, type FinishId, type SaunaId } from "@/lib/config";
import { getAssets } from "./assets";
import { boxUV, useGeometry } from "./geo";
import { live } from "./live";

/** Shared materials for one sauna; the cladding colour glides to the chosen finish. */
function useKit(finish: FinishId) {
  const a = useMemo(() => getAssets(), []);
  const startFinish = useRef(finish);

  const kit = useMemo(() => {
    const f = byId(FINISHES, startFinish.current);
    const clad = new THREE.MeshStandardMaterial({
      map: a.cladding.map,
      roughnessMap: a.cladding.data,
      bumpMap: a.cladding.data,
      bumpScale: 0.7,
      color: f.color,
      roughness: f.roughness,
    });
    const trim = new THREE.MeshStandardMaterial({ color: "#26272a", roughness: 0.5, metalness: 0.65 });
    const roof = new THREE.MeshStandardMaterial({ color: "#2f3134", roughness: 0.42, metalness: 0.7 });
    const steel = new THREE.MeshStandardMaterial({ color: "#c9cdd0", roughness: 0.28, metalness: 1 });
    const glass = new THREE.MeshStandardMaterial({
      color: "#a9c2cc",
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      envMapIntensity: 1.8,
    });
    const interior = new THREE.MeshStandardMaterial({
      map: a.interior.map,
      roughnessMap: a.interior.data,
      color: "#d9b27a",
      roughness: 0.8,
      emissive: "#ff9a3c",
      emissiveIntensity: 0,
    });
    const bench = new THREE.MeshStandardMaterial({
      map: a.interior.map,
      roughnessMap: a.interior.data,
      color: "#c79a62",
      roughness: 0.78,
      emissive: "#ff8a30",
      emissiveIntensity: 0,
    });
    const step = new THREE.MeshStandardMaterial({
      map: a.deck.map,
      roughnessMap: a.deck.data,
      color: "#a98258",
      roughness: 0.85,
    });
    const glow = new THREE.MeshStandardMaterial({ color: "#f6e3c0", emissive: "#ffb25c", emissiveIntensity: 0.15, roughness: 0.5 });
    const door = new THREE.MeshStandardMaterial({
      map: a.cladding.map,
      roughnessMap: a.cladding.data,
      color: "#3a2c24",
      roughness: 0.6,
    });
    const stone = new THREE.MeshStandardMaterial({ color: "#2c2b2b", roughness: 0.95 });
    const win = new THREE.MeshStandardMaterial({ color: "#2a2018", emissive: "#ffa24a", emissiveIntensity: 0.04, roughness: 0.6 });
    return { clad, trim, roof, steel, glass, interior, bench, step, glow, door, stone, win };
  }, [a]);

  useEffect(
    () => () => {
      Object.values(kit).forEach((m) => m.dispose());
    },
    [kit],
  );

  const target = byId(FINISHES, finish);
  const tc = useMemo(() => new THREE.Color(target.color), [target.color]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-5 * dt);
    kit.clad.color.lerp(tc, k);
    kit.clad.roughness += (target.roughness - kit.clad.roughness) * k;
    const warm = live.night * 1.5 + live.dusk * 0.25;
    kit.interior.emissiveIntensity = warm * 0.55;
    kit.bench.emissiveIntensity = warm * 0.4;
    kit.glow.emissiveIntensity = 0.12 + live.night * 3.4 + live.dusk * 0.8;
    kit.win.emissiveIntensity = 0.04 + live.night * 2.4 + live.dusk * 0.5;
  });
  return kit;
}

type Kit = ReturnType<typeof useKit>;

/** Cladding box, centred, with world-scaled grain. */
function Cl({ s, p, m, cast = true, tile = 1.2 }: { s: [number, number, number]; p: [number, number, number]; m: THREE.Material; cast?: boolean; tile?: number }) {
  const geo = useGeometry(() => boxUV(new THREE.BoxGeometry(...s), tile), [s[0], s[1], s[2], tile]);
  return <mesh geometry={geo} position={p} material={m} castShadow={cast} receiveShadow />;
}

function Plain({ s, p, m, cast = true, rot }: { s: [number, number, number]; p: [number, number, number]; m: THREE.Material; cast?: boolean; rot?: [number, number, number] }) {
  return (
    <mesh position={p} rotation={rot} material={m} castShadow={cast} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

function Handle({ p, h = 1.1 }: { p: [number, number, number]; h?: number }) {
  return (
    <group position={p}>
      <mesh rotation-x={0} castShadow>
        <cylinderGeometry args={[0.016, 0.016, h, 12]} />
        <meshStandardMaterial color="#d3d6d8" roughness={0.25} metalness={1} />
      </mesh>
      {[-1, 1].map((i) => (
        <mesh key={i} position={[0, i * (h / 2 - 0.1), -0.03]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.01, 0.01, 0.06, 8]} />
          <meshStandardMaterial color="#d3d6d8" roughness={0.25} metalness={1} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------- Nordic */

function Nordic({ k }: { k: Kit }) {
  const W = 2.8;
  const D = 2.3;
  const y0 = 0.1;
  const hw = 2.25;
  const t = 0.12;
  const H = y0 + hw;
  const openL = -W / 2 + 0.9; // glazing left edge
  const openR = W / 2 - 0.16;
  const gw = openR - openL;
  const gx = (openL + openR) / 2;
  const zf = D / 2 - t / 2;
  return (
    <group>
      <Plain s={[W + 0.04, 0.1, D + 0.04]} p={[0, 0.05, 0]} m={k.trim} />
      {/* walls */}
      <Cl s={[W, hw, t]} p={[0, y0 + hw / 2, -D / 2 + t / 2]} m={k.clad} />
      <Cl s={[t, hw, D - t]} p={[-W / 2 + t / 2, y0 + hw / 2, t / 2]} m={k.clad} />
      <Cl s={[t, hw, D - t]} p={[W / 2 - t / 2, y0 + hw / 2, t / 2]} m={k.clad} />
      <Cl s={[0.9, hw, t]} p={[-W / 2 + 0.45, y0 + hw / 2, zf]} m={k.clad} />
      <Cl s={[0.16, hw, t]} p={[W / 2 - 0.08, y0 + hw / 2, zf]} m={k.clad} />
      <Cl s={[gw, 0.3, t]} p={[gx, y0 + hw - 0.15, zf]} m={k.clad} />
      {/* roof */}
      <Plain s={[W + 0.36, 0.13, D + 0.36]} p={[0, H + 0.065, 0]} m={k.roof} />
      <Plain s={[W + 0.4, 0.05, D + 0.4]} p={[0, H - 0.02, 0]} m={k.trim} cast={false} />
      <mesh position={[-W / 2 + 0.5, H + 0.26, -D / 2 + 0.5]} material={k.trim} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.26, 14]} />
      </mesh>
      {/* glazing: fixed pane + door */}
      <Plain s={[gw, hw - 0.36, 0.014]} p={[gx, y0 + (hw - 0.3) / 2 + 0.03, D / 2 - 0.06]} m={k.glass} cast={false} />
      {[openL + 0.02, openR - 0.02, openL + 0.8].map((x) => (
        <Plain key={x} s={[0.04, hw - 0.3, 0.05]} p={[x, y0 + (hw - 0.3) / 2, D / 2 - 0.06]} m={k.trim} />
      ))}
      <Plain s={[gw, 0.04, 0.05]} p={[gx, y0 + 0.03, D / 2 - 0.06]} m={k.trim} />
      <Plain s={[gw, 0.04, 0.05]} p={[gx, y0 + hw - 0.32, D / 2 - 0.06]} m={k.trim} />
      <Handle p={[openL + 0.9, y0 + 1.05, D / 2 + 0.02]} />
      {/* wall lantern */}
      <mesh position={[-W / 2 + 0.45, 1.85, D / 2 + 0.06]} material={k.glow}>
        <cylinderGeometry args={[0.045, 0.045, 0.24, 14]} />
      </mesh>
      {/* step */}
      <Plain s={[gw + 0.3, 0.08, 0.5]} p={[gx, 0.04, D / 2 + 0.27]} m={k.step} />

      {/* interior */}
      <Plain s={[W - 2 * t, hw - 0.02, 0.02]} p={[0, y0 + hw / 2, -D / 2 + t + 0.01]} m={k.interior} cast={false} />
      <Plain s={[0.02, hw - 0.02, D - 2 * t]} p={[-W / 2 + t + 0.01, y0 + hw / 2, 0]} m={k.interior} cast={false} />
      <Plain s={[0.02, hw - 0.02, D - 2 * t]} p={[W / 2 - t - 0.01, y0 + hw / 2, 0]} m={k.interior} cast={false} />
      <Plain s={[W - 2 * t, 0.02, D - t]} p={[0, y0 + hw - 0.01, -t / 2]} m={k.interior} cast={false} />
      <Plain s={[W - 2 * t, 0.02, D - t]} p={[0, y0 + 0.01, -t / 2]} m={k.bench} cast={false} />
      {/* benches */}
      <Plain s={[W - 2 * t, 0.06, 0.62]} p={[0, y0 + 0.98, -D / 2 + t + 0.31]} m={k.bench} cast={false} />
      <Plain s={[W - 2 * t, 0.06, 0.5]} p={[0, y0 + 0.52, -D / 2 + t + 0.62 + 0.25]} m={k.bench} cast={false} />
      <Plain s={[W - 2 * t, 0.5, 0.05]} p={[0, y0 + 0.72, -D / 2 + t + 0.58]} m={k.interior} cast={false} />
      {/* heater */}
      <group position={[0.95, y0, -0.05]}>
        <mesh position-y={0.4} material={k.trim}>
          <boxGeometry args={[0.42, 0.8, 0.42]} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.sin(i * 2.1) * 0.1, 0.84 + (i % 2) * 0.03, Math.cos(i * 2.1) * 0.1]} material={k.stone}>
            <dodecahedronGeometry args={[0.07, 0]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- Ember */

function Ember({ k }: { k: Kit }) {
  const W = 2.2;
  const D = 2.2;
  const Hf = 2.1;
  const Hb = 2.55;
  const body = useGeometry(() => {
    // profile in (−z, y) so that after rotateY(π/2) the front (+z) sits at shape x = −D/2
    const s = new THREE.Shape();
    s.moveTo(-D / 2, 0.1);
    s.lineTo(D / 2, 0.1);
    s.lineTo(D / 2, Hb);
    s.lineTo(-D / 2, Hf);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(-W / 2, 0, 0);
    return boxUV(g, 1.2);
  }, []);
  const slope = Math.atan((Hb - Hf) / D);
  const midH = (Hb + Hf) / 2;
  const logs = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const m = logs.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let i = 0;
    for (let row = 0; row < 3; row++) {
      const n = 6 - row;
      for (let j = 0; j < n; j++) {
        o.position.set(-W / 2 - 0.16 - row * 0.02, 0.1 + 0.09 + row * 0.15, -0.55 + (j + row * 0.5) * 0.18 + 0.15);
        o.rotation.set(Math.PI / 2, 0, 0);
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        c.setHSL(0.07, 0.4, 0.33 + ((i * 37) % 10) * 0.012, THREE.SRGBColorSpace);
        m.setColorAt(i, c);
        i++;
      }
    }
    m.count = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  return (
    <group>
      <Plain s={[W + 0.04, 0.1, D + 0.04]} p={[0, 0.05, 0]} m={k.trim} />
      <mesh geometry={body} material={k.clad} castShadow receiveShadow />
      {/* mono-pitch roof */}
      <group position={[0, midH + 0.07, 0]} rotation-x={slope}>
        <Plain s={[W + 0.36, 0.12, D / Math.cos(slope) + 0.4]} p={[0, 0, 0]} m={k.roof} />
      </group>
      {/* door */}
      <Plain s={[0.86, 1.82, 0.06]} p={[-0.35, 0.1 + 0.91, D / 2 + 0.02]} m={k.door} />
      <Handle p={[0.0, 1.05, D / 2 + 0.1]} h={0.9} />
      {/* front window */}
      <Plain s={[0.6, 1.1, 0.02]} p={[0.62, 1.3, D / 2 + 0.01]} m={k.win} cast={false} />
      <Plain s={[0.6, 1.1, 0.014]} p={[0.62, 1.3, D / 2 + 0.035]} m={k.glass} cast={false} />
      {[
        [0.62, 1.3 + 0.56, 0.68, 0.045],
        [0.62, 1.3 - 0.56, 0.68, 0.045],
      ].map(([x, y, w, h]) => (
        <Plain key={y} s={[w, h, 0.05]} p={[x, y, D / 2 + 0.04]} m={k.trim} />
      ))}
      {[0.62 - 0.33, 0.62 + 0.33].map((x) => (
        <Plain key={x} s={[0.045, 1.15, 0.05]} p={[x, 1.3, D / 2 + 0.04]} m={k.trim} />
      ))}
      {/* side window */}
      <group position={[W / 2 + 0.01, 1.35, 0.1]} rotation-y={Math.PI / 2}>
        <Plain s={[0.9, 0.8, 0.02]} p={[0, 0, 0]} m={k.win} cast={false} />
        <Plain s={[0.9, 0.8, 0.014]} p={[0, 0, 0.025]} m={k.glass} cast={false} />
        <Plain s={[0.98, 0.045, 0.05]} p={[0, 0.41, 0.03]} m={k.trim} />
        <Plain s={[0.98, 0.045, 0.05]} p={[0, -0.41, 0.03]} m={k.trim} />
        <Plain s={[0.045, 0.86, 0.05]} p={[0.47, 0, 0.03]} m={k.trim} />
        <Plain s={[0.045, 0.86, 0.05]} p={[-0.47, 0, 0.03]} m={k.trim} />
      </group>
      {/* flue */}
      <group position={[0.55, 0, -0.65]}>
        <mesh position-y={2.95} material={k.trim} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 1.2, 18]} />
        </mesh>
        <mesh position-y={2.5} material={k.trim} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.1, 18]} />
        </mesh>
        <mesh position-y={3.62} material={k.trim} castShadow>
          <coneGeometry args={[0.13, 0.12, 18]} />
        </mesh>
      </group>
      {/* step */}
      <Plain s={[1.1, 0.08, 0.45]} p={[-0.35, 0.04, D / 2 + 0.26]} m={k.step} />
      {/* log store */}
      <instancedMesh ref={logs} args={[undefined, undefined, 18]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.075, 0.075, 0.7, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </instancedMesh>
      {/* wall lantern */}
      <mesh position={[0.62, 2.0, D / 2 + 0.07]} material={k.glow}>
        <cylinderGeometry args={[0.04, 0.04, 0.2, 14]} />
      </mesh>
    </group>
  );
}

export function Sauna({ type, finish }: { type: SaunaId; finish: FinishId }) {
  const kit = useKit(finish);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    if (light.current) light.current.intensity = live.night * 7 + live.dusk * 0.8;
  });
  return (
    <group>
      {type === "nordic" ? <Nordic k={kit} /> : <Ember k={kit} />}
      <pointLight ref={light} position={[0.4, 1.2, type === "nordic" ? 2.3 : 2.4]} color="#ffa656" distance={6} decay={1.6} intensity={0} />
    </group>
  );
}
