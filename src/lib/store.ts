import { useSyncExternalStore } from "react";
import type { Item } from "./api";

type Kind = "movie" | "tv";
export interface Saved { id: number; kind: Kind; title: string; poster: string | null; at: number }
export interface Progress extends Saved { season?: number; episode?: number; pct: number; seconds?: number; duration?: number }

export function progressKey(entry: Pick<Progress, "kind" | "id" | "season" | "episode">) {
  return entry.kind === "tv" ? `tv/${entry.id}/${entry.season ?? 1}/${entry.episode ?? 1}` : `movie/${entry.id}`;
}

export function watchPath(kind: Kind, id: number, season?: number, episode?: number) {
  return kind === "tv" && season && episode ? `/watch/tv/${id}/${season}/${episode}` : `/watch/${kind}/${id}`;
}

export function resumePath(entry: Progress) {
  const base = watchPath(entry.kind, entry.id, entry.season, entry.episode);
  const seconds = entry.seconds ?? 0;
  if (!isComplete(entry) && Number.isFinite(seconds) && seconds >= 1) return `${base}?start=${Math.floor(seconds)}`;
  return base;
}

function mk<T>(key: string, init: T) {
  const listeners = new Set<() => void>();
  function read(raw: string | null): T {
    if (!raw) return init;
    try { return (JSON.parse(raw) as T | null) ?? init; } catch { return init; }
  }
  let cache = init;
  try { cache = read(localStorage.getItem(key)); } catch { /* Storage can be disabled. */ }
  function notify() { listeners.forEach((listener) => listener()); }
  if (typeof window !== "undefined") window.addEventListener("storage", (event) => {
    if (event.storageArea !== window.localStorage || (event.key !== key && event.key !== null)) return;
    cache = read(event.newValue);
    notify();
  });
  const set = (value: T) => {
    cache = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Keep this session usable. */ }
    notify();
  };
  const use = () => useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => cache);
  return { use, get: () => cache, set };
}

export const watchlist = mk<Saved[]>("kf.watchlist", []);
export const history = mk<Progress[]>("kf.history", []);
export const prefs = mk<{ theme: "dark" | "light"; recent: string[]; autoplayNext?: boolean; hiddenContinue?: string[] }>("kf.prefs", { theme: "dark", recent: [] });

export const toSaved = (i: Item, kind: Kind): Saved => ({ id: i.id, kind, title: i.title || i.name || "", poster: i.poster_path ?? null, at: Date.now() });

export function toggleWatchlist(s: Saved) {
  const l = watchlist.get();
  watchlist.set(l.some((x) => x.id === s.id && x.kind === s.kind) ? l.filter((x) => !(x.id === s.id && x.kind === s.kind)) : [s, ...l]);
}
export function isComplete(entry: Progress) {
  return typeof entry.duration === "number" && entry.duration > 0 && entry.pct >= 98;
}

export function recordProgress(entry: Progress, preservePosition = false) {
  const current = history.get();
  const key = progressKey(entry);
  const prior = current.find((item) => progressKey(item) === key);
  const next = preservePosition && prior
    ? { ...entry, pct: prior.pct, seconds: prior.seconds, duration: prior.duration }
    : entry;
  history.set([{ ...next, at: Date.now() }, ...current.filter((item) => progressKey(item) !== key)].slice(0, 60));
}

export function removeHistory(entry: Progress) {
  const key = progressKey(entry);
  history.set(history.get().filter((item) => progressKey(item) !== key));
}
export function addRecent(q: string) {
  const p = prefs.get(); prefs.set({ ...p, recent: [q, ...p.recent.filter((r) => r !== q)].slice(0, 8) });
}
export function removeRecent(term: string) {
  const current = prefs.get();
  prefs.set({ ...current, recent: current.recent.filter((item) => item !== term) });
}
export const clearRecent = () => prefs.set({ ...prefs.get(), recent: [] });
export const setTheme = (theme: "dark" | "light") => prefs.set({ ...prefs.get(), theme });

export const setAutoplayNext = (enabled: boolean) => prefs.set({ ...prefs.get(), autoplayNext: enabled });


export function titleKey(entry: Pick<Saved, "kind" | "id">) {
  return `${entry.kind}/${entry.id}`;
}

export function setContinueWatching(entry: Pick<Saved, "kind" | "id">, visible: boolean) {
  const current = prefs.get();
  const hidden = current.hiddenContinue ?? [];
  const key = titleKey(entry);
  if (visible === !hidden.includes(key)) return;
  prefs.set({ ...current, hiddenContinue: visible ? hidden.filter((item) => item !== key) : [key, ...hidden].slice(0, 60) });
}
