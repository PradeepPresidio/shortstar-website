import type { Genre } from './site';

export interface Film {
  id: string;
  /** 1-based track number shown on the live site as 01..06 */
  number: number;
  title: string;
  genre: Genre;
  language: string;
  runtimeMin: number;
  /** alt text used on the live site for the poster */
  posterAlt: string;
  /** Generative poster motif (see scene/posters) */
  motif: 'dunes' | 'rings' | 'orbs' | 'floors' | 'road' | 'letters' | 'lamp';
}

/** The six films of "The discovery collection" – verbatim order and values. */
export const films: Film[] = [
  { id: 'sand-and-silence', number: 1, title: 'Sand & Silence', genre: 'Drama', language: 'Hindi', runtimeMin: 16, posterAlt: 'Sand & Silence concept poster', motif: 'dunes' },
  { id: 'echo', number: 2, title: 'Echo', genre: 'Sci-Fi', language: 'English', runtimeMin: 22, posterAlt: 'Echo concept poster', motif: 'rings' },
  { id: 'almost-us', number: 3, title: 'Almost Us', genre: 'Romance', language: 'French', runtimeMin: 14, posterAlt: 'Almost Us concept poster', motif: 'orbs' },
  { id: 'floor-seven', number: 4, title: 'Floor Seven', genre: 'Thriller', language: 'English', runtimeMin: 12, posterAlt: 'Floor Seven concept poster', motif: 'floors' },
  { id: 'the-long-way-home', number: 5, title: 'The Long Way Home', genre: 'Coming of Age', language: 'Portuguese', runtimeMin: 19, posterAlt: 'The Long Way Home concept poster', motif: 'road' },
  { id: 'letters-to-tomorrow', number: 6, title: 'Letters to Tomorrow', genre: 'Drama', language: 'English', runtimeMin: 24, posterAlt: 'Letters to Tomorrow concept poster', motif: 'letters' },
];

/** The hero spotlight film (not part of the six-film collection). */
export const spotlightFilm: Film = {
  id: 'the-last-light',
  number: 0,
  title: 'The Last Light',
  genre: 'Drama',
  language: 'English',
  runtimeMin: 18,
  posterAlt: 'A woman looks back on a rain-soaked city street at night',
  motif: 'lamp',
};

export const allFilms: Film[] = [spotlightFilm, ...films];

export function filmById(id: string): Film | undefined {
  return allFilms.find((f) => f.id === id);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Case-insensitive search by title, genre or language (matches the live site's search label). */
export function matchesQuery(f: Film, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [f.title, f.genre, f.language].some((v) => v.toLowerCase().includes(s));
}
