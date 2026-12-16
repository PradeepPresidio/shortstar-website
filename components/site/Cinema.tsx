'use client';

import { useEffect, useRef, useState } from 'react';
import { films, pad2 } from '@/content/films';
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

/** Controls for the 3D tape: play / pause, rewind, fast-forward. Tapping the tape itself toggles pause. */
export function TapeViewer() {
  const p = usePlayer();
  const mode = p.tape;
  const speed = mode === 'pause' ? '0×' : mode === 'rew' ? '−4×' : mode === 'ff' ? `${1 + p.ff * 2}×` : '1×';
  return (
    <div className="tape" role="group" aria-label={ui.tape.title}>
      <div className="tape-bar">
        <span className="tape-title">{ui.tape.title}</span>
        <div className="tape-ctl">
          <button type="button" className="icon-btn" aria-label={ui.tape.rewind} aria-pressed={mode === 'rew'} onClick={() => setPlayer({ tape: 'rew' })}>⏪</button>
          <button type="button" className="icon-btn big" aria-label={mode === 'pause' ? ui.tape.play : ui.tape.pause} onClick={() => setPlayer({ tape: mode === 'pause' ? 'play' : 'pause' })}>{mode === 'pause' ? '▶' : '⏸'}</button>
          <button type="button" className="icon-btn" aria-label={ui.tape.fast} aria-pressed={mode === 'ff'} onClick={() => setPlayer(mode === 'ff' ? { ff: (p.ff % 3) + 1 } : { tape: 'ff', ff: 1 })}>⏩</button>
        </div>
        <span className="tape-tc"><span id="tape-tc">00:00:00</span> · {speed}</span>
      </div>
      <div className="stage-slot tape-slot" data-anchor="tape" aria-hidden="true" />
      <p className="hint">{ui.tape.hint}</p>
    </div>
  );
}
