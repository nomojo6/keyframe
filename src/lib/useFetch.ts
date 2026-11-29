import { useCallback, useEffect, useState } from "react";
import { ApiError, get } from "./api";

export function useFetch<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ path: string; attempt: number; data?: T; error?: string; status?: number }>();
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (!path) return;
    let live = true;
    get<T>(path).then(
      (data) => { if (live) setResult({ path, attempt, data }); },
      (error: Error) => { if (live) setResult({ path, attempt, error: error.message, status: error instanceof ApiError ? error.status : undefined }); },
    );
    return () => { live = false; };
  }, [path, attempt]);

  if (!path) return { loading: false, retry };
  if (result?.path !== path || result.attempt !== attempt) return { loading: true, retry };
  return { data: result.data, error: result.error, status: result.status, loading: false, retry };
}
