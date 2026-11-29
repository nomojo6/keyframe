import { useSyncExternalStore } from "react";

function subscribe(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

export function usePageVisible() {
  return useSyncExternalStore(subscribe, () => !document.hidden);
}

export function prefersQuietPreviews() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData === true;
}
