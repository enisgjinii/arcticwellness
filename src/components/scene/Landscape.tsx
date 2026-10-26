"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BED } from "@/lib/config";
import { getAssets } from "./assets";
import { DECK_H, live, useDimsLayout } from "./live";
import { rng } from "./textures";

const dummy = new THREE.Object3D();

function setInstance(mesh: THREE.InstancedMesh, i: number, p: [number, number, number], rotY = 0, s: [number, number, number] = [1, 1, 1], rotX = 0, rotZ = 0) {
  dummy.position.set(...p);
  dummy.rotation.set(rotX, rotY, rotZ);
  dummy.scale.set(...s);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

/** Point on the rectangle (half extents hx,hz) boundary for arc-length s, walking left side → back → right side. */
function perimeter(s: number, hx: number, hz: number, inset: number): [number, number, number] {
  const L = hz * 2;
  const W = hx * 2;
  if (s < L) return [-hx + inset, hz - s, Math.PI / 2];
  if (s < L + W) return [-hx + (s - L), -hz + inset, 0];
  return [hx - inset, -hz + (s - L - W), Math.PI / 2];
}

/* ---------------------------------------------------------------- ground */

export function Ground() {
  const a = useMemo(() => getAssets(), []);
  const gravelRef = useRef<THREE.Mesh>(null);
  const gravelTex = useMemo(() => {
    const t = a.gravel.clone();
    t.needsUpdate = true;
    return t;
  }, [a]);

  useDimsLayout((w, l) => {
    const hx = w / 2 + BED + 0.5;
    const hz = l / 2 + BED + 0.5;
    gravelRef.current?.scale.set(hx * 2, hz * 2, 1);
    gravelTex.repeat.set(hx * 2, hz * 2);
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.04} receiveShadow>
        <circleGeometry args={[90, 64]} />
        <meshStandardMaterial map={a.lawn} color="#7d8b66" roughness={1} />
      </mesh>
      {/* gravel bed under and around the deck */}
      <mesh ref={gravelRef} rotation-x={-Math.PI / 2} position-y={-0.012} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={gravelTex} color="#b9b2a6" roughness={0.95} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ deck */

export function Deck() {
  const a = useMemo(() => getAssets(), []);
  const topRef = useRef<THREE.Mesh>(null);
  const skirtRef = useRef<THREE.Mesh>(null);
  const { map, data } = useMemo(() => {
    const m = a.deck.map.clone();
    const d = a.deck.data.clone();
    m.needsUpdate = d.needsUpdate = true;
    return { map: m, data: d };
  }, [a]);

  useDimsLayout((w, l) => {
    topRef.current?.scale.set(w, l, 1);
    skirtRef.current?.scale.set(w - 0.05, DECK_H - 0.012, l - 0.05);
    const rx = w / 2.4;
    const ry = l / 1.2;
    map.repeat.set(rx, ry);
    data.repeat.set(rx, ry);
  });

  return (
    <group>
      <mesh ref={topRef} rotation-x={-Math.PI / 2} position-y={DECK_H} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial
          map={map}
          roughnessMap={data}
          bumpMap={data}
          bumpScale={0.6}
          color="#b98f64"
          roughness={0.85}
        />
      </mesh>
      <mesh ref={skirtRef} position-y={(DECK_H - 0.012) / 2} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#2d2e31" roughness={0.7} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------- boundary */

const MAX_SLATS = 420;
const MAX_POSTS = 40;
const MAX_HEDGE = 90;
const FENCE_H = 1.85;

export function Boundary() {
  const a = useMemo(() => getAssets(), []);
  const slats = useRef<THREE.InstancedMesh>(null);
  const posts = useRef<THREE.InstancedMesh>(null);
  const lamps = useRef<THREE.InstancedMesh>(null);
  const hedge = useRef<THREE.InstancedMesh>(null);
  const capBack = useRef<THREE.Mesh>(null);
  const capLeft = useRef<THREE.Mesh>(null);
  const capRight = useRef<THREE.Mesh>(null);
  const lampMat = useRef<THREE.MeshStandardMaterial>(null);

  // stable per-instance randomness
  const rand = useMemo(() => {
    const r = rng(99);
    return {
      tone: Array.from({ length: MAX_SLATS }, () => 0.82 + r() * 0.3),
      hedge: Array.from({ length: MAX_HEDGE }, () => [r(), r(), r(), r()] as const),
    };
  }, []);

  useEffect(() => {
    const m = slats.current;
    if (!m) return;
    const c = new THREE.Color();
    for (let i = 0; i < MAX_SLATS; i++) m.setColorAt(i, c.setScalar(rand.tone[i]));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    const h = hedge.current;
    if (h) {
      for (let i = 0; i < MAX_HEDGE; i++) {
        c.setHSL(0.27 + rand.hedge[i][0] * 0.04, 0.24 + rand.hedge[i][1] * 0.1, 0.17 + rand.hedge[i][2] * 0.07, THREE.SRGBColorSpace);
        h.setColorAt(i, c);
      }
      if (h.instanceColor) h.instanceColor.needsUpdate = true;
    }
  }, [rand]);

  useDimsLayout((w, l) => {
    const hx = w / 2 + BED;
    const hz = l / 2 + BED;
    const m = slats.current;
    const p = posts.current;
    const lm = lamps.current;
    if (!m || !p || !lm) return;
    const pitch = 0.128;
    let n = 0;
    const back = Math.floor((hx * 2) / pitch);
    for (let i = 0; i < back; i++) {
      setInstance(m, n++, [-hx + (i + 0.5) * pitch + (hx * 2 - back * pitch) / 2, FENCE_H / 2 + 0.05, -hz], 0);
    }
    const side = Math.floor((hz * 2) / pitch);
    for (const sx of [-hx, hx]) {
      for (let i = 0; i < side; i++) {
        setInstance(m, n++, [sx, FENCE_H / 2 + 0.05, -hz + (i + 0.5) * pitch + (hz * 2 - side * pitch) / 2], Math.PI / 2);
      }
    }
    m.count = Math.min(n, MAX_SLATS);
    m.instanceMatrix.needsUpdate = true;

    // posts: spaced ~2.3 m along each fence line, always including corners
    let k = 0;
    const lineSpan = (len: number) => Math.max(1, Math.round(len / 2.3));
    const nb = lineSpan(hx * 2);
    for (let i = 0; i <= nb; i++) setInstance(p, k++, [-hx + (i / nb) * hx * 2, (FENCE_H + 0.1) / 2, -hz]);
    const ns = lineSpan(hz * 2);
    for (const sx of [-hx, hx]) {
      for (let i = 1; i <= ns; i++) setInstance(p, k++, [sx, (FENCE_H + 0.1) / 2, -hz + (i / ns) * hz * 2]);
    }
    p.count = Math.min(k, MAX_POSTS);
    p.instanceMatrix.needsUpdate = true;
    // lanterns sit on every post
    for (let i = 0; i < p.count; i++) {
      p.getMatrixAt(i, dummy.matrix);
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
      setInstance(lm, i, [dummy.position.x, FENCE_H + 0.17, dummy.position.z]);
    }
    lm.count = p.count;
    lm.instanceMatrix.needsUpdate = true;

    capBack.current?.scale.set(hx * 2 + 0.12, 1, 1);
    capBack.current?.position.set(0, FENCE_H + 0.06, -hz);
    capLeft.current?.scale.set(1, 1, hz * 2 + 0.12);
    capLeft.current?.position.set(-hx, FENCE_H + 0.06, 0);
    capRight.current?.scale.set(1, 1, hz * 2 + 0.12);
    capRight.current?.position.set(hx, FENCE_H + 0.06, 0);

    // hedge growing behind the fence
    const h = hedge.current;
    if (h) {
      const total = hx * 2 + hz * 4;
      const count = Math.min(MAX_HEDGE, Math.floor(total / 0.95));
      for (let i = 0; i < count; i++) {
        const [x, z] = perimeter(((i + 0.5) / count) * total, hx + 0.75, hz + 0.75, 0);
        const rr = rand.hedge[i];
        const sc = 0.78 + rr[3] * 0.4;
        setInstance(h, i, [x, 0.95 + rr[0] * 0.5, z], rr[1] * 6, [sc * 1.2, sc * (1.05 + rr[2] * 0.4), sc * 1.2]);
      }
      h.count = count;
      h.instanceMatrix.needsUpdate = true;
    }
  });

  useFrame(() => {
    if (lampMat.current) lampMat.current.emissiveIntensity = 0.1 + live.night * 3.2 + live.dusk * 0.6;
  });

  return (
    <group>
      <instancedMesh ref={slats} args={[undefined, undefined, MAX_SLATS]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[0.098, FENCE_H, 0.034]} />
        <meshStandardMaterial map={a.fence.map} roughnessMap={a.fence.data} color="#6a5848" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={posts} args={[undefined, undefined, MAX_POSTS]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.12, FENCE_H + 0.1, 0.12]} />
        <meshStandardMaterial color="#26272a" roughness={0.55} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={lamps} args={[undefined, undefined, MAX_POSTS]} frustumCulled={false}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial ref={lampMat} color="#f4e6cc" emissive="#ffb866" emissiveIntensity={0.1} roughness={0.4} />
      </instancedMesh>
      <mesh ref={capBack} castShadow>
        <boxGeometry args={[1, 0.05, 0.14]} />
        <meshStandardMaterial color="#26272a" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh ref={capLeft} castShadow>
        <boxGeometry args={[0.14, 0.05, 1]} />
        <meshStandardMaterial color="#26272a" roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh ref={capRight} castShadow>
        <boxGeometry args={[0.14, 0.05, 1]} />
        <meshStandardMaterial color="#26272a" roughness={0.55} metalness={0.5} />
      </mesh>
      <instancedMesh ref={hedge} args={[undefined, undefined, MAX_HEDGE]} castShadow receiveShadow frustumCulled={false}>
        <icosahedronGeometry args={[0.9, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------ plantings */

const TUFTS = 64;
const BLADES = 6;
const ROCKS = 30;
const STEPS = 5;

export function Plantings() {
  const a = useMemo(() => getAssets(), []);
  const blades = useRef<THREE.InstancedMesh>(null);
  const rocks = useRef<THREE.InstancedMesh>(null);
  const steps = useRef<THREE.InstancedMesh>(null);
  const pots = useRef<THREE.Group>(null);

  const rand = useMemo(() => {
    const r = rng(1234);
    return {
      tuft: Array.from({ length: TUFTS }, () => ({ j: r(), inset: 0.18 + r() * 0.5, h: 0.32 + r() * 0.32 })),
      blade: Array.from({ length: TUFTS * BLADES }, () => ({ a: r() * 6.28, t: 0.15 + r() * 0.4, s: 0.7 + r() * 0.6, o: r() })),
      rock: Array.from({ length: ROCKS }, () => ({ j: r(), inset: 0.15 + r() * 0.55, s: 0.08 + r() * 0.2, rot: r() * 6, sq: 0.6 + r() * 0.5 })),
    };
  }, []);

  useEffect(() => {
    const b = blades.current;
    if (!b) return;
    const c = new THREE.Color();
    for (let i = 0; i < TUFTS * BLADES; i++) {
      c.setHSL(0.2 + rand.blade[i].o * 0.08, 0.34, 0.3 + rand.blade[i].o * 0.14, THREE.SRGBColorSpace);
      b.setColorAt(i, c);
    }
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  }, [rand]);

  useDimsLayout((w, l) => {
    const hx = w / 2 + BED;
    const hz = l / 2 + BED;
    const total = hx * 2 + hz * 4;
    const b = blades.current;
    if (b) {
      for (let t = 0; t < TUFTS; t++) {
        const tf = rand.tuft[t];
        const s = ((t + tf.j * 0.8) / TUFTS) * total;
        const [x, z] = perimeter(s, hx, hz, tf.inset);
        for (let k = 0; k < BLADES; k++) {
          const bl = rand.blade[t * BLADES + k];
          const hgt = tf.h * bl.s;
          setInstance(b, t * BLADES + k, [x + Math.cos(bl.a) * 0.06, hgt / 2 - 0.02, z + Math.sin(bl.a) * 0.06], 0, [1, hgt, 1], Math.sin(bl.a) * bl.t, Math.cos(bl.a) * bl.t);
        }
      }
      b.instanceMatrix.needsUpdate = true;
    }
    const r = rocks.current;
    if (r) {
      for (let i = 0; i < ROCKS; i++) {
        const rk = rand.rock[i];
        const [x, z] = perimeter(((i + rk.j) / ROCKS) * total, hx, hz, rk.inset);
        setInstance(r, i, [x, rk.s * 0.35, z], rk.rot, [rk.s * 1.3, rk.s * rk.sq, rk.s]);
      }
      r.instanceMatrix.needsUpdate = true;
    }
    const st = steps.current;
    if (st) {
      for (let i = 0; i < STEPS; i++) {
        setInstance(st, i, [Math.sin(i * 1.7) * 0.18, 0.02, l / 2 + 0.55 + i * 0.78], Math.sin(i * 2.3) * 0.12);
      }
      st.instanceMatrix.needsUpdate = true;
    }
    pots.current?.children.forEach((c, i) => c.position.set((i === 0 ? -1 : 1) * (w / 2 + 0.5), 0, l / 2 + 0.42));
  });

  return (
    <group>
      <instancedMesh ref={blades} args={[undefined, undefined, TUFTS * BLADES]} castShadow frustumCulled={false}>
        <coneGeometry args={[0.022, 1, 4]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={rocks} args={[undefined, undefined, ROCKS]} castShadow receiveShadow frustumCulled={false}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial map={a.stone} color="#bdb8ae" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={steps} args={[undefined, undefined, STEPS]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[0.95, 0.06, 0.56]} />
        <meshStandardMaterial map={a.stone} color="#c4bfb4" roughness={0.85} />
      </instancedMesh>
      <group ref={pots}>
        {[0, 1].map((i) => (
          <group key={i}>
            <mesh position-y={0.33} castShadow receiveShadow>
              <cylinderGeometry args={[0.34, 0.26, 0.66, 28]} />
              <meshStandardMaterial color="#2c2d30" roughness={0.6} metalness={0.2} />
            </mesh>
            <mesh position-y={0.95} castShadow>
              <icosahedronGeometry args={[0.46, 2]} />
              <meshStandardMaterial color="#4c6544" roughness={0.95} />
            </mesh>
            <mesh position={[0.1, 1.38, 0.05]} castShadow>
              <icosahedronGeometry args={[0.3, 2]} />
              <meshStandardMaterial color="#587350" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------- trees */

export function Trees() {
  const cones = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const birchTrunks = useRef<THREE.InstancedMesh>(null);

  const layout = useMemo(() => {
    const r = rng(77);
    const pines: { x: number; z: number; h: number }[] = [];
    const birches: { x: number; z: number; h: number }[] = [];
    for (let i = 0; i < 16; i++) {
      const ang = Math.PI * (1.02 + (i / 15) * 0.98) + (r() - 0.5) * 0.18; // back half-circle (z<0)
      const rad = 15.5 + r() * 11;
      const x = Math.cos(ang) * rad * 1.15;
      const z = Math.sin(ang) * rad;
      (i % 4 === 2 ? birches : pines).push({ x, z, h: 5 + r() * 4.5 });
    }
    // a few at the sides toward the camera for depth
    for (const sx of [-1, 1]) {
      pines.push({ x: sx * (14 + r() * 4), z: 6 + r() * 7, h: 5 + r() * 3 });
      pines.push({ x: sx * (19 + r() * 5), z: 1 + r() * 8, h: 6 + r() * 3 });
    }
    return { pines, birches };
  }, []);

  useEffect(() => {
    const { pines, birches } = layout;
    const cm = cones.current;
    const tm = trunks.current;
    if (cm && tm) {
      const c = new THREE.Color();
      pines.forEach((p, i) => {
        setInstance(tm, i, [p.x, p.h * 0.18, p.z], 0, [0.22, p.h * 0.36, 0.22]);
        for (let k = 0; k < 3; k++) {
          const rad = (1.75 - k * 0.42) * (p.h / 7);
          const hh = (p.h * 0.5) * (1 - k * 0.12);
          setInstance(cm, i * 3 + k, [p.x, p.h * (0.3 + k * 0.2) + hh / 2 - 0.3, p.z], i * 1.3 + k, [rad, hh, rad]);
          c.setHSL(0.34 + ((i * 7 + k) % 5) * 0.006, 0.28, 0.14 + k * 0.025 + ((i * 3) % 4) * 0.01, THREE.SRGBColorSpace);
          cm.setColorAt(i * 3 + k, c);
        }
      });
      cm.count = pines.length * 3;
      tm.count = pines.length;
      cm.instanceMatrix.needsUpdate = tm.instanceMatrix.needsUpdate = true;
      if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    }
    const cr = crowns.current;
    const bt = birchTrunks.current;
    if (cr && bt) {
      const c = new THREE.Color();
      birches.forEach((p, i) => {
        setInstance(bt, i, [p.x, p.h * 0.3, p.z], 0, [0.16, p.h * 0.6, 0.16]);
        for (let k = 0; k < 3; k++) {
          const s = 1.5 - k * 0.25;
          setInstance(cr, i * 3 + k, [p.x + (k - 1) * 0.7, p.h * 0.68 + k * 0.5, p.z + (k % 2) * 0.5], 0, [s, s * 0.9, s]);
          c.setHSL(0.22 + k * 0.012, 0.34, 0.3 + k * 0.03, THREE.SRGBColorSpace);
          cr.setColorAt(i * 3 + k, c);
        }
      });
      cr.count = birches.length * 3;
      bt.count = birches.length;
      cr.instanceMatrix.needsUpdate = bt.instanceMatrix.needsUpdate = true;
      if (cr.instanceColor) cr.instanceColor.needsUpdate = true;
    }
  }, [layout]);

  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, 40]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.5, 0.75, 1, 8]} />
        <meshStandardMaterial color="#4a3a30" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={cones} args={[undefined, undefined, 120]} castShadow frustumCulled={false}>
        <coneGeometry args={[1, 1, 9]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={birchTrunks} args={[undefined, undefined, 12]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.6, 0.9, 1, 8]} />
        <meshStandardMaterial color="#d9d4c9" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, 36]} castShadow frustumCulled={false}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </instancedMesh>
    </group>
  );
}
