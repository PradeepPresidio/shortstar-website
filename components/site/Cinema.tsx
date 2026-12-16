'use client';

import { useEffect, useRef, useState } from 'react';
import { films, pad2, type Film } from '@/content/films';
import { PosterSvg } from '@/lib/posterSvg';
import { ui } from '@/content/site';
import { setPlayer, usePlayer } from '@/scene3d/player';

const noMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The CRT-style screen the projector throws onto: 3-2-1 leader, then flickering sepia previews of the loaded reel. Click it for the film menu. */
export function ProjectorScreen({ onOpen }: { onOpen: (f: Film) => void }) {
  const p = usePlayer();
  const [mode, setMode] = useState<'idle' | 'count' | 'play'>('idle');
  const [n, setN] = useState(3);
  const [slide, setSlide] = useState(0);
  const readySeen = useRef(p.ready);
  const film = p.loaded === null ? null : films[p.loaded];

  useEffect(() => { setMode('idle'); setSlide(0); }, [p.loaded]);
  useEffect(() => {
    if (p.ready === readySeen.current) return;
    readySeen.current = p.ready;
    if (p.loaded === null) return;
    setN(3); setSlide(0); setMode('count');
  }, [p.ready, p.loaded]);
  useEffect(() => { setPlayer({ projecting: mode !== 'idle' }); return () => setPlayer({ projecting: false }); }, [mode]);
  useEffect(() => {
    if (mode === 'count') {
      const t = setTimeout(() => (n > 1 ? setN(n - 1) : setMode('play')), 850);
      return () => clearTimeout(t);
    }
    if (mode === 'play') {
      const t = setInterval(() => setSlide((x) => (x + 1) % 3), noMotion() ? 3200 : 2200);
      return () => clearInterval(t);
    }
  }, [mode, n]);

  return (
    <div className="screen-wrap">
      <button type="button" className="screen" data-anchor="screen" data-mode={mode} disabled={mode === 'idle' || !film} onClick={() => film && onOpen(film)}>
        {mode === 'idle' && <div className="screen-idle"><span>{ui.screen.idle}</span></div>}
        {mode === 'count' && (
          <div className="leader" key={n}>
            <div className="leader-ring" /><div className="leader-ring r2" />
            <b>{n}</b>
          </div>
        )}
        {mode === 'play' && film && (
          <div className="reel-frame" key={slide} data-slide={slide}>
            {slide === 1 ? (
              <div className="titlecard">
                <span>{ui.screen.reel}</span>
                <strong>{film.title}</strong>
                <em>{film.genre} · {film.language} · {film.runtimeMin} min</em>
              </div>
            ) : (
              <PosterSvg film={film} title={false} />
            )}
            <span className="rl">{ui.screen.reel} {pad2(film.number)} · {film.title}</span>
          </div>
        )}
        <div className="screen-fx" aria-hidden="true" />
        {film && mode !== 'idle' && <span className="sr">{film.title}</span>}
      </button>
      <div className="screen-foot">
        <p className="hint left">{ui.screen.hint}</p>
        <button type="button" className="btn small ghost" onClick={() => setPlayer({ loaded: null })} disabled={p.loaded === null}>{ui.screen.stop}</button>
      </div>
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
