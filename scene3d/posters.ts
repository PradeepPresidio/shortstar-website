import * as THREE from 'three';
import { genrePalettes, deck, discover } from '@/content/site';
import { allFilms, pad2, type Film } from '@/content/films';

/** Generative per-film posters drawn at runtime (canvas typography + procedural motifs). No image assets. */
export const POSTER_W = 360;
export const POSTER_H = 504;

const cache = new Map<string, THREE.CanvasTexture>();
const backCache = new Map<string, THREE.CanvasTexture>();
let fam = '"Unbounded", system-ui, sans-serif';
let mono = '"JetBrains Mono", monospace';
let body = '"Inter", system-ui, sans-serif';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
function hashStr(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function cssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.body).getPropertyValue(name).trim();
  return v || fallback;
}

function hex(c: string, a = 1): string {
  const n = parseInt(c.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, amt = 0.09) {
  const r = rng(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 255 * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function motif(ctx: CanvasRenderingContext2D, f: Film, p: { a: string; b: string; c: string }) {
  const W = POSTER_W, H = POSTER_H;
  const R = rng(hashStr(f.id));
  ctx.save();
  switch (f.motif) {
    case 'dunes': {
      const sun = ctx.createRadialGradient(370, 230, 10, 370, 230, 150);
      sun.addColorStop(0, '#fff3d6'); sun.addColorStop(0.25, p.a); sun.addColorStop(0.6, hex(p.b, 0.55)); sun.addColorStop(1, hex(p.b, 0));
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
      ctx.beginPath(); ctx.arc(370, 230, 62, 0, 6.283); ctx.fillStyle = '#ffe9bd'; ctx.fill();
      for (let i = 0; i < 6; i++) {
        const y0 = 360 + i * 56;
        const g = ctx.createLinearGradient(0, y0 - 60, 0, y0 + 120);
        g.addColorStop(0, i % 2 ? p.b : p.a); g.addColorStop(1, '#1a0610');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, H);
        ctx.lineTo(0, y0);
        for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y0 - Math.sin(x * 0.012 + i * 1.7) * (34 - i * 3) - Math.sin(x * 0.03 + i) * 8);
        ctx.lineTo(W, H); ctx.closePath(); ctx.globalAlpha = 0.5 + i * 0.1; ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0b0206'; // lone figure
      ctx.beginPath(); ctx.ellipse(150, 470, 7, 7, 0, 0, 6.283); ctx.fill();
      ctx.fillRect(146, 477, 8, 30);
      break;
    }
    case 'rings': {
      const cx = W / 2, cy = 300;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const r = 14 + i * 20 + (i * i) * 0.9;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283);
        ctx.lineWidth = 2.2 - i * 0.1; ctx.strokeStyle = hex(i % 2 ? p.b : p.a, 0.9 - i * 0.055); ctx.stroke();
      }
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
      g.addColorStop(0, '#fff'); g.addColorStop(0.3, hex(p.a, 0.8)); g.addColorStop(1, hex(p.b, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      for (let y = 0; y < H; y += 5) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, y, W, 1); }
      break;
    }
    case 'orbs': {
      ctx.globalCompositeOperation = 'lighter';
      const mk = (x: number, y: number, r: number, c: string) => {
        const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
        g.addColorStop(0, hex(c, 0.95)); g.addColorStop(0.7, hex(c, 0.35)); g.addColorStop(1, hex(c, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      };
      mk(205, 290, 190, p.a); mk(315, 320, 190, p.b);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(205 + i * 110, 290 + i * 30, 120, 0, 6.283); ctx.stroke(); }
      break;
    }
    case 'floors': {
      const x0 = 120, w = W - 240;
      for (let i = 0; i < 8; i++) {
        const y = 70 + i * 62;
        const last = 8 - i === 7;
        ctx.fillStyle = last ? p.a : 'rgba(6,14,4,0.9)';
        ctx.fillRect(x0, y, w, 44);
        ctx.strokeStyle = hex(p.a, last ? 1 : 0.55); ctx.lineWidth = 2; ctx.strokeRect(x0, y, w, 44);
        ctx.fillStyle = last ? '#0b1a06' : hex(p.a, 0.85); ctx.font = `700 22px ${mono}`; ctx.textBaseline = 'middle';
        ctx.fillText(String(8 - i), x0 + 16, y + 23);
        ctx.fillRect(x0 + w - 70, y + 20, 52, 4);
      }
      const g = ctx.createLinearGradient(W / 2, 0, W / 2, H);
      g.addColorStop(0, hex(p.a, 0)); g.addColorStop(0.5, hex(p.a, 0.5)); g.addColorStop(1, hex(p.a, 0));
      ctx.fillStyle = g; ctx.fillRect(W / 2 - 3, 0, 6, H);
      break;
    }
    case 'road': {
      const hz = 360;
      const sun = ctx.createRadialGradient(W / 2, hz - 10, 5, W / 2, hz - 10, 200);
      sun.addColorStop(0, '#fff6dc'); sun.addColorStop(0.2, p.a); sun.addColorStop(0.7, hex(p.b, 0.35)); sun.addColorStop(1, hex(p.b, 0));
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0a1a3c'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, hz); ctx.lineTo(W, hz); ctx.lineTo(W, H); ctx.fill();
      ctx.fillStyle = '#12306a'; ctx.beginPath(); ctx.moveTo(0, hz); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, hz - 18 - Math.sin(x * 0.02) * 12); ctx.lineTo(W, hz); ctx.fill();
      const rg = ctx.createLinearGradient(0, hz, 0, H); rg.addColorStop(0, '#2a3f78'); rg.addColorStop(1, '#070d20');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(W / 2 - 6, hz); ctx.lineTo(W / 2 + 6, hz); ctx.lineTo(W + 40, H); ctx.lineTo(-40, H); ctx.fill();
      ctx.fillStyle = p.a;
      for (let i = 0; i < 7; i++) { const t = i / 7, y = hz + 10 + t * t * (H - hz); const ww = 2 + t * 14, hh = 6 + t * 40; ctx.fillRect(W / 2 - ww / 2, y, ww, hh); }
      // cyclist
      ctx.strokeStyle = '#050a18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(W / 2 - 22, 560, 14, 0, 6.283); ctx.arc(W / 2 + 22, 560, 14, 0, 6.283); ctx.stroke();
      break;
    }
    case 'letters': {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(W / 2, 300); ctx.rotate((-0.26 + i * 0.1) + (R() - 0.5) * 0.06);
        const w = 300 - i * 12, h = 200 - i * 8;
        const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        g.addColorStop(0, hex(p.a, 0.95 - i * 0.1)); g.addColorStop(1, hex(p.b, 0.9 - i * 0.1));
        ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
        ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(30,8,10,0.55)'; ctx.lineWidth = 1.6;
        for (let l = 0; l < 6; l++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 22, -h / 2 + 34 + l * 24); for (let x = 0; x < w - 44; x += 10) ctx.lineTo(-w / 2 + 22 + x, -h / 2 + 34 + l * 24 + Math.sin(x * 0.4 + l) * 3); ctx.stroke(); }
        ctx.restore();
      }
      ctx.fillStyle = '#fff'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.628, r = i % 2 ? 12 : 28; ctx.lineTo(380 + Math.cos(a) * r, 150 + Math.sin(a) * r); }
      ctx.fill();
      break;
    }
    case 'lamp': {
      ctx.fillStyle = hex('#05060f', 1); ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, 190, 5, W / 2, 190, 280);
      g.addColorStop(0, '#fff2cf'); g.addColorStop(0.12, p.a); g.addColorStop(0.5, hex(p.b, 0.35)); g.addColorStop(1, hex(p.b, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#05060f'; ctx.fillRect(W / 2 - 5, 190, 10, 400);
      for (let i = 0; i < 220; i++) { const x = R() * W, y = R() * H, l = 10 + R() * 30; ctx.strokeStyle = `rgba(190,220,255,${0.05 + R() * 0.25})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + l); ctx.stroke(); }
      ctx.fillStyle = hex(p.a, 0.22); ctx.beginPath(); ctx.ellipse(W / 2, 600, 170, 20, 0, 0, 6.283); ctx.fill();
      // figure looking back
      ctx.fillStyle = '#05060f'; ctx.beginPath(); ctx.ellipse(W / 2 + 90, 470, 13, 15, 0, 0, 6.283); ctx.fill(); ctx.fillRect(W / 2 + 80, 482, 20, 78);
      break;
    }
  }
  ctx.restore();
}

function drawPoster(f: Film): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = POSTER_W; cv.height = POSTER_H;
  const ctx = cv.getContext('2d')!;
  const p = genrePalettes[f.genre];
  const bg = ctx.createLinearGradient(0, 0, POSTER_W * 0.5, POSTER_H);
  bg.addColorStop(0, p.c); bg.addColorStop(1, '#05060f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  motif(ctx, f, p);
  // bottom scrim for type
  const sc = ctx.createLinearGradient(0, POSTER_H - 250, 0, POSTER_H);
  sc.addColorStop(0, 'rgba(5,6,15,0)'); sc.addColorStop(1, 'rgba(5,6,15,0.94)');
  ctx.fillStyle = sc; ctx.fillRect(0, POSTER_H - 250, POSTER_W, 250);
  grain(ctx, POSTER_W, POSTER_H, hashStr(f.id), 0.1);
  // type
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f4f1ff';
  ctx.font = `700 46px ${fam}`;
  const lines = wrap(ctx, f.title, POSTER_W - 76);
  const fs = lines.length > 2 ? 36 : lines.length > 1 ? 42 : 48;
  ctx.font = `700 ${fs}px ${fam}`;
  const lh = fs * 1.08;
  const y0 = POSTER_H - 74 - (lines.length - 1) * lh;
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
  lines.forEach((l, i) => ctx.fillText(l, 38, y0 + i * lh));
  ctx.shadowBlur = 0;
  ctx.font = `400 17px ${mono}`;
  ctx.fillStyle = p.a;
  ctx.fillText(`${f.genre.toUpperCase()} · ${f.language.toUpperCase()}`, 38, POSTER_H - 36);
  // top meta
  ctx.fillStyle = 'rgba(5,6,15,0.78)';
  ctx.beginPath(); ctx.roundRect(28, 28, 62, 34, 17); ctx.fill();
  ctx.fillStyle = p.a; ctx.font = `700 18px ${mono}`; ctx.fillText(pad2(f.number), 44, 51);
  ctx.fillStyle = 'rgba(5,6,15,0.78)';
  ctx.beginPath(); ctx.roundRect(POSTER_W - 124, 28, 96, 34, 17); ctx.fill();
  ctx.fillStyle = '#f4f1ff'; ctx.font = `400 16px ${mono}`; ctx.fillText(`${f.runtimeMin} min`, POSTER_W - 108, 51);
  // frame
  ctx.strokeStyle = hex(p.a, 0.35); ctx.lineWidth = 2; ctx.strokeRect(10, 10, POSTER_W - 20, POSTER_H - 20);
  return cv;
}

function drawBack(f: Film): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = POSTER_W; cv.height = POSTER_H;
  const ctx = cv.getContext('2d')!;
  const p = genrePalettes[f.genre];
  const bg = ctx.createLinearGradient(0, 0, POSTER_W, POSTER_H);
  bg.addColorStop(0, '#0a0c1d'); bg.addColorStop(1, hex(p.c, 1));
  ctx.fillStyle = bg; ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  const g = ctx.createRadialGradient(POSTER_W / 2, 120, 10, POSTER_W / 2, 120, 340);
  g.addColorStop(0, hex(p.a, 0.4)); g.addColorStop(1, hex(p.a, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  ctx.fillStyle = p.a; ctx.font = `400 18px ${mono}`; ctx.fillText(`${deck.detail.track.toUpperCase()} ${pad2(f.number)}`, 40, 70);
  ctx.fillStyle = '#f4f1ff'; ctx.font = `700 40px ${fam}`;
  const lines = wrap(ctx, f.title, POSTER_W - 80);
  lines.forEach((l, i) => ctx.fillText(l, 40, 130 + i * 48));
  let y = 130 + lines.length * 48 + 30;
  const rows: [string, string][] = [[deck.detail.genre, f.genre], [deck.detail.language, f.language], [deck.detail.runtime, `${f.runtimeMin} min`]];
  for (const [k, v] of rows) {
    ctx.fillStyle = 'rgba(185,190,218,0.95)'; ctx.font = `400 16px ${mono}`; ctx.fillText(k.toUpperCase(), 40, y);
    ctx.fillStyle = '#f4f1ff'; ctx.font = `600 28px ${body}`; ctx.fillText(v, 40, y + 34);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(40, y + 50); ctx.lineTo(POSTER_W - 40, y + 50); ctx.stroke();
    y += 84;
  }
  ctx.fillStyle = 'rgba(185,190,218,0.98)'; ctx.font = `400 19px ${body}`;
  wrap(ctx, discover.comingSoon, POSTER_W - 80).forEach((l, i) => ctx.fillText(l, 40, y + 20 + i * 28));
  ctx.strokeStyle = hex(p.a, 0.5); ctx.lineWidth = 2; ctx.strokeRect(10, 10, POSTER_W - 20, POSTER_H - 20);
  return cv;
}

function tex(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Draw every poster once. Resolves when fonts are ready and all textures exist. */
export async function preloadPosters(): Promise<void> {
  if (typeof document === 'undefined') return;
  fam = cssVar('--font-display', fam);
  mono = cssVar('--font-mono', mono);
  body = cssVar('--font-body', body);
  try {
    await Promise.all([document.fonts.load(`700 40px ${fam}`), document.fonts.load(`400 16px ${mono}`), document.fonts.load(`400 16px ${body}`)]);
  } catch { /* fall back to system fonts */ }
  for (const f of allFilms) {
    if (!cache.has(f.id)) cache.set(f.id, tex(drawPoster(f)));
  }
}

export function posterTexture(id: string): THREE.CanvasTexture {
  const t = cache.get(id);
  if (!t) {
    const f = allFilms.find((x) => x.id === id)!;
    const n = tex(drawPoster(f));
    cache.set(id, n);
    return n;
  }
  return t;
}
export function detailTexture(id: string): THREE.CanvasTexture {
  const t = backCache.get(id);
  if (!t) {
    const f = allFilms.find((x) => x.id === id)!;
    const n = tex(drawBack(f));
    backCache.set(id, n);
    return n;
  }
  return t;
}

/** Generic canvas-typography texture helper for 3D labels (tags, signs, medals…). */
export function labelTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, fonts: { display: string; mono: string; body: string }) => void, w = 512, h = 128): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, w, h, { display: fam, mono, body });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const fonts = () => ({ display: fam, mono, body });

const labelCache = new Map<string, THREE.CanvasTexture>();
/** Circular record label: the film's poster cropped into a disc with a spindle hole. */
export function labelDisc(id: string): THREE.CanvasTexture {
  const hit = labelCache.get(id);
  if (hit) return hit;
  const src = posterTexture(id).image as HTMLCanvasElement;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.save();
  c.beginPath(); c.arc(128, 128, 126, 0, Math.PI * 2); c.clip();
  const k = 256 / src.width;
  c.drawImage(src, 0, 128 - (src.height * k) / 2 + 20, 256, src.height * k);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4;
  c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2;
  c.beginPath(); c.arc(128, 128, 90, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#05060f'; c.beginPath(); c.arc(128, 128, 9, 0, Math.PI * 2); c.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  labelCache.set(id, t);
  return t;
}
