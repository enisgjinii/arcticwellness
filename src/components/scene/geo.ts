import * as THREE from "three";
import { useEffect, useMemo } from "react";

/** Memoised geometry that is disposed with its owner. */
export function useGeometry<T extends THREE.BufferGeometry>(factory: () => T, deps: React.DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(factory, deps);
  useEffect(() => () => geo.dispose(), [geo]);
  return geo;
}

/**
 * Box-projects UVs in world metres (tile = metres per texture repeat) so textures keep
 * a constant grain scale whatever the mesh size. Works for any geometry with normals.
 */
export function boxUV<T extends THREE.BufferGeometry>(geo: T, tile = 1): T {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let u: number;
    let v: number;
    if (nx >= ny && nx >= nz) {
      u = z;
      v = y;
    } else if (ny >= nz) {
      u = x;
      v = z;
    } else {
      u = x;
      v = y;
    }
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g as T;
}

/** Box with world-scaled UVs, origin at its base centre. */
export function timberBox(w: number, h: number, d: number, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return boxUV(g, tile);
}

export function roundedRect(w: number, d: number, r: number, shape = new THREE.Shape()) {
  const x = -w / 2;
  const y = -d / 2;
  const rr = Math.min(r, w / 2, d / 2);
  shape.moveTo(x + rr, y);
  shape.lineTo(x + w - rr, y);
  shape.absarc(x + w - rr, y + rr, rr, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + d - rr);
  shape.absarc(x + w - rr, y + d - rr, rr, 0, Math.PI / 2, false);
  shape.lineTo(x + rr, y + d);
  shape.absarc(x + rr, y + d - rr, rr, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + rr);
  shape.absarc(x + rr, y + rr, rr, Math.PI, Math.PI * 1.5, false);
  return shape;
}

export function roundedRectPath(w: number, d: number, r: number) {
  return roundedRect(w, d, r, new THREE.Path() as unknown as THREE.Shape) as unknown as THREE.Path;
}

/** Vertical extrusion of a footprint shape standing on y = y0 with the given height. */
export function extrudeUp(shape: THREE.Shape, height: number, y0 = 0, tile = 1) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); // extrusion axis (z) -> up (y); shape y -> -z
  g.translate(0, y0, 0);
  return boxUV(g, tile);
}

/** Ring (shape with an inner hole) extruded upwards. */
export function ringUp(outer: { w: number; d: number; r: number }, inner: { w: number; d: number; r: number }, height: number, y0 = 0, tile = 1) {
  const s = roundedRect(outer.w, outer.d, outer.r);
  s.holes.push(roundedRectPath(inner.w, inner.d, inner.r));
  return extrudeUp(s, height, y0, tile);
}

export function flatShape(shape: THREE.Shape, y = 0) {
  const g = new THREE.ShapeGeometry(shape, 24);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
