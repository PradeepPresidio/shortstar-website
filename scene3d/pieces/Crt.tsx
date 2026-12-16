'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { films, pad2 } from '@/content/films';
import { reducedMotion, type Metals } from '../shared';
import { posterTexture } from '../posters';
import { player, setPlayer } from '../player';

const W = 560, H = 424;
const SW = 3.3, SH = 2.5;
const CR = 54;
const BARS = ['#c8c8c8', '#c8c800', '#00c8c8', '#00c800', '#c800c8', '#c80000', '#0000c8'];

function overlayCanvas() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
  const g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  return c;
}

/** A big retro CRT. Its screen is a live canvas: colour bars when stopped, flickering film previews when playing. */
export function Crt({ m }: { m: Metals }) {
  const root = useRef<THREE.Group>(null);
  const ears = useRef<THREE.Group>(null);
  const knobA = useRef<THREE.Group>(null), knobB = useRef<THREE.Group>(null);
  const reduce = useMemo(() => reducedMotion(), []);
  const screen = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { cv, ctx: cv.getContext('2d')!, tex, over: overlayCanvas() };
  }, []);
  const S = useRef({ t: 0, last: -1, idx: -1, swapSeen: 0, burst: 0, ka: 0, kb: 0, kaT: 0, kbT: 0 });
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(SW, SH, 72, 52);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (SW / 2), y = p.getY(i) / (SH / 2);
      p.setZ(i, 0.16 * (1 - (x * x + y * y) / 2.2));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const frame = useMemo(() => {
    const rr = (s: THREE.Path, w: number, h: number, r: number, ccw: boolean) => {
      const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
      if (ccw) { s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); }
      else { s.moveTo(x0 + r, y0); s.quadraticCurveTo(x0, y0, x0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1); s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(x1, y0 + r); s.quadraticCurveTo(x1, y0, x1 - r, y0); }
    };
    const s = new THREE.Shape(); rr(s, SW + 0.12, SH + 0.12, 0.3, true);
    const h = new THREE.Path(); rr(h, SW - 0.02, SH - 0.02, 0.26, false); s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 8, curveSegments: 28 });
  }, []);
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false, transparent: true, alphaTest: 0.5 }), [screen]);
  const mask = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, W, H, CR); x.fill();
    return new THREE.CanvasTexture(cv);
  }, []);
  const glassMat = useMemo(() => new THREE.MeshStandardMaterial({ map: mask, color: '#ffffff', metalness: 1, roughness: 0.04, transparent: true, opacity: 0.1, envMapIntensity: 2.4, depthWrite: false }), [mask]);
  const led = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff3b3b', toneMapped: false }), []);
  useEffect(() => () => { geo.dispose(); mask.dispose(); frame.dispose(); screen.tex.dispose(); screenMat.dispose(); glassMat.dispose(); led.dispose(); }, [geo, mask, frame, screen, screenMat, glassMat, led]);

  useFrame((st, dtRaw) => {
    const d = Math.min(dtRaw, 0.05), s = S.current, P = player(), t = st.clock.elapsedTime;
    if (root.current) {
      if (!root.current.parent?.visible) return;
      root.current.rotation.y += (((reduce ? 0 : st.pointer.x * 0.35) - 0.12) - root.current.rotation.y) * Math.min(1, d * 5);
      root.current.rotation.x += (((reduce ? 0 : -st.pointer.y * 0.18) + 0.05) - root.current.rotation.x) * Math.min(1, d * 5);
    }
    if (ears.current && !reduce) ears.current.rotation.z = Math.sin(t * 0.9) * 0.04;
    led.color.set(P.needle ? '#42ff6b' : '#ff3b3b');
    s.ka += (s.kaT - s.ka) * Math.min(1, d * 12); s.kb += (s.kbT - s.kb) * Math.min(1, d * 12);
    if (knobA.current) knobA.current.rotation.z = -s.ka;
    if (knobB.current) knobB.current.rotation.z = -s.kb;
    if (P.swap !== s.swapSeen) { s.swapSeen = P.swap; s.burst = 1; }
    s.burst = Math.max(0, s.burst - d * 2.2);
    if (t - s.last < 1 / 22) return;
    s.last = t;
    draw(screen.ctx, screen.cv, screen.over, t, P.needle, P.index, s.burst, reduce);
    screen.tex.needsUpdate = true;
  });

  const toggle = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); setPlayer({ needle: !player().needle }); };
  const step = (d: number, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const P = player();
    setPlayer({ index: (P.index + d + films.length) % films.length, swap: P.swap + 1 });
    if (d > 0) S.current.kbT += 0.9; else S.current.kaT -= 0.9;
  };
  const on = () => { document.body.style.cursor = 'pointer'; };
  const off = () => { document.body.style.cursor = ''; };

  return (
    <group ref={root}>
      <group position={[0, -0.25, 0]}>
        {/* cabinet */}
        <RoundedBox args={[3.72, 3.2, 0.62]} radius={0.2} smoothness={12} material={m.plastic} position={[0, 0, 0]} />
        <RoundedBox args={[3.68, 0.06, 0.64]} radius={0.03} smoothness={6} material={m.steel} position={[0, -0.98, 0.0]} />
        <RoundedBox args={[3.0, 2.5, 0.9]} radius={0.28} smoothness={12} material={m.plastic} position={[0, 0.05, -0.7]} />
        <RoundedBox args={[1.9, 1.6, 0.8]} radius={0.3} smoothness={12} material={m.plastic} position={[0, 0.0, -1.35]} />
        {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (<mesh key={x} position={[x, 1.36, -0.7]} material={m.steel}><boxGeometry args={[0.1, 0.03, 0.6]} /></mesh>))}
        {/* screen surround */}
        <group position={[0, 0.33, 0.3]}>
          <mesh geometry={frame} material={m.bezel} position={[0, 0, -0.02]} />
          <mesh position={[0, 0, 0.06]} geometry={geo} material={screenMat} />
          <mesh position={[0, 0, 0.065]} geometry={geo} material={glassMat} />
          <mesh position={[0, 0, 0.1]} onClick={toggle} onPointerOver={on} onPointerOut={off} visible={false}><planeGeometry args={[SW, SH]} /><meshBasicMaterial /></mesh>
        </group>
        {/* lower control strip */}
        <group position={[0, -1.3, 0.33]}>
          {Array.from({ length: 12 }, (_, i) => (<mesh key={i} position={[-1.5 + i * 0.07, 0, 0]} material={m.bezel}><boxGeometry args={[0.03, 0.3, 0.02]} /></mesh>))}
          <RoundedBox args={[0.9, 0.2, 0.04]} radius={0.03} smoothness={6} material={m.gold} position={[0, 0.02, 0]} />
          <mesh position={[0.7, 0.0, 0.0]} material={led}><sphereGeometry args={[0.04, 32, 16]} /></mesh>
          <group position={[1.15, 0, 0]} ref={knobA}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.chrome} onClick={(e) => step(-1, e)} onPointerOver={on} onPointerOut={off}><cylinderGeometry args={[0.15, 0.17, 0.12, 96]} /></mesh>
            <mesh position={[0, 0.12, 0.07]} material={m.dark}><boxGeometry args={[0.025, 0.1, 0.02]} /></mesh>
          </group>
          <group position={[1.58, 0, 0]} ref={knobB}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={m.chrome} onClick={(e) => step(1, e)} onPointerOver={on} onPointerOut={off}><cylinderGeometry args={[0.15, 0.17, 0.12, 96]} /></mesh>
            <mesh position={[0, 0.12, 0.07]} material={m.dark}><boxGeometry args={[0.025, 0.1, 0.02]} /></mesh>
          </group>
        </group>
        {/* stand */}
        <mesh position={[0, -1.7, -0.3]} material={m.gun}><cylinderGeometry args={[0.28, 0.34, 0.16, 96]} /></mesh>
        <mesh position={[0, -1.82, -0.3]} material={m.bezel}><cylinderGeometry args={[0.85, 0.95, 0.1, 128]} /></mesh>
        {/* rabbit ears */}
        <group ref={ears} position={[0, 1.6, -0.4]}>
          <mesh material={m.chrome}><sphereGeometry args={[0.2, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          {[-1, 1].map((d) => (
            <group key={d} rotation={[0, 0, -d * 0.62]}>
              <mesh position={[0, 0.4, 0]} material={m.chrome}><cylinderGeometry args={[0.018, 0.026, 0.8, 24]} /></mesh>
              <mesh position={[0, 0.82, 0]} material={m.gold}><sphereGeometry args={[0.05, 24, 16]} /></mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

function draw(c: CanvasRenderingContext2D, cv: HTMLCanvasElement, over: HTMLCanvasElement, t: number, playing: boolean, idx: number, burst: number, reduce: boolean) {
  const film = films[idx];
  c.clearRect(0, 0, W, H);
  c.save();
  c.beginPath(); c.roundRect(0, 0, W, H, CR); c.clip();
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  if (!playing) {
    const bw = W / 7;
    BARS.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * bw, 0, bw + 1, H * 0.72); });
    c.fillStyle = '#111'; c.fillRect(0, H * 0.72, W, H * 0.28);
    ['#0000c8', '#111', '#c800c8', '#111', '#00c8c8', '#111', '#c8c8c8'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * bw, H * 0.72, bw + 1, H * 0.08); });
    c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(W / 2 - 150, H * 0.84, 300, 44);
    c.fillStyle = '#7dff8a'; c.font = '700 24px "JetBrains Mono", monospace'; c.textAlign = 'center';
    c.fillText(`CH ${pad2(film.number)} ■ STOP`, W / 2, H * 0.84 + 30);
    c.textAlign = 'left';
  } else {
    const img = posterTexture(film.id).image as HTMLCanvasElement;
    const zoom = 1 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.35));
    const sw = img.width / zoom, sh = (sw * H) / W;
    const sy = (img.height - sh) * (0.5 + 0.5 * Math.sin(t * 0.3));
    const sx = (img.width - sw) / 2;
    c.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    if (!reduce) { c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.22; c.drawImage(cv, 4, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = 'rgba(0,0,0,0.62)'; c.fillRect(0, H - 92, W, 92);
    c.fillStyle = '#ffd08a'; c.font = '700 34px "Unbounded", sans-serif'; c.fillText(film.title.slice(0, 22), 40, H - 56);
    c.fillStyle = '#8be99a'; c.font = '500 20px "JetBrains Mono", monospace';
    c.fillText(`${film.genre.toUpperCase()} · ${film.runtimeMin} MIN`, 40, H - 26);
    c.fillStyle = Math.floor(t * 1.6) % 2 || reduce ? '#7dff8a' : 'rgba(125,255,138,0)'; c.font = '700 24px "JetBrains Mono", monospace';
    c.fillText('▶ PLAY', 44, 58);
    c.fillStyle = '#7dff8a'; c.textAlign = 'right'; c.fillText(`CH ${pad2(film.number)}`, W - 44, 58); c.textAlign = 'left';
    if (!reduce) {
      // tape-tracking noise: a rolling band that tears the picture sideways
      const y = (t * 70) % (H + 80) - 40;
      c.drawImage(cv, 0, y, W, 14, ((Math.random() - 0.5) * 18) | 0, y, W, 14);
      c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, y + 14, W, 18);
    }
  }
  // grain
  const n = burst > 0 ? 900 * burst + 140 : reduce ? 0 : 140;
  for (let i = 0; i < n; i++) {
    const g = (Math.random() * 255) | 0;
    c.fillStyle = `rgba(${g},${g},${g},${burst > 0.2 ? 0.55 : 0.16})`;
    c.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 3 + ((Math.random() * 22) | 0) * (burst > 0.2 ? 1 : 0), 1 + ((Math.random() * 2) | 0));
  }
  c.drawImage(over, 0, 0);
  c.restore();
}
