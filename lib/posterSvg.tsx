import { genrePalettes } from '@/content/site';
import type { Film } from '@/content/films';

/** Genre-specific generative SVG poster used by /classic and the star map. Pure code, no assets. */
export function PosterSvg({ film, title = true }: { film: Film; title?: boolean }) {
  const p = genrePalettes[film.genre];
  const id = `g-${film.id}`;
  return (
    <svg viewBox="0 0 300 420" role="img" aria-label={film.posterAlt} preserveAspectRatio="xMidYMid slice" className="poster-svg">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={p.c} />
          <stop offset="1" stopColor="#05060F" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.a} />
          <stop offset="1" stopColor={p.b} stopOpacity="0.7" />
        </radialGradient>
        <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect width="300" height="420" fill={`url(#${id}-bg)`} />
      {film.motif === 'dunes' && (
        <g>
          <circle cx="210" cy="130" r="54" fill={`url(#${id}-sun)`} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M0 ${230 + i * 36} Q 90 ${190 + i * 36} 170 ${225 + i * 36} T 300 ${215 + i * 36} V420 H0Z`} fill={i % 2 ? p.c : '#05060F'} opacity={0.55 + i * 0.09} />
          ))}
        </g>
      )}
      {film.motif === 'rings' && (
        <g fill="none" stroke={p.a} strokeWidth="2">
          {[18, 36, 58, 84, 114, 148].map((r, i) => (
            <circle key={r} cx="150" cy="170" r={r} opacity={1 - i * 0.14} stroke={i % 2 ? p.b : p.a} />
          ))}
          <circle cx="150" cy="170" r="8" fill={p.a} />
        </g>
      )}
      {film.motif === 'orbs' && (
        <g filter={`url(#${id}-blur)`}>
          <circle cx="120" cy="190" r="84" fill={p.a} opacity="0.75" />
          <circle cx="180" cy="190" r="84" fill={p.b} opacity="0.65" />
        </g>
      )}
      {film.motif === 'floors' && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={70 + (i % 2) * 6} y={60 + i * 44} width="160" height="26" fill={i === 6 ? p.a : '#0B1A06'} stroke={p.a} strokeWidth="1.5" opacity={i === 6 ? 1 : 0.85} />
          ))}
          <rect x="146" y="30" width="8" height="330" fill={p.a} opacity="0.5" />
        </g>
      )}
      {film.motif === 'road' && (
        <g>
          <circle cx="150" cy="150" r="46" fill={`url(#${id}-sun)`} />
          <path d="M150 170 L20 420 H280 Z" fill="#0b1a33" />
          <path d="M150 170 L146 420 H154 Z" fill={p.a} opacity="0.9" />
        </g>
      )}
      {film.motif === 'letters' && (
        <g fill="none" stroke={p.a} strokeWidth="1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={50 + i * 10} y={90 + i * 18} width={160 - i * 8} height="110" rx="4" transform={`rotate(${-12 + i * 6} 150 200)`} opacity={0.9 - i * 0.12} />
          ))}
        </g>
      )}
      {film.motif === 'lamp' && (
        <g>
          <circle cx="150" cy="120" r="70" fill={p.a} opacity="0.35" filter={`url(#${id}-blur)`} />
          <rect x="146" y="120" width="8" height="220" fill="#05060F" />
          <circle cx="150" cy="120" r="14" fill={p.a} />
        </g>
      )}
      {title && (
        <text x="22" y="388" fill="#F4F1FF" fontFamily="var(--font-display), sans-serif" fontWeight="700" fontSize="22">
          {film.title}
        </text>
      )}
    </svg>
  );
}
