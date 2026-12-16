'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { films } from '@/content/films';
import { reducedMotion, useRect, type Metals } from '../shared';
import { posterTexture } from '../posters';
import { player, setPlayer } from '../player';

export const TAPE_K = 0.3;
const PITCH = 1.0;
const W = 0.985, H = 1.5;

function roundRect(s: THREE.Path, x: number, y: number, w: number, h: number, r: number, ccw = true) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
  if (ccw) {
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  } else {
    s.moveTo(x0 + r, y0); s.quadraticCurveTo(x0, y0, x0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1);
    s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(x1, y0 + r); s.quadraticCurveTo(x1, y0, x1 - r, y0);
  }
}

/** One 35mm cell: a rounded, bevelled, high-poly acetate piece with four sprocket holes. */
function useCellGeo() {
  const g = useMemo(() => {
    const s = new THREE.Shape();
    roundRect(s, 0, 0, W, H, 0.06, true);
    for (const x of [-0.26, 0.26]) for (const y of [-0.62, 0.62]) {
      const h = new THREE.Path();
      roundRect(h, x, y, 0.12, 0.17, 0.035, false);
      s.holes.push(h);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 5, curveSegments: 20 });
    geo.center();
    return geo;
  }, []);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

/** A looping film tape that rides a wave across the page. Click toggles pause/play, drag scrubs, the controls rewind and fast-forward. */
export function Tape({ m, aspect }: { m: Metals; aspect: number }) {
  const rect = useRect('tape');
  const geo = useCellGeo();
  const halfW = aspect / (2 * TAPE_K) + 2;
  const count = Math.ceil((halfW * 2) / PITCH / films.length + 1) * films.length;
  const L = count * PITCH;
  const cells = useRef<(THREE.Group | null)[]>([]);
  const S = useRef({ off: 0, v: 1, drag: false, lastX: 0, moved: 0, tc: 0 });
  const reduce = useMemo(() => reducedMotion(), []);
  const texs = useMemo(() => films.map((f) => posterTexture(f.id)), []);
  const posterGeo = useMemo(() => new THREE.PlaneGeometry(0.72, 1.0), []);
  const edge = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff9d3b', toneMapped: false }), []);
  const mats = useMemo(() => texs.map((t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), [texs]);
  useEffect(() => { if (reduce) setPlayer({ tape: 'pause' }); }, [reduce]);
  useEffect(() => () => { posterGeo.dispose(); edge.dispose(); mats.forEach((x) => x.dispose()); }, [posterGeo, edge, mats]);

  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), s = S.current, P = player();
    const target = P.tape === 'pause' ? 0 : P.tape === 'rew' ? -4 : P.tape === 'ff' ? 1 + P.ff * 2 : 1;
    if (!s.drag) { s.v += (target * 0.9 - s.v) * Math.min(1, d * 4); s.off += s.v * d; }
    const wob = reduce ? 0 : st.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const g = cells.current[i];
      if (!g) continue;
      const x = ((i * PITCH - s.off) % L + L) % L - L / 2;
      const ph = x * 0.55 + wob * 0.35;
      const y = Math.sin(x * 0.42 + wob * 0.2) * 0.22;
      const z = Math.sin(ph) * 0.55;
      const dz = Math.cos(ph) * 0.55 * 0.55;
      const dy = Math.cos(x * 0.42 + wob * 0.2) * 0.22 * 0.42;
      g.position.set(x, y, z);
      g.rotation.set(0, -Math.atan(dz), Math.atan(dy), 'YXZ');
    }
    const el = typeof document !== 'undefined' ? document.getElementById('tape-tc') : null;
    if (el && st.clock.elapsedTime - s.tc > 0.09) {
      s.tc = st.clock.elapsedTime;
      const sec = ((s.off % L) + L) % L / 0.9, f = Math.floor((sec % 1) * 24);
      el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
    }
  });

  const unitPerPx = rect ? 1 / (rect.h * TAPE_K) : 0.01;
  const down = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); const s = S.current; s.drag = true; s.lastX = e.clientX; s.moved = 0; (e.target as unknown as { setPointerCapture?: (n: number) => void }).setPointerCapture?.(e.pointerId); };
  const move = (e: ThreeEvent<PointerEvent>) => { const s = S.current; if (!s.drag) return; const dx = e.clientX - s.lastX; s.lastX = e.clientX; s.moved += Math.abs(dx); s.off -= dx * unitPerPx; s.v = -dx * unitPerPx * 40; };
  const up = (e: ThreeEvent<PointerEvent>) => { S.current.drag = false; (e.target as unknown as { releasePointerCapture?: (n: number) => void }).releasePointerCapture?.(e.pointerId); };
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (S.current.moved < 6) setPlayer({ tape: player().tape === 'pause' ? 'play' : 'pause' }); };
  const over = () => { document.body.style.cursor = 'grab'; };
  const out = () => { document.body.style.cursor = ''; S.current.drag = false; };

  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} ref={(g) => { cells.current[i] = g; }}>
          <mesh geometry={geo} material={m.tapeBase} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click} onPointerOver={over} onPointerOut={out} />
          <mesh geometry={posterGeo} material={mats[i % films.length]} position={[0, 0.02, 0.033]} />
          <mesh position={[0.3, -0.58, 0.034]} material={edge}><planeGeometry args={[0.16, 0.025]} /></mesh>
        </group>
      ))}
    </group>
  );
}
