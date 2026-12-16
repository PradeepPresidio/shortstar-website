import { useSyncExternalStore } from 'react';

/** Tiny shared state between the HTML controls and the 3D set pieces (read per frame without re-rendering). */
export interface Player { index: number; needle: boolean; swap: number; open: string | null; take: number; clap: number; project: number; projecting: boolean; tape: 'play' | 'pause' | 'rew' | 'ff'; ff: number; loaded: number | null; ready: number }
let state: Player = { index: 0, needle: false, swap: 0, open: null, take: 1, clap: 0, project: 0, projecting: false, tape: 'play', ff: 1, loaded: null, ready: 0 };
const subs = new Set<() => void>();
export const player = () => state;
export function setPlayer(p: Partial<Player>) { state = { ...state, ...p }; subs.forEach((f) => f()); }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const usePlayer = () => useSyncExternalStore(sub, () => state, () => state);
