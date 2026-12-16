'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { site, nav, hero, spotlight, discover, banners, mission, contact, footer, genres, genrePalettes, deck, ui } from '@/content/site';
import { films, spotlightFilm, pad2, matchesQuery, filmById, type Film } from '@/content/films';
import { PosterSvg } from '@/lib/posterSvg';
import { ContactForm } from '@/components/form/ContactForm';
import { setPlayer, usePlayer } from '@/scene3d/player';
import { Wordmark } from './StarLogo';
import { Bg } from './Bg';
import { ProjectorScreen, TapeViewer } from './Cinema';

const Scene = dynamic(() => import('@/scene3d/Scene'), { ssr: false });

function Ticker() {
  const items = [hero.strapLeft, hero.strapRight, footer.lines[0], banners.lines[3], footer.tagline[1], banners.lines[2]];
  const row = (hidden: boolean) => (
    <ul className="ticker-row" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (<li key={i}><span className="star">✦</span>{t}</li>))}
    </ul>
  );
  return (<div className="ticker" role="presentation"><div className="ticker-track">{row(false)}{row(true)}</div></div>);
}

function Tilt({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className="tilt"
      onPointerMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        ref.current!.style.setProperty('--rx', `${(-y * 9).toFixed(2)}deg`);
        ref.current!.style.setProperty('--ry', `${(x * 11).toFixed(2)}deg`);
        ref.current!.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      }}
      onPointerLeave={() => { ref.current!.style.setProperty('--rx', '0deg'); ref.current!.style.setProperty('--ry', '0deg'); }}
    >
      {children}
    </div>
  );
}

function Equalizer({ on }: { on: boolean }) {
  return (<span className="eq" data-on={on} aria-hidden="true"><i /><i /><i /><i /><i /></span>);
}

export function Site() {
  const [genre, setGenre] = useState<string>('All');
  const [q, setQ] = useState('');
  const [u20, setU20] = useState(false);
  const [open, setOpen] = useState<Film | null>(null);
  const [menu, setMenu] = useState(false);
  const p = usePlayer();
  const film = films[p.index];
  const shown = films.filter((f) => (genre === 'All' || f.genre === genre) && matchesQuery(f, q) && (!u20 || f.runtimeMin < discover.underTwentyMax));

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  // the 3D drum asks the page to open a film
  useEffect(() => {
    if (p.open) { const f = filmById(p.open); if (f) setOpen(f); setPlayer({ open: null }); }
  }, [p.open]);

  useEffect(() => {
    const onHash = () => { if (location.hash === '#film-search') document.getElementById('film-search')?.focus({ preventScroll: true }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // reveal-on-scroll
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.setAttribute('data-in', '')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  // while the VCR is playing, the CRT moves on to the next preview every few seconds
  useEffect(() => {
    if (!p.needle) return;
    const t = setTimeout(() => setPlayer({ index: (p.index + 1) % films.length, swap: p.swap + 1 }), 5200);
    return () => clearTimeout(t);
  }, [p.needle, p.index, p.swap]);

  const step = (d: number) => setPlayer({ index: (p.index + d + films.length) % films.length, swap: p.swap + 1 });

  return (
    <>
      <Bg />
      <Scene />
      <header className="head">
        <a className="brand" href="#home" aria-label={site.homeAriaLabel}><Wordmark /></a>
        <button className="menu-btn" aria-expanded={menu} aria-controls="main-nav" onClick={() => setMenu(!menu)}>{nav.openNavigation}</button>
        <nav id="main-nav" className="nav" data-open={menu} aria-label="Main navigation" onClick={() => setMenu(false)}>
          {nav.items.map((n) => (<a key={n.label} href={n.href}>{n.label}</a>))}
          <a href={nav.search.href}>{nav.search.label}</a>
        </nav>
      </header>

      <main>
        <section id="home" className="wrap hero" aria-label="Featured short film">
          <div className="hero-copy" data-reveal>
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1>{hero.headline[0]} {hero.headline[1]} <em>{hero.headline[2]}</em></h1>
            <p className="lead">{hero.intro.join(' ')}</p>
            <div className="cta-row">
              <a className="btn" href={hero.cta.href}>{hero.cta.label}</a>
              <a className="btn ghost" href={hero.scroll.href}>{hero.scroll.label}</a>
            </div>
            <ul className="chips">{hero.tags.map((t) => (<li key={t}>{t}</li>))}</ul>
            <p className="sr">{hero.imageAlt}</p>
          </div>
          <div className="player-wrap" data-reveal>
            <div className="stage-slot player" data-anchor="player" aria-hidden="true" />
            <div className="deckbar vcr" role="group" aria-label={ui.player}>
              <div className="vcr-top" aria-hidden="true"><span>SHORT STAR</span><span className="hifi">HI-FI STEREO</span><b>VHS</b></div>
              <div className="vcr-face">
                <div className="vcr-slot" aria-hidden="true">
                  <div className="cass" data-on={p.needle}>
                    <span className="cass-label">{pad2(film.number)}A · {film.title}</span>
                    <span className="cass-win"><i className="spool" /><i className="spool" /></span>
                  </div>
                </div>
                <div className="np lcd">
                  <span className="meta">{deck.turntable.nowPlaying} · {pad2(film.number)}</span>
                  <strong>{film.title}</strong>
                  <span className="meta">{film.genre} · {film.language} · {film.runtimeMin} min</span>
                  <span className="lcd-row"><span className="rec" data-on={p.needle}>{p.needle ? '▶ PLAY' : '■ STOP'}</span><Equalizer on={p.needle} /></span>
                </div>
              </div>
              <div className="vcr-btns">
                <button type="button" className="vbtn" onClick={() => step(-1)} aria-label={discover.previousLabel}>◀◀</button>
                <button type="button" className="vbtn wide" aria-pressed={p.needle} onClick={() => setPlayer({ needle: !p.needle })}>{p.needle ? ui.vcr.pause : ui.vcr.play}</button>
                <button type="button" className="vbtn" onClick={() => step(1)} aria-label={discover.nextLabel}>▶▶</button>
                <button type="button" className="vbtn eject" onClick={() => setOpen(film)}>{spotlight.cta}</button>
              </div>
              <div className="pick" role="group" aria-label={discover.collectionTitle}>
                {films.map((f, i) => (<button key={f.id} type="button" aria-pressed={i === p.index} onClick={() => setPlayer({ index: i, swap: p.swap + 1 })}>{pad2(f.number)}<span className="sr"> {f.title}</span></button>))}
              </div>
            </div>
            <p className="sr">{ui.player}</p>
          </div>
        </section>

        <Ticker />

        <section id="spotlight" className="wrap spot" aria-labelledby="spot-h">
          <div className="spot-head" data-reveal>
            <div>
              <p className="eyebrow">{spotlight.label}</p>
              <h2 id="spot-h">{spotlight.title}</h2>
              <p className="stamp">{spotlight.genre} · {spotlight.runtimeMin} min · {spotlight.language}</p>
            </div>
            <button type="button" className="btn small" onClick={() => setOpen(spotlightFilm)}>{spotlight.cta}</button>
          </div>
          <div className="cinema" data-reveal>
            <div className="stage-slot booth" data-anchor="booth" aria-hidden="true" />
            <ProjectorScreen onOpen={setOpen} />
          </div>
          <div className="cinema-foot" data-reveal>
            <div>
              <h3 className="shelf-title">{ui.shelf.title}</h3>
              <ul className="reel-tags">
                {films.slice(0, 3).map((f, i) => (
                  <li key={f.id}><button type="button" aria-pressed={p.loaded === i} onClick={() => { if (p.loaded !== i) setPlayer({ loaded: i }); }}>{pad2(f.number)} · {f.title}</button></li>
                ))}
              </ul>
            </div>
            <p className="hint left">{ui.shelf.hint}<br />{ui.projector}</p>
          </div>
        </section>

        <TapeViewer />

        <section id="discover" className="wrap" aria-labelledby="disc-h">
          <div className="sec-head" data-reveal>
            <div>
              <p className="eyebrow">{discover.eyebrow}</p>
              <h2 id="disc-h">{discover.headline[0]} <em>{discover.headline[1]}</em></h2>
            </div>
            <a className="btn ghost small" href={discover.link.href}>{discover.link.label}</a>
          </div>
          <div id="genres" className="filters">
            <div role="group" aria-label={discover.genreFilterLabel} className="chips-row">
              {(['All', ...genres] as const).map((g) => (
                <button key={g} type="button" className="chip" aria-pressed={genre === g} onClick={() => setGenre(g)} style={{ ['--chip' as string]: genrePalettes[g].a }}>
                  {g === 'All' ? discover.allLabel : g}
                </button>
              ))}
            </div>
            <label className="search">
              <span className="sr">{discover.search.ariaLabel}</span>
              <input id={discover.search.id} type="search" placeholder={discover.search.placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <button type="button" className="chip" aria-pressed={u20} onClick={() => setU20(!u20)}>{discover.underTwentyLabel}</button>
          </div>
          <h3 className="coll-title">{discover.collectionTitle} <span>{films.length} {discover.filmsWord}</span></h3>
          <ol className="films" aria-live="polite">
            {shown.map((f) => (
              <li key={f.id}>
                <Tilt>
                  <button type="button" className="film" onClick={() => setOpen(f)}>
                    <div className="film-art">
                      <PosterSvg film={f} title={false} />
                      <span className="no">{pad2(f.number)}</span>
                      <span className="rt">{f.runtimeMin} min</span>
                      <span className="glare" aria-hidden="true" />
                    </div>
                    <h4>{f.title}</h4>
                    <p className="meta" style={{ margin: 0 }}>{f.genre} · {f.language}</p>
                    <span className="sr">{f.posterAlt}</span>
                  </button>
                </Tilt>
              </li>
            ))}
          </ol>
          {shown.length === 0 && <p className="empty">No films match yet — try another genre or search.</p>}
          <p className="note">{discover.note}</p>
        </section>

        <section id="worlds" className="wrap split" aria-labelledby="w-h">
          <div data-reveal>
            <h2 id="w-h">{banners.worlds.title}</h2>
            <p className="meta">{banners.worlds.imageAlt}</p>
            <p className="hint left">{ui.drum}</p>
          </div>
          <div className="stage-slot tall" data-anchor="drum" aria-hidden="true" />
        </section>

        <section id="about" className="wrap split rev" aria-labelledby="a-h">
          <div className="stage-col" data-reveal>
            <div className="stage-slot sm" data-anchor="camera" aria-hidden="true" />
            <p className="hint">{ui.camera}</p>
          </div>
          <div data-reveal>
            <h2 id="a-h">{mission.headline[0]} {mission.headline[1]} <em>{mission.headline[2]}</em></h2>
            {mission.paragraphs.map((t) => (<p key={t} className="lead">{t}</p>))}
            <div className="polaroids">
              {mission.tags.map((t, i) => (
                <figure key={t} className="mini-polaroid" style={{ ['--r' as string]: `${(i - 1) * 5}deg` }}>
                  <div className="poster"><PosterSvg film={films[i * 2]} title={false} /></div>
                  <figcaption>{t}</figcaption>
                </figure>
              ))}
            </div>
            <p style={{ marginTop: 22 }}><a className="btn" href={mission.cta.href}>{mission.cta.label}</a></p>
          </div>
        </section>

        <section id="journey" className="wrap split" aria-labelledby="j-h">
          <div data-reveal>
            <h2 id="j-h">{banners.journey.title} <em>{banners.journey.runtime}</em></h2>
            <p className="meta">{banners.journey.imageAlt}</p>
            <div className="lines">
              <p>{banners.lines[0]} {banners.lines[1]}</p>
              <p className="meta">{banners.lines[2]}</p>
              <p>{banners.lines[3]}</p>
            </div>
            <p className="hint left">{ui.reel}</p>
          </div>
          <div className="stage-slot sm" data-anchor="reel" aria-hidden="true" />
        </section>

        <section id="contact" className="wrap contact" aria-labelledby="c-h">
          <div data-reveal>
            <p className="eyebrow">{contact.eyebrow}</p>
            <h2 id="c-h">{contact.headline[0]} {contact.headline[1]} <em>{contact.headline[2]}</em></h2>
            {contact.paragraphs.map((t) => (<p key={t} className="lead">{t}</p>))}
            <h3>{contact.filmmakersTitle}</h3>
            <p className="lead">{contact.filmmakersCopy}</p>
            <div className="clap-card">
              <div className="stage-slot sm" data-anchor="clapper" aria-hidden="true" />
              <p className="hint">{ui.clapper}</p>
            </div>
          </div>
          <ContactForm />
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <a className="brand" href="#home" aria-label={site.homeAriaLabel}><Wordmark /></a>
          <p>{footer.tagline[0]} {footer.tagline[1]}</p>
          <nav aria-label="Footer navigation">
            {footer.links.map((l) => (<a key={l.label} href={l.href}>{l.label}</a>))}
            <a href={footer.backToTop.href}>{footer.backToTop.label}</a>
          </nav>
          <p>{footer.copyright}</p>
          <p className="meta">{footer.lines[0]} {footer.lines[1]}</p>
        </div>
      </footer>

      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={open.title} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div className="modal-in">
            <div className="poster"><PosterSvg film={open} /></div>
            <div>
              <h3>{open.title}</h3>
              <dl>
                <dt>{deck.detail.genre}</dt><dd>{open.genre}</dd>
                <dt>{deck.detail.language}</dt><dd>{open.language}</dd>
                <dt>{deck.detail.runtime}</dt><dd>{open.runtimeMin} min</dd>
              </dl>
              <p className="note">{discover.comingSoon}</p>
              <button type="button" className="btn" onClick={() => setOpen(null)} autoFocus>{deck.detail.close}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
