'use client';

import { useEffect, useRef } from 'react';

/** Fixed page background. `html[data-bg]` picks one of five treatments (see globals.css); option 3 also draws a small twinkling star canvas. */
export function Bg() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    if (!c || document.documentElement.dataset.bg !== '3') return;
    const x = c.getContext('2d')!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0;
    const stars = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.25, p: Math.random() * 6.3, z: Math.random() * 0.8 + 0.2 }));
    const size = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; };
    size();
    window.addEventListener('resize', size);
    let last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 40) return;
      last = t;
      x.clearRect(0, 0, w, h);
      const sy = window.scrollY;
      for (const s of stars) {
        const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.0015 * s.z + s.p));
        x.fillStyle = `rgba(226,234,255,${reduce ? 0.7 : a})`;
        const yy = (((s.y * h - sy * 0.12 * s.z) % h) + h) % h;
        x.beginPath(); x.arc(s.x * w, yy, s.r, 0, 6.283); x.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, []);
  return (
    <div className="bg" aria-hidden="true">
      <i /><i /><i /><i />
      <canvas ref={cv} />
    </div>
  );
}
