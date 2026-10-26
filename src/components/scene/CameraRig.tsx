"use client";

import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import CameraControlsImpl from "camera-controls";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { live } from "./live";

export const HERO: [number, number, number] = [15.5, 8.5, 18];
const HERO_TARGET: [number, number, number] = [0, 0.6, 0];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Where the camera should sit for a named view, given the current design. */
function framing(view: string, fov: number, aspect: number): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const s = useStore.getState();
  // distance needed to fit `width` metres across the viewport (matters on tall phone screens)
  const hHalf = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
  const fitWidth = (width: number) => width / (2 * hHalf);
  if (view === "sauna" || view === "bath") {
    const isSauna = view === "sauna";
    const [x, z] = isSauna ? s.saunaPos : s.bathPos;
    const rot = isSauna ? s.saunaRot : s.bathRot;
    const yaw = -rot * (Math.PI / 2);
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = fz; // right-hand vector
    const rz = -fx;
    const dist = Math.max(isSauna ? 9 : 6.2, fitWidth(isSauna ? 4.6 : 3.8));
    const target = new THREE.Vector3(x, isSauna ? 1.2 : 0.45, z);
    const pos = new THREE.Vector3(x + fx * dist + rx * dist * 0.35, isSauna ? 3.6 : 3.0, z + fz * dist + rz * dist * 0.35);
    return { pos, target };
  }
  if (view === "top") {
    const d = clamp(Math.max(s.width * 0.9, s.length * 1.35) + 4, 11, 30);
    const dFit = Math.max(d, fitWidth(s.width + 2) * 0.9, (s.length + 2) * 0.6);
    return { pos: new THREE.Vector3(0, Math.min(dFit, 34), 0.001), target: new THREE.Vector3(0, 0, 0) };
  }
  const d = clamp(Math.max(Math.hypot(s.width, s.length) * 1.3 + 5, fitWidth(s.width + 3) * 0.95), 16, 38);
  const dir = new THREE.Vector3(0.58, 0.46, 0.8).normalize();
  const target = new THREE.Vector3(0, 0.2, 0.4);
  return { pos: target.clone().addScaledVector(dir, d), target };
}

export function CameraRig({ mobile }: { mobile: boolean }) {
  const ref = useRef<CameraControlsImpl>(null);
  const camera = useThree((st) => st.camera as THREE.PerspectiveCamera);
  const cmd = useStore((s) => s.cameraCmd);
  const width = useStore((s) => s.width);
  const length = useStore((s) => s.length);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.setLookAt(...HERO, ...HERO_TARGET, false);
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY;
    c.touches.three = CameraControlsImpl.ACTION.NONE;
    c.mouseButtons.right = CameraControlsImpl.ACTION.TRUCK;
    c.mouseButtons.wheel = CameraControlsImpl.ACTION.DOLLY;
  }, []);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-width / 2, 0, -length / 2), new THREE.Vector3(width / 2, 2.4, length / 2)));
  }, [width, length]);

  useEffect(() => {
    const c = ref.current;
    if (!c || cmd.nonce === 0) return;
    if (cmd.view === "zoom") {
      c.dollyTo(clamp(c.distance * (cmd.delta > 0 ? 0.78 : 1.28), 3.5, 34), true);
      return;
    }
    const { pos, target } = framing(cmd.view, camera.fov, camera.aspect);
    c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true);
  }, [cmd, camera]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    const st = useStore.getState();
    if ((!st.started || st.orbit) && !st.dragging) c.rotate((st.started ? 0.16 : 0.07) * dt, 0, false);
    // keep the space itself comfortably in frame when it grows
    c.maxDistance = Math.max(40, live.width * 2.2);
  });

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={3.5}
      maxDistance={40}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI / 2 - 0.05}
      smoothTime={0.32}
      draggingSmoothTime={0.1}
      dollyToCursor={!mobile}
      dollySpeed={0.7}
      truckSpeed={1.2}
      onStart={() => {
        if (useStore.getState().orbit) useStore.setState({ orbit: false });
      }}
    />
  );
}
