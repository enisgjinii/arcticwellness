"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import type { LightingId } from "@/lib/config";
import { live } from "./live";

interface Mode {
  sun: string;
  sunI: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
  env: number;
  top: string;
  horizon: string;
  fog: string;
  exposure: number;
}

const MODES: Record<LightingId, Mode> = {
  day: {
    sun: "#fff0d8",
    sunI: 3.3,
    sunPos: [9, 15, 7],
    hemiSky: "#d6e4f0",
    hemiGround: "#8d8a79",
    hemiI: 0.8,
    env: 0.95,
    top: "#8db4de",
    horizon: "#e6edef",
    fog: "#dbe4e6",
    exposure: 0.95,
  },
  sunset: {
    sun: "#ffa65e",
    sunI: 3.4,
    sunPos: [-12, 8.5, 6],
    hemiSky: "#8e9bc4",
    hemiGround: "#6f5849",
    hemiI: 0.75,
    env: 0.7,
    top: "#47649c",
    horizon: "#f0a073",
    fog: "#cf967b",
    exposure: 1.0,
  },
  evening: {
    sun: "#8ea8ff",
    sunI: 0.9,
    sunPos: [6, 13, -5],
    hemiSky: "#26365a",
    hemiGround: "#12141a",
    hemiI: 0.85,
    env: 0.38,
    top: "#070c1a",
    horizon: "#26334f",
    fog: "#141b2c",
    exposure: 1.15,
  },
};

const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const skyFrag = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uGlow;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, -0.2, 1.0);
    float t = smoothstep(0.0, 0.55, h);
    vec3 col = mix(uHorizon, uTop, pow(t, 0.75));
    float s = max(dot(normalize(vDir), uSunDir), 0.0);
    col += uSunColor * (pow(s, 12.0) * 0.45 + pow(s, 220.0) * 1.2) * uGlow;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function Lighting({ shadowSize }: { shadowSize: number }) {
  const lighting = useStore((s) => s.lighting);
  const { scene, gl } = useThree();

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const starsRef = useRef<THREE.Points>(null);
  const moonRef = useRef<THREE.Mesh>(null);

  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(MODES.day.top) },
          uHorizon: { value: new THREE.Color(MODES.day.horizon) },
          uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
          uSunColor: { value: new THREE.Color(MODES.day.sun) },
          uGlow: { value: 0.3 },
        },
        vertexShader: skyVert,
        fragmentShader: skyFrag,
      }),
    [],
  );
  const stars = useMemo(() => {
    const n = 450;
    const p = new Float32Array(n * 3);
    let seed = 11;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(0.12 + r() * 0.88);
      p[i * 3] = Math.sin(ph) * Math.cos(th) * 105;
      p[i * 3 + 1] = Math.cos(ph) * 105;
      p[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 105;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);

  const cur = useRef({
    sun: new THREE.Color(MODES.day.sun),
    sunI: MODES.day.sunI,
    sunPos: new THREE.Vector3(...MODES.day.sunPos),
    hemiSky: new THREE.Color(MODES.day.hemiSky),
    hemiGround: new THREE.Color(MODES.day.hemiGround),
    hemiI: MODES.day.hemiI,
    env: MODES.day.env,
    top: new THREE.Color(MODES.day.top),
    horizon: new THREE.Color(MODES.day.horizon),
    fog: new THREE.Color(MODES.day.fog),
    exposure: MODES.day.exposure,
  });
  const tmpC = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    scene.fog = new THREE.Fog(MODES.day.fog, 30, 95);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  useEffect(
    () => () => {
      sky.dispose();
      stars.dispose();
    },
    [sky, stars],
  );

  useFrame((_, dt) => {
    const m = MODES[lighting];
    const c = cur.current;
    const k = 1 - Math.exp(-2.6 * dt);
    const d = (a: number, b: number) => a + (b - a) * k;
    c.sun.lerp(tmpC.set(m.sun), k);
    c.sunI = d(c.sunI, m.sunI);
    c.sunPos.lerp(new THREE.Vector3(...m.sunPos), k);
    c.hemiSky.lerp(tmpC.set(m.hemiSky), k);
    c.hemiGround.lerp(tmpC.set(m.hemiGround), k);
    c.hemiI = d(c.hemiI, m.hemiI);
    c.env = d(c.env, m.env);
    c.top.lerp(tmpC.set(m.top), k);
    c.horizon.lerp(tmpC.set(m.horizon), k);
    c.fog.lerp(tmpC.set(m.fog), k);
    c.exposure = d(c.exposure, m.exposure);

    const sun = sunRef.current;
    if (sun) {
      sun.color.copy(c.sun);
      sun.intensity = c.sunI;
      sun.position.copy(c.sunPos);
    }
    const hemi = hemiRef.current;
    if (hemi) {
      hemi.color.copy(c.hemiSky);
      hemi.groundColor.copy(c.hemiGround);
      hemi.intensity = c.hemiI;
    }
    scene.environmentIntensity = c.env;
    gl.toneMappingExposure = c.exposure;
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(c.fog);

    sky.uniforms.uTop.value.copy(c.top);
    sky.uniforms.uHorizon.value.copy(c.horizon);
    sky.uniforms.uSunColor.value.copy(c.sun);
    sky.uniforms.uSunDir.value.copy(c.sunPos).normalize();
    sky.uniforms.uGlow.value = 0.25 + live.dusk * 0.9 - live.night * 0.2;

    const sm = starsRef.current?.material as THREE.PointsMaterial | undefined;
    if (sm) sm.opacity = Math.max(0, live.night * live.night * 0.85 - live.dusk * 0.2);
    const moon = moonRef.current;
    if (moon) (moon.material as THREE.MeshBasicMaterial).opacity = Math.max(0, live.night * live.night);
  });

  return (
    <>
      <mesh renderOrder={-10} frustumCulled={false} material={sky}>
        <sphereGeometry args={[130, 32, 16]} />
      </mesh>
      <points ref={starsRef} geometry={stars} frustumCulled={false} renderOrder={-9}>
        <pointsMaterial color="#dfe8ff" size={1.6} sizeAttenuation={false} transparent opacity={0} depthWrite={false} fog={false} />
      </points>
      <mesh ref={moonRef} position={[-46, 62, -92]} renderOrder={-8}>
        <sphereGeometry args={[3.4, 20, 12]} />
        <meshBasicMaterial color="#eef2ff" transparent opacity={0} fog={false} toneMapped={false} />
      </mesh>

      <hemisphereLight ref={hemiRef} />
      <directionalLight
        ref={sunRef}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0003}
        shadow-normalBias={0.035}
      />

      <Environment resolution={128} frames={1} background={false}>
        <mesh scale={40}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshBasicMaterial color="#9aa7b4" side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={3} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[24, 24, 1]} color="#fff4e4" />
        <Lightformer form="rect" intensity={1.4} position={[-12, 4, 2]} rotation-y={Math.PI / 2} scale={[14, 5, 1]} color="#dbe8ff" />
        <Lightformer form="rect" intensity={1.1} position={[12, 4, -3]} rotation-y={-Math.PI / 2} scale={[14, 5, 1]} color="#ffe8cf" />
        <Lightformer form="rect" intensity={0.6} position={[0, 3, -14]} scale={[20, 4, 1]} color="#ffffff" />
      </Environment>
    </>
  );
}
