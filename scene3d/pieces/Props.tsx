'use client';

import { useEffect, useMemo, useRef, type Ref } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { films } from '@/content/films';
import { Spin, reducedMotion, useReelGeo, type Metals } from '../shared';
import { posterTexture } from '../posters';
import { player, setPlayer, usePlayer } from '../player';

const hand = () => { document.body.style.cursor = 'pointer'; };
const unhand = () => { document.body.style.cursor = ''; };

/* ------------------------------------------------------------------ projector: two spinning reels, a flickering beam */
export function Projector({ m, mount }: { m: Metals; mount?: Ref<THREE.Group> }) {
  const reel = useReelGeo();
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null), beam = useRef<THREE.Mesh>(null);
  const s = useRef({ v: 0, on: 0.12 });
  const reduce = useMemo(() => reducedMotion(), []);
  const beamMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), []);
  useEffect(() => () => beamMat.dispose(), [beamMat]);
  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), S = s.current, t = st.clock.elapsedTime;
    S.v *= Math.exp(-d * 1.8);
    const w = (reduce ? 0 : 1.2) + S.v;
    if (a.current) a.current.rotation.z -= w * d;
    if (b.current) b.current.rotation.z -= w * d * 0.8;
    S.on += ((player().projecting ? 1 : 0.12) - S.on) * Math.min(1, d * 8);
    S.v += player().projecting && !reduce ? d * 3 : 0;
    beamMat.opacity = S.on * (0.14 + (reduce ? 0 : Math.sin(t * 38) * 0.03 + Math.sin(t * 7) * 0.02));
  });
  const toggle = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); s.current.v += 6; if (player().loaded !== null) setPlayer({ loaded: null }); };
  return (
    <group rotation={[0.12, -0.55, 0]}>
      <RoundedBox args={[2.2, 0.95, 0.95]} radius={0.12} smoothness={4} material={m.gun} position={[0, 0, 0]} />
      <RoundedBox args={[2.1, 0.12, 0.9]} radius={0.05} smoothness={3} material={m.chrome} position={[0, 0.5, 0]} />
      <group ref={mount} position={[-0.5, 1.15, 0.32]} />
      {/* reels */}
      <group position={[-0.5, 1.15, 0]} ref={a}><mesh geometry={reel} material={m.chrome} scale={0.78} /></group>
      <group position={[0.62, 1.05, 0]} ref={b}><mesh geometry={reel} material={m.gold} scale={0.62} /></group>
      <mesh position={[-0.5, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.dark}><cylinderGeometry args={[0.12, 0.12, 0.16, 16]} /></mesh>
      <mesh position={[0.62, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.dark}><cylinderGeometry args={[0.1, 0.1, 0.16, 16]} /></mesh>
      <mesh position={[0.05, 0.6, 0.12]} rotation={[0, 0, 0.5]} material={m.chrome}><torusGeometry args={[0.55, 0.018, 6, 40, 4.2]} /></mesh>
      {/* lens */}
      <mesh position={[1.35, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={m.steel}><cylinderGeometry args={[0.28, 0.34, 0.55, 32]} /></mesh>
      <mesh position={[1.68, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={m.chrome}><cylinderGeometry args={[0.31, 0.31, 0.12, 32]} /></mesh>
      <mesh position={[1.75, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={m.glass}><circleGeometry args={[0.25, 32]} /></mesh>
      {/* beam */}
      <mesh ref={beam} position={[3.3, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={beamMat}><coneGeometry args={[0.8, 3.0, 48, 1, true]} /></mesh>
      {/* legs */}
      {[[-0.8, 0.45], [0.8, 0.45], [0, -0.5]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.8, -1.05, z * 0.7]} rotation={[z * 0.25, 0, -x * 0.2]} material={m.steel}><cylinderGeometry args={[0.04, 0.05, 1.3, 10]} /></mesh>
      ))}
      <mesh visible={false} onClick={toggle} onPointerOver={hand} onPointerOut={unhand}>
        <boxGeometry args={[2.6, 1.8, 1.1]} />
        <meshBasicMaterial />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ drum: a drag-to-spin carousel of film frames */
export function Drum({ m }: { m: Metals }) {
  const g = useRef<THREE.Group>(null);
  const S = useRef({ a: 0, w: 0.25, drag: false, lastX: 0, moved: 0, hover: -1 });
  const { gl } = useThree();
  const reduce = useMemo(() => reducedMotion(), []);
  const R = 1.9;
  const texs = useMemo(() => films.map((f) => posterTexture(f.id)), []);
  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), s = S.current;
    if (!s.drag) { s.w += ((reduce ? 0 : 0.25) - s.w) * Math.min(1, d * 0.8); s.a += s.w * d; }
    if (g.current) {
      g.current.rotation.y = s.a;
      g.current.rotation.x += ((reduce ? 0.12 : 0.14 - st.pointer.y * 0.12) - g.current.rotation.x) * Math.min(1, d * 6);
    }
  });
  const down = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); const s = S.current; s.drag = true; s.lastX = e.clientX; s.moved = 0; (e.target as unknown as { setPointerCapture?: (n: number) => void }).setPointerCapture?.(e.pointerId); };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const s = S.current;
    if (!s.drag) return;
    const dx = e.clientX - s.lastX; s.lastX = e.clientX; s.moved += Math.abs(dx);
    s.a += dx * 0.012; s.w = dx * 0.012 * 60 * 0.5;
  };
  const up = (e: ThreeEvent<PointerEvent>) => { S.current.drag = false; (e.target as unknown as { releasePointerCapture?: (n: number) => void }).releasePointerCapture?.(e.pointerId); };
  void gl;
  return (
    <group>
      <group ref={g}>
        {/* hub rings */}
        {[-1.55, 1.55].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}><torusGeometry args={[R + 0.05, 0.05, 10, 72]} /></mesh>
        ))}
        {[-1.35, 1.35].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gun}><torusGeometry args={[R + 0.05, 0.022, 6, 72]} /></mesh>
        ))}
        <mesh material={m.dark}><cylinderGeometry args={[R - 0.05, R - 0.05, 2.9, 48, 1, true]} /></mesh>
        {films.map((f, i) => {
          const a = (i / films.length) * Math.PI * 2;
          return (
            <group key={f.id} position={[Math.sin(a) * R, 0, Math.cos(a) * R]} rotation={[0, a, 0]}>
              <RoundedBox args={[1.5, 2.1, 0.07]} radius={0.04} smoothness={3} material={m.chrome} position={[0, 0, 0.0]} />
              <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.36, 1.94]} /><meshBasicMaterial map={texs[i]} toneMapped={false} /></mesh>
              {[-0.97, 0.97].map((x) => Array.from({ length: 7 }, (_, k) => (
                <mesh key={`${x}${k}`} position={[x * 0.79, -0.9 + k * 0.3, 0.05]}><planeGeometry args={[0.06, 0.1]} /><meshBasicMaterial color="#05060f" /></mesh>
              )))}
              <mesh position={[0, 0, 0.0]} visible={false} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                onClick={(e) => { e.stopPropagation(); if (S.current.moved < 6) setPlayer({ open: f.id }); }} onPointerOver={hand} onPointerOut={unhand}>
                <boxGeometry args={[1.5, 2.1, 0.3]} />
                <meshBasicMaterial />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ retro camera with a flash */
export function RetroCamera({ m }: { m: Metals }) {
  const root = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Mesh>(null);
  const s = useRef({ f: 0, press: 0 });
  const flashMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), []);
  const lensGlow = useMemo(() => new THREE.MeshBasicMaterial({ color: '#7fdcec', toneMapped: false }), []);
  useEffect(() => () => { flashMat.dispose(); lensGlow.dispose(); }, [flashMat, lensGlow]);
  const reduce = useMemo(() => reducedMotion(), []);
  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), S = s.current, t = st.clock.elapsedTime;
    S.f = Math.max(0, S.f - d * 3.5);
    S.press += ((S.f > 0.6 ? 1 : 0) - S.press) * Math.min(1, d * 30);
    flashMat.opacity = S.f * S.f;
    if (flash.current) flash.current.scale.setScalar(0.4 + (1 - S.f) * 1.8);
    if (root.current) {
      root.current.rotation.y += (((reduce ? 0 : Math.sin(t * 0.5) * 0.45) - 0.35 + st.pointer.x * 0.35) - root.current.rotation.y) * Math.min(1, d * 5);
      root.current.rotation.x += ((-st.pointer.y * 0.2 + 0.05) - root.current.rotation.x) * Math.min(1, d * 5);
    }
  });
  const shoot = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); s.current.f = 1; };
  return (
    <group ref={root}>
      <RoundedBox args={[2.5, 1.35, 0.95]} radius={0.12} smoothness={4} material={m.leather} />
      <RoundedBox args={[2.55, 0.42, 1.0]} radius={0.1} smoothness={4} material={m.chrome} position={[0, 0.5, 0]} />
      <RoundedBox args={[2.55, 0.24, 1.0]} radius={0.08} smoothness={4} material={m.chrome} position={[0, -0.58, 0]} />
      {/* lens */}
      <mesh position={[0, -0.02, 0.62]} rotation={[Math.PI / 2, 0, 0]} material={m.steel}><cylinderGeometry args={[0.5, 0.56, 0.35, 40]} /></mesh>
      <mesh position={[0, -0.02, 0.82]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}><cylinderGeometry args={[0.43, 0.43, 0.1, 40]} /></mesh>
      <mesh position={[0, -0.02, 0.89]} rotation={[Math.PI / 2, 0, 0]} material={m.gun}><torusGeometry args={[0.36, 0.05, 10, 40]} /></mesh>
      <mesh position={[0, -0.02, 0.9]} material={m.glass}><circleGeometry args={[0.32, 36]} /></mesh>
      <mesh position={[-0.08, 0.06, 0.915]} material={lensGlow}><circleGeometry args={[0.05, 12]} /></mesh>
      {/* viewfinder, flash, shutter */}
      <mesh position={[0.85, 0.52, 0.5]} material={m.glass}><boxGeometry args={[0.42, 0.22, 0.04]} /></mesh>
      <RoundedBox args={[0.55, 0.3, 0.2]} radius={0.04} material={m.gun} position={[-0.8, 0.52, 0.52]} />
      <mesh position={[-0.8, 0.52, 0.64]} ref={flash} material={flashMat}><circleGeometry args={[0.5, 24]} /></mesh>
      <mesh position={[-0.9, 0.78, 0]} material={m.gold}><cylinderGeometry args={[0.09, 0.09, 0.16, 16]} /></mesh>
      <mesh position={[0.9, 0.78, 0]} material={m.gold}><cylinderGeometry args={[0.13, 0.13, 0.12, 24]} /></mesh>
      <mesh position={[1.1, 0.78, 0.2]} material={m.red} onClick={shoot} onPointerOver={hand} onPointerOut={unhand}><cylinderGeometry args={[0.1, 0.1, 0.12, 20]} /></mesh>
      {/* strap lugs */}
      {[-1.28, 1.28].map((x) => (<mesh key={x} position={[x, 0.2, 0]} rotation={[0, 0, Math.PI / 2]} material={m.steel}><torusGeometry args={[0.09, 0.03, 8, 16]} /></mesh>))}
      <mesh visible={false} onClick={shoot} onPointerOver={hand} onPointerOut={unhand}><boxGeometry args={[2.7, 1.6, 1.3]} /><meshBasicMaterial /></mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ a big film reel for the journey banner */
export function BigReel({ m }: { m: Metals }) {
  const reel = useReelGeo();
  return (
    <>
      <Spin idle={0.7} axis="z" tilt={0.35} hit={1.2}>
        <mesh geometry={reel} material={m.chrome} scale={1.15} />
        <mesh material={m.gold} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.2, 24]} /></mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, 0]} material={m.dark} scale={[0.86, 0.86, 1]}><ringGeometry args={[0.55, 0.62, 48]} /></mesh>
      </Spin>
    </>
  );
}

/* ------------------------------------------------------------------ clapperboard */
export function Clapper({ m }: { m: Metals }) {
  const stick = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const S = useRef({ open: 0.4, target: 0.4, snap: 0, take: 1 });
  const p = usePlayer();
  const board = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 360;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return { cv, t };
  }, []);
  const stripes = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#f4f5fb'; c.fillRect(0, 0, 512, 96);
    c.fillStyle = '#10121f';
    for (let i = -2; i < 12; i++) { c.beginPath(); c.moveTo(i * 64, 96); c.lineTo(i * 64 + 32, 96); c.lineTo(i * 64 + 80, 0); c.lineTo(i * 64 + 48, 0); c.closePath(); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  useEffect(() => {
    const c = board.cv.getContext('2d')!;
    c.fillStyle = '#10121f'; c.fillRect(0, 0, 512, 360);
    c.fillStyle = '#f4f5fb'; c.strokeStyle = '#f4f5fb'; c.lineWidth = 3;
    c.font = '700 30px "Unbounded", system-ui, sans-serif';
    c.fillText('SHORT STAR', 28, 64);
    c.font = '500 22px "JetBrains Mono", monospace';
    c.fillStyle = '#9aa3c2'; c.fillText('PROD.', 28, 120); c.fillText('SCENE', 28, 200); c.fillText('ROLL', 28, 280);
    c.fillStyle = '#ffc56b'; c.font = '700 44px "JetBrains Mono", monospace';
    c.fillText('SS', 168, 124); c.fillText('01', 168, 204); c.fillText(String(p.take).padStart(2, '0'), 168, 284);
    c.fillStyle = '#9aa3c2'; c.font = '500 22px "JetBrains Mono", monospace'; c.fillText('TAKE', 330, 200);
    c.fillStyle = '#ffc56b'; c.font = '700 64px "JetBrains Mono", monospace'; c.fillText(String(p.take), 330, 284);
    for (const y of [140, 220, 300]) { c.beginPath(); c.moveTo(20, y); c.lineTo(492, y); c.stroke(); }
    board.t.needsUpdate = true;
  }, [p.take, board]);
  useEffect(() => () => { board.t.dispose(); stripes.dispose(); }, [board, stripes]);
  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), s = S.current;
    if (p.clap !== s.snap) { s.snap = p.clap; s.open = 0.0; s.target = 0.4; }
    // spring back up after a clap
    s.open += (s.target - s.open) * Math.min(1, d * (s.open < 0.05 ? 3 : 5));
    if (stick.current) stick.current.rotation.z = s.open;
    if (root.current) {
      root.current.rotation.y += ((-0.3 + st.pointer.x * 0.3) - root.current.rotation.y) * Math.min(1, d * 5);
      root.current.rotation.x += ((0.12 - st.pointer.y * 0.2) - root.current.rotation.x) * Math.min(1, d * 5);
    }
  });
  const clap = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); const s = S.current; s.open = 0.6; setPlayer({ clap: player().clap + 1, take: (player().take % 9) + 1 }); };
  return (
    <group position={[0, -0.25, 0]}><group ref={root}>
      <RoundedBox args={[2.6, 1.8, 0.14]} radius={0.04} smoothness={3} position={[0, -0.35, 0]} material={m.dark} />
      <mesh position={[0, -0.35, 0.075]}><planeGeometry args={[2.45, 1.7]} /><meshBasicMaterial map={board.t} toneMapped={false} /></mesh>
      {/* fixed bar */}
      <RoundedBox args={[2.6, 0.32, 0.16]} radius={0.03} smoothness={3} position={[0, 0.72, 0]} material={m.chrome} />
      <mesh position={[0, 0.72, 0.085]}><planeGeometry args={[2.5, 0.26]} /><meshBasicMaterial map={stripes} toneMapped={false} /></mesh>
      {/* hinged stick */}
      <group position={[-1.3, 0.9, 0]} ref={stick}>
        <group position={[1.3, 0.16, 0]}>
          <RoundedBox args={[2.6, 0.32, 0.16]} radius={0.03} smoothness={3} material={m.chrome} />
          <mesh position={[0, 0, 0.085]}><planeGeometry args={[2.5, 0.26]} /><meshBasicMaterial map={stripes} toneMapped={false} /></mesh>
        </group>
      </group>
      <mesh position={[-1.3, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}><cylinderGeometry args={[0.07, 0.07, 0.22, 14]} /></mesh>
      <mesh visible={false} onClick={clap} onPointerOver={hand} onPointerOut={unhand}><boxGeometry args={[2.8, 2.4, 0.8]} /><meshBasicMaterial /></mesh>
    </group></group>
  );
}
