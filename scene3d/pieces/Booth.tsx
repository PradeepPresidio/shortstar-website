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
const ROW_Y = [0.62, -0.92];
const COL_X = [-1.05, 0, 1.05];
const CAN_R = 0.44;
const ease = (x: number) => x * x * (3 - 2 * x);

/** The shelf of recently added reels plus the projector. Clicking a reel flies it from the shelf into the projector. */
export function Booth({ m, aspect }: { m: Metals; aspect: number }) {
  const boot = useRef<THREE.Group>(null);
  const mount = useRef<THREE.Group>(null);
  const cans = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Group | null)[]>([]);
  const st = useRef(films.map(() => ({ a: 0, hover: 0, arrived: false, spin: 0 })));
  const reduce = useMemo(() => reducedMotion(), []);
  const lens = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const br = useRect('booth'), sr = useRect('screen');
  const halfW = (aspect * 0.5) / BOOTH_K;
  const unitPx = br ? br.h * BOOTH_K : 100;
  // the HTML screen sits in the same row: where is its left edge / centre in booth units?
  const beside = !!(br && sr && sr.left > br.left + br.w * 0.35 && sr.top + sr.h / 2 > br.top && sr.top + sr.h / 2 < br.top + br.h);
  const sL = beside && br && sr ? (sr.left - (br.left + br.w / 2)) / unitPx : halfW - 0.4;
  const sY = beside && br && sr ? (br.top + br.h / 2 - (sr.top + sr.h / 2)) / unitPx : 0;
  const sH = beside && sr ? sr.h / unitPx : 1.6;
  let f = Math.min(1, halfW / 3.3, (sL + halfW - 0.3) / 7.1);
  f = Math.max(0.5, f);
  const shelfX = -halfW + 1.75 * f;
  const projX = Math.min(halfW - 1.95 * f, sL - 0.9 * f - 1.66 * f);
  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), []);
  const beamGeo = useMemo(() => { const g = new THREE.ConeGeometry(1, 1, 64, 1, true); g.translate(0, -0.5, 0); return g; }, []);
  useEffect(() => () => { beamMat.dispose(); beamGeo.dispose(); }, [beamMat, beamGeo]);
  const bs = useRef({ on: 0, v: new THREE.Vector3() });
  const plaques = useMemo(() => films.map((fl) => new THREE.MeshBasicMaterial({
    map: labelTexture((c, w, h, fo) => {
      c.fillStyle = '#e9e1c8'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#b4452b'; c.fillRect(0, 0, 14, h);
      c.fillStyle = '#1b1620'; c.textBaseline = 'middle';
      c.font = `800 44px ${fo.mono}`; c.fillText(`${pad2(fl.number)}`, 30, h / 2);
      c.font = `800 ${fl.title.length > 14 ? 34 : 42}px ${fo.display}`; c.fillText(fl.title, 120, h / 2 + 2);
    }, 512, 96), toneMapped: false })), []);
  const faces = useMemo(() => films.map((fl) => new THREE.MeshBasicMaterial({ map: labelDisc(fl.id), toneMapped: false })), []);
  useEffect(() => () => { plaques.forEach((x) => { x.map?.dispose(); x.dispose(); }); faces.forEach((x) => x.dispose()); }, [plaques, faces]);
  const tmp = useMemo(() => ({ mount: new THREE.Vector3(), p0: new THREE.Vector3(), p1: new THREE.Vector3(), q: new THREE.Vector3() }), []);

  useFrame((state, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), P = player();
    const b = boot.current, mnt = mount.current;
    if (!b || !mnt || !b.parent?.visible) return;
    mnt.getWorldPosition(tmp.mount); b.worldToLocal(tmp.mount);
    films.forEach((_, i) => {
      const g = cans.current[i]; if (!g) return;
      const S = st.current[i];
      const want = P.loaded === i ? 1 : 0;
      const rate = want ? 1 / 1.15 : 1 / 0.8;
      S.a += Math.sign(want - S.a) * Math.min(Math.abs(want - S.a), d * rate);
      if (want && S.a >= 0.995 && !S.arrived) { S.arrived = true; setPlayer({ ready: player().ready + 1 }); }
      if (!want) S.arrived = false;
      S.hover += ((S.hover > 0 && P.loaded !== i ? 1 : 0) - S.hover) * 0;
      const e = ease(S.a);
      const row = i < 3 ? 0 : 1;
      tmp.p0.set(shelfX + COL_X[i % 3] * f, (ROW_Y[row] + 0.04 + CAN_R) * f, 0.1 + 0.0 * f);
      tmp.q.set((tmp.p0.x + tmp.mount.x) / 2, Math.max(tmp.p0.y, tmp.mount.y) + 1.1, 1.3);
      // quadratic bezier shelf -> arc -> projector mount
      const u = 1 - e;
      g.position.set(
        u * u * tmp.p0.x + 2 * u * e * tmp.q.x + e * e * tmp.mount.x,
        u * u * tmp.p0.y + 2 * u * e * tmp.q.y + e * e * tmp.mount.y + S.hover * 0.06 * f,
        u * u * tmp.p0.z + 2 * u * e * tmp.q.z + e * e * tmp.mount.z,
      );
      g.scale.setScalar(f * (1 + S.hover * 0.08) * (1 - e * 0.32) * (1 + Math.sin(e * Math.PI) * 0.25));
      g.rotation.set(0.12 * e, -0.55 * e + Math.sin(e * Math.PI) * 0.5, 0);
      const flying = S.a > 0.001 && S.a < 0.995;
      S.spin += ((flying ? 9 : S.a >= 0.995 && !reduce ? 3 : 0)) * d;
      const r = rings.current[i]; if (r) r.rotation.z = -S.spin;
    });
    // light beam: from the lens to the screen's left edge, widening to cover its height
    const bm = beam.current, ln = lens.current;
    if (bm && ln) {
      ln.getWorldPosition(bs.current.v); b.worldToLocal(bs.current.v);
      const v = bs.current.v;
      const dx = sL - v.x, dy = sY - v.y, L = Math.max(0.5, Math.hypot(dx, dy));
      bm.position.copy(v); bm.rotation.set(0, 0, Math.atan2(dx, -dy));
      bm.scale.set(Math.max(0.4, sH * 0.42), L, Math.max(0.4, sH * 0.42));
      bs.current.on += ((P.projecting ? 1 : 0) - bs.current.on) * Math.min(1, d * 8);
      const t = state.clock.elapsedTime;
      beamMat.opacity = bs.current.on * (0.11 + (reduce ? 0 : Math.sin(t * 38) * 0.03 + Math.sin(t * 7) * 0.02));
      bm.visible = bs.current.on > 0.01;
    }
  });

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); st.current[i].hover = 1; document.body.style.cursor = 'pointer'; };
  const out = (i: number) => () => { st.current[i].hover = 0; document.body.style.cursor = ''; };
  const pick = (i: number) => (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (player().loaded !== i) setPlayer({ loaded: i }); };

  return (
    <group ref={boot}>
      {/* shelf unit */}
      <group position={[shelfX, 0, 0]} scale={f}>
        <RoundedBox args={[3.5, 3.2, 0.12]} radius={0.06} smoothness={8} position={[0, -0.18, -0.35]} material={m.bezel} />
        <RoundedBox args={[3.6, 0.12, 0.12]} radius={0.04} smoothness={8} position={[0, 1.5, -0.3]} material={m.gold} />
        {ROW_Y.map((y, r) => (
          <group key={y}>
            <RoundedBox args={[3.4, 0.12, 0.8]} radius={0.05} smoothness={8} position={[0, y - 0.02, 0.0]} material={m.steel} />
            <RoundedBox args={[3.44, 0.2, 0.06]} radius={0.03} smoothness={6} position={[0, y - 0.1, 0.4]} material={m.gun} />
            {[-1.5, 1.5].map((x) => (<mesh key={x} position={[x, y - 0.3, -0.1]} material={m.gold}><boxGeometry args={[0.06, 0.4, 0.4]} /></mesh>))}
            {COL_X.map((x, c) => {
              const i = r * 3 + c;
              return (<mesh key={x} position={[x, y - 0.1, 0.434]} material={plaques[i]}><planeGeometry args={[0.96, 0.18]} /></mesh>);
            })}
          </group>
        ))}
      </group>
      {/* the reels, free to fly */}
      {films.map((fl, i) => (
        <group key={fl.id} ref={(g) => { cans.current[i] = g; }}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.gun}><cylinderGeometry args={[CAN_R, CAN_R, 0.22, 128]} /></mesh>
          <mesh position={[0, 0, 0.0]} material={m.chrome}><torusGeometry args={[CAN_R, 0.035, 24, 128]} /></mesh>
          <mesh position={[0, 0, 0.115]} material={faces[i]}><circleGeometry args={[CAN_R - 0.03, 96]} /></mesh>
          <group ref={(g) => { rings.current[i] = g; }} position={[0, 0, 0.125]}>
            <mesh material={m.gold}><torusGeometry args={[CAN_R - 0.07, 0.012, 12, 96]} /></mesh>
            {Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2; return (<mesh key={k} position={[Math.cos(a) * (CAN_R - 0.07), Math.sin(a) * (CAN_R - 0.07), 0]} material={m.chrome}><sphereGeometry args={[0.03, 16, 12]} /></mesh>); })}
          </group>
          <mesh position={[0, 0, 0.13]} material={m.chrome}><cylinderGeometry args={[0.05, 0.05, 0.03, 32]} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} visible={false} onClick={pick(i)} onPointerOver={over(i)} onPointerOut={out(i)}><cylinderGeometry args={[CAN_R + 0.05, CAN_R + 0.05, 0.4, 16]} /><meshBasicMaterial /></mesh>
        </group>
      ))}
      {/* projector */}
      <group position={[projX, -0.55 * f, 0]} scale={f * 0.95}>
        <Projector m={m} mount={mount} lens={lens} />
      </group>
      <mesh ref={beam} geometry={beamGeo} material={beamMat} visible={false} renderOrder={2} />
    </group>
  );
}
