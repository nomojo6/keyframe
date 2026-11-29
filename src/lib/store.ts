import { useSyncExternalStore } from "react";
import type { Item } from "./api";

type Kind = "movie" | "tv";
export interface Saved { id: number; kind: Kind; title: string; poster: string | null; at: number }
export interface Progress extends Saved { season?: number; episode?: number; pct: number }

export function resumePath(entry: Progress) {
  const query = new URLSearchParams({ play: "1" });
  if (entry.kind === "tv" && entry.season && entry.episode) {
    query.set("season", String(entry.season));
    query.set("episode", String(entry.episode));
  }
  return `/title/${entry.kind}/${entry.id}?${query}`;
}

function mk<T>(key: string, init: T) {
  const listeners = new Set<() => void>();
  let cache: T = init;
  try { cache = JSON.parse(localStorage.getItem(key) || "") as T; } catch { /* default */ }
  const set = (v: T) => { cache = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } listeners.forEach((l) => l()); };
  const use = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => cache);
  return { use, get: () => cache, set };
}

export const watchlist = mk<Saved[]>("kf.watchlist", []);
export const history = mk<Progress[]>("kf.history", []);
export const prefs = mk<{ theme: "dark" | "light"; recent: string[] }>("kf.prefs", { theme: "dark", recent: [] });

export const toSaved = (i: Item, kind: Kind): Saved => ({ id: i.id, kind, title: i.title || i.name || "", poster: i.poster_path ?? null, at: Date.now() });

export function toggleWatchlist(s: Saved) {
  const l = watchlist.get();
  watchlist.set(l.some((x) => x.id === s.id && x.kind === s.kind) ? l.filter((x) => !(x.id === s.id && x.kind === s.kind)) : [s, ...l]);
}
export function recordProgress(p: Progress) {
  history.set([p, ...history.get().filter((x) => !(x.id === p.id && x.kind === p.kind))].slice(0, 60));
}
export function removeHistory(id: number, kind: Kind) { history.set(history.get().filter((x) => !(x.id === id && x.kind === kind))); }
export function addRecent(q: string) {
  const p = prefs.get(); prefs.set({ ...p, recent: [q, ...p.recent.filter((r) => r !== q)].slice(0, 8) });
}
export const clearRecent = () => prefs.set({ ...prefs.get(), recent: [] });
export const setTheme = (theme: "dark" | "light") => prefs.set({ ...prefs.get(), theme });
