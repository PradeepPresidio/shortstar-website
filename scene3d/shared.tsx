'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { rects, onRects } from './rects';

let blocked = false;
/** True while the pointer is over real page UI, so clicks on buttons never fall through to 3D objects behind them. */
export const uiBlocked = () => blocked;
if (typeof window !== 'undefined') {
  for (const t of ['pointermove', 'pointerdown', 'pointerup', 'click']) {
    window.addEventListener(t, (e) => { blocked = !!(e.target as Element | null)?.closest?.('button,a,input,select,textarea,label,header,.modal,.screen-wrap,.deckbar,.tape-bar'); }, true);
  }
}

export const CAM_Z = 12;
export const FOV = 35;
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useMetals() {
  const m = useMemo(() => {
    const mk = (color: string, rough: number, metal = 1) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, envMapIntensity: 1.4 });
    return {
      chrome: mk('#eef2ff', 0.06),
      gold: mk('#ffc56b', 0.16),
      copper: mk('#e0916c', 0.2),
      steel: mk('#8f98b8', 0.26),
      gun: mk('#3b4260', 0.3),
      dark: mk('#1b1e32', 0.35, 0.8),
      vinyl: mk('#0b0c14', 0.22, 0.55),
      leather: new THREE.MeshStandardMaterial({ color: '#241a1c', metalness: 0, roughness: 0.75, envMapIntensity: 0.5 }),
      glass: new THREE.MeshStandardMaterial({ color: '#0b1620', metalness: 1, roughness: 0.02, envMapIntensity: 2.2 }),
      cyan: mk('#7fdcec', 0.12),
      red: mk('#ff4d5e', 0.25, 0.6),
      plastic: new THREE.MeshStandardMaterial({ color: '#d9d2bf', metalness: 0.05, roughness: 0.5, envMapIntensity: 0.7 }),
      bezel: new THREE.MeshStandardMaterial({ color: '#17181f', metalness: 0.2, roughness: 0.38, envMapIntensity: 0.9 }),
      tapeBase: mk('#2a2c3a', 0.22, 0.65),
    };
  }, []);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);
  return m;
}
export type Metals = ReturnType<typeof useMetals>;

/** Film-reel plate: a disc with six lightening holes and a hub hole. */
export function useReelGeo() {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 1, 0, Math.PI * 2, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const h = new THREE.Path();
      h.absarc(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.23, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const hub = new THREE.Path();
    hub.absarc(0, 0, 0.1, 0, Math.PI * 2, true);
    s.holes.push(hub);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 32 });
    geo.center();
    return geo;
  }, []);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

export function useStarGeo(depth = 0.36) {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.46 : 1;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.09, bevelSegments: 5, curveSegments: 1 });
    geo.center();
    return geo;
  }, [depth]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

/* ------------------------------------------------------------------ anchoring 3D to DOM slots */
export function useRect(id: string) {
  const [, force] = useState(0);
  useEffect(() => onRects(() => force((n) => n + 1)), []);
  return rects.get(id);
}

/** Positions a unit-height (−1..1) group over the [data-anchor=id] element. Offscreen slots are hidden and cost nothing. */
export function Slot({ id, k: kProp = 0.5, children }: { id: string; k?: number | ((aspect: number) => number); children: (aspect: number) => ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const r = useRect(id);
  const { size } = useThree();
  const unit = (2 * CAM_Z * Math.tan((FOV * Math.PI) / 360)) / size.height;
  useFrame(() => {
    const grp = g.current;
    if (!grp || !r) return;
    const vh = size.height, vw = size.width;
    const cy = window.scrollY + vh / 2 - (r.top + r.h / 2);
    const cx = r.left + r.w / 2 - window.scrollX - vw / 2;
    grp.visible = Math.abs(cy) < vh / 2 + r.h * 0.6;
    if (!grp.visible) return;
    grp.position.set(cx * unit, cy * unit, 0);
    grp.scale.setScalar(Math.min(r.h, r.w) * unit * (typeof kProp === 'function' ? kProp(r.w / r.h) : kProp));
  });
  if (!r) return null;
  return <group ref={g} visible={false}>{children(r.w / r.h)}</group>;
}

/** Snappy interactive wrapper: hover pop, click spin, pointer tilt, idle spin. */
export function Spin({ idle = 0.5, axis = 'y', tilt = 0.28, pop = 1.08, hit = 1.1, onActivate, children }: { idle?: number; axis?: 'x' | 'y' | 'z'; tilt?: number; pop?: number; hit?: number; onActivate?: () => void; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const s = useRef({ v: 0, hover: 0, scale: 1, angle: Math.random() * 6 });
  const reduce = useMemo(() => reducedMotion(), []);
  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), S = s.current;
    S.angle += ((reduce ? 0 : idle * (1 + S.hover * 1.5)) + S.v) * d;
    S.v *= Math.exp(-d * 2.4);
    S.scale += ((S.hover ? pop : 1) - S.scale) * Math.min(1, d * 14);
    if (inner.current) inner.current.rotation[axis] = S.angle;
    if (outer.current) {
      outer.current.rotation.x += ((reduce ? 0 : -st.pointer.y * tilt) - outer.current.rotation.x) * Math.min(1, d * 7);
      outer.current.rotation.z += ((reduce ? 0 : -st.pointer.x * tilt * 0.5) - outer.current.rotation.z) * Math.min(1, d * 7);
      outer.current.scale.setScalar(S.scale);
    }
  });
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); s.current.hover = 1; document.body.style.cursor = 'pointer'; };
  const out = () => { s.current.hover = 0; document.body.style.cursor = ''; };
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); s.current.v += 7; onActivate?.(); };
  return (
    <group ref={outer}>
      <group ref={inner}>{children}</group>
      <mesh visible={false} onPointerOver={over} onPointerOut={out} onClick={click}>
        <icosahedronGeometry args={[hit, 1]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

/** Eased pop-in 0→1 with overshoot, for swapping objects. */
export const easeOutBack = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
