"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { registerCapture, useStore } from "@/lib/store";
import { CameraRig, HERO } from "./CameraRig";
import { IceBath } from "./IceBath";
import { Item } from "./Item";
import { Boundary, Deck, Ground, Plantings, Trees } from "./Landscape";
import { Lighting } from "./Lighting";
import { LiveDriver } from "./live";
import { Sauna } from "./Sauna";

/** Fires once the first frames have rendered so the landing screen can reveal "Start". */
function ReadySignal() {
  const frames = useRef(0);
  const done = useRef(false);
  const setReady = useStore((s) => s.setSceneReady);
  useFrame(() => {
    if (done.current) return;
    if (++frames.current > 4) {
      done.current = true;
      setReady();
    }
  });
  return null;
}

/** Lets the toolbar grab a PNG of the current frame. */
function Capture() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") (window as unknown as Record<string, unknown>).__aw = { gl, scene, camera };
    registerCapture(() => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    });
    return () => registerCapture(null);
  }, [gl, scene, camera]);
  return null;
}

function Items() {
  const sauna = useStore((s) => s.sauna);
  const iceBath = useStore((s) => s.iceBath);
  const finish = useStore((s) => s.finish);
  return (
    <>
      <Item itemKey="sauna" popKey={sauna} height={sauna === "nordic" ? 2.5 : 3.0}>
        <Sauna type={sauna} finish={finish} />
      </Item>
      <Item itemKey="bath" popKey={iceBath} height={0.9}>
        <IceBath type={iceBath} />
      </Item>
    </>
  );
}

export default function Scene({ mobile }: { mobile: boolean }) {
  const setFailed = useStore((s) => s.setWebglFailed);
  const select = useStore((s) => s.select);
  const [dpr, setDpr] = useState(() => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, mobile ? 1.5 : 2));

  return (
    <Canvas
      shadows="percentage"
      dpr={dpr}
      camera={{ position: HERO, fov: mobile ? 50 : 34, near: 0.1, far: 400 }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
      style={{ touchAction: "none" }}
      onCreated={({ gl }) => {
        // A lost context usually restores on its own; only give up if it doesn't.
        let timer: ReturnType<typeof setTimeout> | undefined;
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          timer = setTimeout(setFailed, 6000);
        });
        gl.domElement.addEventListener("webglcontextrestored", () => clearTimeout(timer));
      }}
      onPointerMissed={() => select(null)}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, d - 0.25))}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <Suspense fallback={null}>
        <LiveDriver />
        <Lighting shadowSize={mobile ? 1024 : 2048} />
        <Ground />
        <Deck />
        <Boundary />
        <Plantings />
        <Trees />
        <Items />
        <CameraRig mobile={mobile} />
        <Capture />
        <ReadySignal />
      </Suspense>
    </Canvas>
  );
}
