'use client';

import { useEffect, useRef, useState } from 'react';
import { films, pad2, type Film } from '@/content/films';
import { PosterSvg } from '@/lib/posterSvg';
import { ui } from '@/content/site';
import { player, setPlayer, usePlayer } from '@/scene3d/player';

const noMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A retro screen the 3D projector throws light onto: 3-2-1 leader, then flickering sepia reels. */
export function ProjectorScreen() {
  const p = usePlayer();
  const [mode, setMode] = useState<'idle' | 'count' | 'play'>('idle');
  const [n, setN] = useState(3);
  const [i, setI] = useState(0);
  const seen = useRef(p.project);

  useEffect(() => {
    if (p.project === seen.current) return;
    seen.current = p.project;
    setMode((m) => (m === 'idle' ? 'count' : 'idle'));
    setN(3); setI(0);
  }, [p.project]);

  useEffect(() => { setPlayer({ projecting: mode !== 'idle' }); return () => setPlayer({ projecting: false }); }, [mode]);

  useEffect(() => {
    if (mode === 'count') {
      const t = setTimeout(() => (n > 1 ? setN(n - 1) : setMode('play')), 850);
      return () => clearTimeout(t);
    }
    if (mode === 'play') {
      const t = setInterval(() => setI((x) => (x + 1) % films.length), noMotion() ? 2400 : 1300);
      return () => clearInterval(t);
    }
  }, [mode, n]);

  const toggle = () => setPlayer({ project: player().project + 1 });
  const film = films[i];
  return (
    <div className="screen-wrap">
      <div className="screen" data-mode={mode} aria-live="polite">
        {mode === 'idle' && <div className="screen-idle"><span>{ui.screen.idle}</span></div>}
        {mode === 'count' && (
          <div className="leader" key={n}>
            <div className="leader-ring" /><div className="leader-ring r2" />
            <b>{n}</b>
          </div>
        )}
        {mode === 'play' && (
          <div className="reel-frame" key={i}>
            <PosterSvg film={film} title={false} />
            <span className="rl">{ui.screen.reel} {pad2(film.number)} · {film.title}</span>
          </div>
        )}
        <div className="screen-fx" aria-hidden="true" />
      </div>
      <button type="button" className="btn small" onClick={toggle} aria-pressed={mode !== 'idle'}>{mode === 'idle' ? ui.screen.play : ui.screen.stop}</button>
    </div>
  );
}

/** Interactive tape viewer: a looping film strip with play / pause / rewind / fast-forward and drag-to-scrub. */
export function TapeViewer({ onOpen }: { onOpen: (f: Film) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const S = useRef({ x: 0, v: 1, target: 1, drag: false, lastX: 0, moved: 0, half: 1 });
  const [mode, setMode] = useState<'play' | 'pause' | 'rew' | 'ff'>(() => 'play');
  const [ff, setFf] = useState(1);
  const BASE = 70;

  useEffect(() => { if (noMotion()) { setMode('pause'); } }, []);
  useEffect(() => {
    S.current.target = mode === 'pause' ? 0 : mode === 'rew' ? -4 : mode === 'ff' ? 1 + ff * 2 : 1;
  }, [mode, ff]);

  useEffect(() => {
    let raf = 0, last = performance.now(), tcT = 0;
    const el = track.current!;
    const measure = () => { S.current.half = Math.max(1, el.scrollWidth / 2); };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    const loop = (t: number) => {
      const d = Math.min(0.05, (t - last) / 1000); last = t;
      const s = S.current;
      if (!s.drag) { s.v += (s.target - s.v) * Math.min(1, d * 5); s.x += s.v * BASE * d; }
      s.x = ((s.x % s.half) + s.half) % s.half;
      el.style.transform = `translate3d(${-s.x}px,0,0)`;
      if (t - tcT > 90 && tc.current) {
        tcT = t;
        const sec = s.x / BASE, f = Math.floor((sec % 1) * 24);
        const m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
        tc.current.textContent = `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const down = (e: React.PointerEvent) => { const s = S.current; s.drag = true; s.lastX = e.clientX; s.moved = 0; };
  const move = (e: React.PointerEvent) => { const s = S.current; if (!s.drag) return; const dx = e.clientX - s.lastX; s.lastX = e.clientX; s.moved += Math.abs(dx); s.x -= dx; s.v = -dx * 0.6; };
  const up = () => { S.current.drag = false; };
  const list = (hidden: boolean) => (
    <ul className="strip-row" aria-hidden={hidden || undefined}>
      {films.map((f) => (
        <li key={f.id}>
          <button type="button" tabIndex={hidden ? -1 : 0} onClick={() => { if (S.current.moved < 6) onOpen(f); }}>
            <span className="frame"><PosterSvg film={f} title={false} /><span className="fno" aria-hidden="true">{pad2(f.number)}A</span></span>
            <span className="sr">{f.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  const speed = mode === 'pause' ? '0×' : mode === 'rew' ? '−4×' : mode === 'ff' ? `${1 + ff * 2}×` : '1×';
  return (
    <div className="tape" role="group" aria-label={ui.tape.title}>
      <div className="tape-bar">
        <span className="tape-title">{ui.tape.title}</span>
        <div className="tape-ctl">
          <button type="button" className="icon-btn" aria-label={ui.tape.rewind} aria-pressed={mode === 'rew'} onClick={() => setMode('rew')}>⏪</button>
          <button type="button" className="icon-btn big" aria-label={mode === 'pause' ? ui.tape.play : ui.tape.pause} onClick={() => setMode(mode === 'pause' ? 'play' : 'pause')}>{mode === 'pause' ? '▶' : '⏸'}</button>
          <button type="button" className="icon-btn" aria-label={ui.tape.fast} aria-pressed={mode === 'ff'} onClick={() => { if (mode === 'ff') setFf((f) => (f % 3) + 1); else { setFf(1); setMode('ff'); } }}>⏩</button>
        </div>
        <span className="tape-tc"><span ref={tc}>00:00:00</span> · {speed}</span>
      </div>
      <div className="filmstrip" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}>
        <div className="strip-track" ref={track}>{list(false)}{list(true)}{list(true)}</div>
      </div>
      <p className="hint">{ui.tape.hint}</p>
    </div>
  );
}
