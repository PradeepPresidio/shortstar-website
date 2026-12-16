'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { films } from '@/content/films';
import { easeOutBack, reducedMotion, type Metals } from '../shared';
import { labelDisc } from '../posters';
import { player, setPlayer } from '../player';

const PIVOT = new THREE.Vector3(1.45, 0.34, -0.95);
const ARM_L = 1.78;
const REST = Math.PI / 2;
const PLAY = Math.atan2(1.3, -1.25);
const RING = Array.from({ length: 14 }, (_, i) => 0.42 + i * 0.04);

/** A playable 3D record deck. The record is the currently selected film; drop the needle to "play", drag the record to scratch. */
export function Turntable({ m }: { m: Metals }) {
  const rec = useRef<THREE.Group>(null);
  const spinG = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const armRoll = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const labelMat = useMemo(() => new THREE.MeshBasicMaterial({ map: labelDisc(films[0].id), toneMapped: false }), []);
  const st = useRef({ ang: 0, w: 0, drag: false, last: 0, lastT: 0, wDrag: 0, swapT: 1, swapSeen: 0, idx: 0, a: REST, lift: 1, hover: 0, btn: 0 });
  const reduce = useMemo(() => reducedMotion(), []);

  useFrame((state, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), S = st.current, P = player();
    if (P.index !== S.idx) { S.idx = P.index; labelMat.map = labelDisc(films[P.index].id); labelMat.needsUpdate = true; S.swapT = 0; }
    S.swapT = Math.min(1, S.swapT + d * 3.2);
    // platter physics
    if (S.drag) { S.w = S.wDrag; S.wDrag *= 0.85; }
    else {
      const target = P.needle && !reduce ? 3.5 : 0;
      S.w += (target - S.w) * Math.min(1, d * (target ? 1.6 : 0.9));
    }
    S.ang += S.w * d;
    if (spinG.current) spinG.current.rotation.y = -S.ang;
    if (rec.current) {
      const p = S.swapT < 1 ? easeOutBack(S.swapT) : 1;
      rec.current.scale.setScalar(Math.max(0.001, p));
      rec.current.position.y = 0.16 + (1 - Math.min(1, S.swapT * 1.4)) * 0.5;
    }
    // tonearm
    const ta = P.needle ? PLAY : REST;
    S.a += (ta - S.a) * Math.min(1, d * 4.5);
    S.lift += ((P.needle ? 0 : 1) - S.lift) * Math.min(1, d * 7);
    if (arm.current) arm.current.rotation.y = -S.a;
    if (armRoll.current) armRoll.current.rotation.z = S.lift * 0.16 + (S.drag ? 0 : 0);
    // soft presentation sway
    if (root.current && !reduce) root.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.12;
    S.btn += ((P.needle ? 1 : 0) - S.btn) * Math.min(1, d * 10);
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const S = st.current;
    S.drag = true; S.wDrag = 0;
    const p = spinG.current!.worldToLocal(e.point.clone());
    S.last = Math.atan2(p.z, p.x); S.lastT = performance.now();
    (e.target as unknown as { setPointerCapture?: (id: number) => void }).setPointerCapture?.(e.pointerId);
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const S = st.current;
    if (!S.drag) return;
    const p = spinG.current!.worldToLocal(e.point.clone());
    const a = Math.atan2(p.z, p.x);
    let da = a - S.last;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    const now = performance.now();
    const dt = Math.max(0.008, (now - S.lastT) / 1000);
    S.ang -= da; // matches rotation.y = -ang
    S.wDrag = Math.max(-30, Math.min(30, (-da / dt) * 0.6 + S.wDrag * 0.4));
    S.last = a; S.lastT = now;
  };
  const up = (e: ThreeEvent<PointerEvent>) => {
    const S = st.current;
    S.drag = false;
    (e.target as unknown as { releasePointerCapture?: (id: number) => void }).releasePointerCapture?.(e.pointerId);
  };
  const step = (d: number) => { const P = player(); setPlayer({ index: (P.index + d + films.length) % films.length, swap: P.swap + 1 }); };
  const toggleNeedle = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); setPlayer({ needle: !player().needle }); };
  const pointerOn = () => { document.body.style.cursor = 'pointer'; };
  const pointerOff = () => { document.body.style.cursor = ''; };

  return (
    <group ref={root} rotation={[0, 0, 0]}>
      <group rotation={[0.82, 0, 0]} position={[0, -0.1, 0]} scale={0.62}>
        {/* plinth */}
        <RoundedBox args={[4, 0.4, 3]} radius={0.1} smoothness={10} position={[0, 0, 0]} material={m.gun} />
        <RoundedBox args={[3.9, 0.06, 2.9]} radius={0.05} smoothness={8} position={[0, 0.22, 0]} material={m.steel} />
        <mesh position={[0, -0.26, 1.45]} material={m.gold}><boxGeometry args={[3.2, 0.04, 0.05]} /></mesh>
        {[[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]].map(([x, z], i) => (
          <mesh key={i} position={[x, -0.34, z]} material={m.dark}><cylinderGeometry args={[0.16, 0.12, 0.16, 64]} /></mesh>
        ))}
        {/* platter */}
        <group position={[-0.35, 0.28, 0]}>
          <mesh material={m.chrome}><cylinderGeometry args={[1.12, 1.12, 0.1, 160]} /></mesh>
          <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gun}><torusGeometry args={[1.08, 0.025, 24, 160]} /></mesh>
          {/* strobe dots around the platter rim */}
          {Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return (<mesh key={i} position={[Math.cos(a) * 1.1, 0.0, Math.sin(a) * 1.1]} rotation={[0, -a, 0]} material={m.gold}><boxGeometry args={[0.012, 0.06, 0.04]} /></mesh>); })}
          <mesh position={[0, -0.07, 0]} material={m.gun}><cylinderGeometry args={[1.16, 1.2, 0.07, 160]} /></mesh>
          {/* record */}
          <group ref={rec} position={[0, 0.16, 0]}>
            <group ref={spinG}>
              <mesh material={m.vinyl}><cylinderGeometry args={[1, 1, 0.035, 192]} /></mesh>
              {RING.map((r, i) => (
                <mesh key={r} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={i % 2 ? m.steel : m.chrome}>
                  <torusGeometry args={[r, 0.006, 8, 192]} />
                </mesh>
              ))}
              <mesh position={[0, 0.021, 0]} rotation={[-Math.PI / 2, 0, 0]} material={labelMat}><circleGeometry args={[0.36, 128]} /></mesh>
              <mesh position={[0, 0.04, 0]} material={m.chrome}><cylinderGeometry args={[0.025, 0.025, 0.05, 32]} /></mesh>
            </group>
            {/* scratch pad: drag the record */}
            <mesh visible={false} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerOver={pointerOn} onPointerOut={pointerOff}>
              <cylinderGeometry args={[1, 1, 0.12, 24]} />
              <meshBasicMaterial />
            </mesh>
          </group>
        </group>
        {/* tonearm */}
        <group position={PIVOT.toArray()}>
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}><torusGeometry args={[0.2, 0.025, 24, 96]} /></mesh>
          <mesh position={[0, 0.1, 0]} material={m.steel}><cylinderGeometry args={[0.13, 0.15, 0.08, 96]} /></mesh>
          <mesh position={[0, -0.12, 0]} material={m.chrome}><cylinderGeometry args={[0.24, 0.28, 0.3, 96]} /></mesh>
          <group ref={arm}>
            <group ref={armRoll}>
              <mesh position={[ARM_L / 2, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} material={m.chrome}><cylinderGeometry args={[0.035, 0.03, ARM_L, 48]} /></mesh>
              <mesh position={[ARM_L + 0.04, 0.02, 0]} material={m.gun}><boxGeometry args={[0.3, 0.07, 0.17]} /></mesh>
              <mesh position={[ARM_L + 0.12, -0.05, 0]} rotation={[0, 0, Math.PI]} material={m.gold}><coneGeometry args={[0.025, 0.1, 32]} /></mesh>
              <mesh position={[-0.42, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} material={m.steel}><cylinderGeometry args={[0.12, 0.12, 0.3, 64]} /></mesh>
              <mesh position={[ARM_L / 2, 0.08, 0]} visible={false} onClick={toggleNeedle} onPointerOver={pointerOn} onPointerOut={pointerOff}>
                <boxGeometry args={[ARM_L + 0.7, 0.5, 0.55]} />
                <meshBasicMaterial />
              </mesh>
            </group>
          </group>
        </group>
        {/* controls */}
        <mesh position={[1.45, 0.3, 1.05]} material={m.red} onClick={toggleNeedle} onPointerOver={pointerOn} onPointerOut={pointerOff}>
          <cylinderGeometry args={[0.17, 0.17, 0.1, 96]} />
        </mesh>
        {/* skip buttons: left = previous film, right = next film */}
        {[[0.45, -1], [0.85, 1]].map(([x, d]) => (
          <group key={x} position={[x, 0.3, 1.1]}>
            <mesh material={m.gold} onClick={(e) => { e.stopPropagation(); step(d); }} onPointerOver={(e) => { e.stopPropagation(); e.object.position.y = -0.03; pointerOn(); }} onPointerOut={(e) => { e.object.position.y = 0; pointerOff(); }}>
              <cylinderGeometry args={[0.15, 0.15, 0.1, 96]} />
            </mesh>
            <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, d > 0 ? 0 : Math.PI]} material={m.dark}><circleGeometry args={[0.07, 3]} /></mesh>
          </group>
        ))}
        <mesh position={[-1.7, 0.27, 1.05]} material={m.gold}><boxGeometry args={[0.7, 0.03, 0.1]} /></mesh>
      </group>
    </group>
  );
}
