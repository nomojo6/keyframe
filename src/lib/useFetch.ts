import { useEffect, useState } from "react";
import { get } from "./api";

export function useFetch<T>(path: string | null) {
  const [state, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!path });
  useEffect(() => {
    if (!path) return;
    let live = true;
    set((s) => ({ ...s, loading: true, error: undefined }));
    get<T>(path).then((data) => live && set({ data, loading: false })).catch((e: Error) => live && set({ error: e.message, loading: false }));
    return () => { live = false; };
  }, [path]);
  return state;
}
