import { useCallback, useEffect, useState } from "react";
import { get, img } from "./api";

type Kind = "movie" | "tv";
// undefined = not looked up yet, null = this title has no logo.
const paths = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null | undefined>>();
const preloaded = new Set<string>();
const keyOf = (kind: Kind, id: number) => `${kind}/${id}`;

function preload(path: string) {
  const source = img(path, "w500");
  if (preloaded.has(source)) return;
  preloaded.add(source);
  const image = new Image();
  image.decoding = "async";
  image.src = source;
}

export const cachedLogo = (kind: Kind, id: number) => paths.get(keyOf(kind, id));

/** Remember a logo the server already sent with a list, and start downloading the image. */
export function seedLogo(kind: Kind, id: number, path: string | null) {
  paths.set(keyOf(kind, id), path);
  if (path) preload(path);
}

/** Look a logo up once (shared by every caller) and start downloading its image. */
export function loadLogo(kind: Kind, id: number) {
  const key = keyOf(kind, id);
  if (paths.has(key)) return Promise.resolve(paths.get(key));
  let request = pending.get(key);
  if (!request) {
    request = get<{ path: string | null }>(`/title-logo/${kind}/${id}`)
      .then(({ path }) => { seedLogo(kind, id, path ?? null); return path ?? null; })
      .catch(() => undefined)
      .finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return request;
}

/**
 * Logo state for a title. `pending` stays true until we know whether there is a logo and it has drawn,
 * so the plain-text title is only shown when the title really has no logo.
 */
export function useTitleLogo(kind: Kind, id: number) {
  const [path, setPath] = useState<string | null | undefined>(() => cachedLogo(kind, id));
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    let live = true;
    setState("loading");
    const known = cachedLogo(kind, id);
    setPath(known);
    if (known === undefined) {
      void loadLogo(kind, id).then((found) => { if (live) setPath(found === undefined ? null : found); });
    }
    return () => { live = false; };
  }, [kind, id]);
  const source = path ? img(path, "w500") : "";
  const imageRef = useCallback((element: HTMLImageElement | null) => {
    if (element?.complete && element.naturalWidth > 0) setState("ready");
  }, []);
  return {
    source,
    showLogo: !!source && state === "ready",
    pending: path === undefined || (!!source && state === "loading"),
    imageRef,
    onLoad: () => setState("ready"),
    onError: () => setState("failed"),
  };
}
