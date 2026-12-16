'use client';

import { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { watchLayout } from './rects';
import { CAM_Z, FOV, Slot, uiBlocked, useMetals } from './shared';
import { preloadPosters } from './posters';
import { Crt } from './pieces/Crt';
import { Booth, BOOTH_K } from './pieces/Booth';
import { Drum, RetroCamera, BigReel, Clapper } from './pieces/Props';
import { Tape, TAPE_K } from './pieces/Tape';

function Rig() {
  const { gl, events } = useThree();
  useEffect(() => { events.filter = (items) => (uiBlocked() ? [] : items); }, [events]);
  useEffect(() => watchLayout(), []);
  useEffect(() => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; }, [gl]);
  return null;
}

function World() {
  const m = useMetals();
  return (
    <>
      <Rig />
      <Environment resolution={256} frames={1} background={false}>
        <color attach="background" args={['#2a3158']} />
        <Lightformer form="rect" intensity={9} position={[0, 6, 4]} scale={[16, 4, 1]} rotation-x={Math.PI / 2.5} />
        <Lightformer form="rect" intensity={6} position={[-7, 1, 3]} scale={[3, 10, 1]} rotation-y={Math.PI / 2.6} color="#cfe0ff" />
        <Lightformer form="rect" intensity={6} position={[7, 0, 3]} scale={[3, 10, 1]} rotation-y={-Math.PI / 2.6} color="#ffe2b0" />
        <Lightformer form="rect" intensity={2.2} position={[0, 0, 10]} scale={[18, 10, 1]} color="#c9d2ff" />
        <Lightformer form="ring" intensity={5} position={[0, -1, -8]} scale={6} color="#6ee7ee" />
        <Lightformer form="rect" intensity={3} position={[0, -5, 3]} scale={[14, 2, 1]} rotation-x={-Math.PI / 2.4} color="#ff8ae0" />
      </Environment>
      <directionalLight position={[3, 5, 6]} intensity={0.6} />
      <Slot id="player" k={(a) => (a < 1.15 ? 0.25 : 0.225)}>{() => <Crt m={m} />}</Slot>
      <Slot id="booth" k={BOOTH_K}>{(a) => <Booth m={m} aspect={a} />}</Slot>
      <Slot id="drum" k={0.235}>{() => <Drum m={m} />}</Slot>
      <Slot id="camera" k={0.3}>{() => <RetroCamera m={m} />}</Slot>
      <Slot id="reel" k={0.36}>{() => <BigReel m={m} />}</Slot>
      <Slot id="tape" k={TAPE_K}>{(aspect) => <Tape m={m} aspect={aspect} />}</Slot>
      <Slot id="clapper" k={0.22}>{() => <Clapper m={m} />}</Slot>
    </>
  );
}

export default function Scene() {
  const [dpr, setDpr] = useState(1.5);
  const [ready, setReady] = useState(false);
  useEffect(() => { void preloadPosters().then(() => setReady(true)); }, []);
  if (!ready) return null;
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0, CAM_Z] }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true, stencil: false }}
        eventSource={document.body}
        eventPrefix="client"
        style={{ pointerEvents: 'none' }}
      >
        <PerformanceMonitor bounds={() => [40, 58]} onChange={({ factor }) => setDpr(Math.max(0.75, Math.min(1.5, 0.75 + 0.75 * factor)))}>
          <Suspense fallback={null}>
            <World />
          </Suspense>
        </PerformanceMonitor>
      </Canvas>
    </div>
  );
}
