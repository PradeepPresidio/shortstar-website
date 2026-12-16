'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { films, pad2 } from '@/content/films';
import { reducedMotion, useRect, type Metals } from '../shared';
import { labelDisc, labelTexture } from '../posters';
import { player, setPlayer } from '../player';
import { Projector } from './Props';

export const BOOTH_K = 0.26;
const SHELF = films.slice(0, 3);
const CAN_R = 0.44;
const ease = (x: number) => x * x * (3 - 2 * x);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Three recently added reels on a small shelf (vertical stack on wide layouts, one row on stacked/mobile layouts) plus the projector. Clicking a reel flies it into the projector. */
export function Booth({ m, aspect }: { m: Metals; aspect: number }) {
  const boot = useRef<THREE.Group>(null);
  const mount = useRef<THREE.Group>(null);
  const lens = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const projY = useRef<THREE.Group>(null);
  const cans = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Group | null)[]>([]);
  const st = useRef(SHELF.map(() => ({ a: 0, hover: 0, arrived: false, spin: 0 })));
  const bs = useRef({ on: 0, v: new THREE.Vector3() });
  const reduce = useMemo(() => reducedMotion(), []);
  const br = useRect('booth'), sr = useRect('screen');

  // layout, all in booth units (1 unit = BOOTH_K * slot height px)
  const halfW = (aspect * 0.5) / BOOTH_K;
  const halfH = 0.5 / BOOTH_K;
  const unitPx = br ? br.h * BOOTH_K : 100;
  const has = !!(br && sr);
  const sCx = has ? (sr.left + sr.w / 2 - (br.left + br.w / 2)) / unitPx : halfW - 1;
  const sL = has ? (sr.left - (br.left + br.w / 2)) / unitPx : halfW - 1.5;
  const sY = has ? (br.top + br.h / 2 - (sr.top + sr.h / 2)) / unitPx : 0;
  const sH = has ? sr.h / unitPx : 1.6;
  const stack = has && window.matchMedia('(max-width: 900px)').matches;
  const rowPx = has ? Math.max(60, sr.top - br.top - 6) : 120;
  const fs = stack ? Math.min(0.72, halfW / 2.0, rowPx / (1.9 * unitPx)) : 0.8;
  const gap = stack ? 0.2 : 0.9;
  const pf = clamp((sL + halfW - gap - 0.05) / 2.65, 0.3, 1.05);
  const projX = sL - gap - 1.55 * pf;
  const shelfCx = stack ? 0 : -halfW + 0.2 + 0.95 * fs;
  const shelfCy = stack ? halfH - 0.95 * fs - 0.04 : sY;
  void sCx;
  const canLocal = (i: number): [number, number] => (stack ? [(i - 1) * 1.05, 0] : [0, (1 - i) * 1.45]);

  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), []);
  const beamGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 0.9, 0.62, 0.7, 1, 0.9, 0.62, 0.7, 1, 0.9, 0.62, 0.2, 1, 0.9, 0.62, 0.2]), 4));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    return g;
  }, []);
  const plaques = useMemo(() => SHELF.map((fl) => new THREE.MeshBasicMaterial({
    map: labelTexture((c, w, h, fo) => {
      c.fillStyle = '#e9e1c8'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#b4452b'; c.fillRect(0, 0, 14, h);
      c.fillStyle = '#1b1620'; c.textBaseline = 'middle';
      c.font = `800 44px ${fo.mono}`; c.fillText(`${pad2(fl.number)}`, 30, h / 2);
      c.font = `800 ${fl.title.length > 14 ? 34 : 42}px ${fo.display}`; c.fillText(fl.title, 120, h / 2 + 2);
    }, 512, 96), toneMapped: false })), []);
  const faces = useMemo(() => SHELF.map((fl) => new THREE.MeshBasicMaterial({ map: labelDisc(fl.id), toneMapped: false })), []);
  useEffect(() => () => { beamMat.dispose(); beamGeo.dispose(); plaques.forEach((x) => { x.map?.dispose(); x.dispose(); }); faces.forEach((x) => x.dispose()); }, [beamMat, beamGeo, plaques, faces]);
  const tmp = useMemo(() => ({ mount: new THREE.Vector3(), p0: new THREE.Vector3(), q: new THREE.Vector3() }), []);

  useFrame((state, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), P = player();
    const b = boot.current, mnt = mount.current;
    if (!b || !mnt || !b.parent?.visible) return;
    mnt.getWorldPosition(tmp.mount); b.worldToLocal(tmp.mount);
    SHELF.forEach((_, i) => {
      const g = cans.current[i]; if (!g) return;
      const S = st.current[i];
      const want = P.loaded === i ? 1 : 0;
      const rate = want ? 1 / 1.15 : 1 / 0.8;
      S.a += Math.sign(want - S.a) * Math.min(Math.abs(want - S.a), d * rate);
      if (want && S.a >= 0.995 && !S.arrived) { S.arrived = true; setPlayer({ ready: player().ready + 1 }); }
      if (!want) S.arrived = false;
      const e = ease(S.a);
      const [lx, ly] = canLocal(i);
      tmp.p0.set(shelfCx + lx * fs, shelfCy + ly * fs, 0.1);
      tmp.q.set((tmp.p0.x + tmp.mount.x) / 2, Math.max(tmp.p0.y, tmp.mount.y) + 1.1, 1.3);
      const u = 1 - e;
      g.position.set(
        u * u * tmp.p0.x + 2 * u * e * tmp.q.x + e * e * tmp.mount.x,
        u * u * tmp.p0.y + 2 * u * e * tmp.q.y + e * e * tmp.mount.y + S.hover * 0.06,
        u * u * tmp.p0.z + 2 * u * e * tmp.q.z + e * e * tmp.mount.z,
      );
      g.scale.setScalar((fs + (pf * 0.78 - fs) * e) * (1 + S.hover * 0.08) * (1 + Math.sin(e * Math.PI) * 0.25));
      g.rotation.set(0.12 * e, -0.55 * e + Math.sin(e * Math.PI) * 0.5, 0);
      const flying = S.a > 0.001 && S.a < 0.995;
      S.spin += ((flying ? 9 : S.a >= 0.995 && !reduce ? 3 : 0)) * d;
      const r = rings.current[i]; if (r) r.rotation.z = -S.spin;
    });
    // keep the lens level with the middle of the screen, then fan the light out over its full height
    const bm = beam.current, ln = lens.current, py = projY.current;
    if (bm && ln && py) {
      ln.getWorldPosition(bs.current.v); b.worldToLocal(bs.current.v);
      const v = bs.current.v;
      py.position.y += (sY - v.y) / Math.max(0.3, pf * 0.95) * Math.min(1, d * 10);
      const pos = beamGeo.attributes.position as THREE.BufferAttribute;
      const hw = Math.max(0.3, sH / 2) * 0.98;
      pos.setXYZ(0, v.x, v.y + 0.08, -0.2); pos.setXYZ(1, v.x, v.y - 0.08, -0.2);
      pos.setXYZ(2, sL, sY + hw, -0.2); pos.setXYZ(3, sL, sY - hw, -0.2);
      pos.needsUpdate = true;
      bs.current.on += ((P.projecting ? 1 : 0.1) - bs.current.on) * Math.min(1, d * 8);
      const t = state.clock.elapsedTime;
      beamMat.opacity = bs.current.on * (0.8 + (reduce ? 0 : Math.sin(t * 38) * 0.12 + Math.sin(t * 7) * 0.08));
      bm.visible = bs.current.on > 0.01;
    }
  });

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); st.current[i].hover = 1; document.body.style.cursor = 'pointer'; };
  const out = (i: number) => () => { st.current[i].hover = 0; document.body.style.cursor = ''; };
  const pick = (i: number) => (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (player().loaded !== i) setPlayer({ loaded: i }); };

  return (
    <group ref={boot}>
      {/* shelf unit */}
      <group position={[shelfCx, shelfCy, 0]} scale={fs}>
        {stack ? (
          <>
            <RoundedBox args={[3.6, 1.9, 0.12]} radius={0.06} smoothness={8} position={[0, -0.02, -0.35]} material={m.bezel} />
            <RoundedBox args={[3.7, 0.1, 0.12]} radius={0.04} smoothness={8} position={[0, 0.96, -0.3]} material={m.gold} />
            <RoundedBox args={[3.5, 0.12, 0.8]} radius={0.05} smoothness={8} position={[0, -0.46, 0]} material={m.steel} />
            <RoundedBox args={[3.54, 0.2, 0.06]} radius={0.03} smoothness={6} position={[0, -0.54, 0.4]} material={m.gun} />
            {SHELF.map((fl, i) => (<mesh key={fl.id} position={[(i - 1) * 1.05, -0.54, 0.434]} material={plaques[i]}><planeGeometry args={[0.96, 0.18]} /></mesh>))}
          </>
        ) : (
          <>
            <RoundedBox args={[1.9, 4.6, 0.12]} radius={0.06} smoothness={8} position={[0, 0, -0.35]} material={m.bezel} />
            <RoundedBox args={[2.0, 0.1, 0.12]} radius={0.04} smoothness={8} position={[0, 2.32, -0.3]} material={m.gold} />
            {SHELF.map((fl, i) => {
              const y = (1 - i) * 1.45;
              return (
                <group key={fl.id}>
                  <RoundedBox args={[1.8, 0.12, 0.8]} radius={0.05} smoothness={8} position={[0, y - 0.5, 0]} material={m.steel} />
                  <RoundedBox args={[1.84, 0.2, 0.06]} radius={0.03} smoothness={6} position={[0, y - 0.58, 0.4]} material={m.gun} />
                  <mesh position={[0, y - 0.58, 0.434]} material={plaques[i]}><planeGeometry args={[1.5, 0.18]} /></mesh>
                </group>
              );
            })}
          </>
        )}
      </group>
      {/* the reels, free to fly */}
      {SHELF.map((fl, i) => (
        <group key={fl.id} ref={(g) => { cans.current[i] = g; }}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.gun}><cylinderGeometry args={[CAN_R, CAN_R, 0.22, 128]} /></mesh>
          <mesh material={m.chrome}><torusGeometry args={[CAN_R, 0.035, 24, 128]} /></mesh>
          <mesh position={[0, 0, 0.115]} material={faces[i]}><circleGeometry args={[CAN_R - 0.03, 96]} /></mesh>
          <group ref={(g) => { rings.current[i] = g; }} position={[0, 0, 0.125]}>
            <mesh material={m.gold}><torusGeometry args={[CAN_R - 0.07, 0.012, 12, 96]} /></mesh>
            {Array.from({ length: 6 }, (_, k) => { const an = (k / 6) * Math.PI * 2; return (<mesh key={k} position={[Math.cos(an) * (CAN_R - 0.07), Math.sin(an) * (CAN_R - 0.07), 0]} material={m.chrome}><sphereGeometry args={[0.03, 16, 12]} /></mesh>); })}
          </group>
          <mesh position={[0, 0, 0.13]} material={m.chrome}><cylinderGeometry args={[0.05, 0.05, 0.03, 32]} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} visible={false} onClick={pick(i)} onPointerOver={over(i)} onPointerOut={out(i)}><cylinderGeometry args={[CAN_R + 0.08, CAN_R + 0.08, 0.4, 16]} /><meshBasicMaterial /></mesh>
        </group>
      ))}
      {/* projector */}
      <group position={[projX, 0, 0]} scale={pf * 0.95}>
        <group ref={projY}>
          <Projector m={m} mount={mount} lens={lens} />
        </group>
      </group>
      <mesh ref={beam} geometry={beamGeo} material={beamMat} visible={false} renderOrder={2} frustumCulled={false} />
    </group>
  );
}
