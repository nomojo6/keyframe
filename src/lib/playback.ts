const frameXtvOrigin = "https://framextv.cc";

export function frameXtvSource(source: string | null, seconds?: number) {
  if (!source) return null;
  try {
    const url = new URL(source);
    if (url.origin !== frameXtvOrigin || !/^\/embed\/[1-9]\d*(?:\/[1-9]\d*\/[1-9]\d*)?\/?$/.test(url.pathname)) return null;
    if (seconds !== undefined && Number.isFinite(seconds) && seconds >= 0) {
      url.searchParams.delete("t");
      url.searchParams.set("start", String(Math.floor(seconds)));
    }
    return url;
  } catch {
    return null;
  }
}

export function playbackSample(data: unknown) {
  if (typeof data !== "object" || data === null) return null;
  const { event, currentTime, duration } = data as Record<string, unknown>;
  if (event !== "frameXTV:timeupdate" || typeof currentTime !== "number" || typeof duration !== "number" ||
      !Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0 || currentTime < 0) return null;
  const seconds = Math.min(currentTime, duration);
  return { seconds, duration, pct: Math.round(seconds / duration * 100) };
}

export function formatPosition(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const tail = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${tail}` : `${minutes}:${tail}`;
}


export function reachedPlaybackEnd(sample: NonNullable<ReturnType<typeof playbackSample>>) {
  return sample.duration >= 30 && sample.duration - sample.seconds <= 1;
}


export function formatRemaining(seconds: number) {
  const minutes = Math.ceil(Math.max(0, seconds) / 60);
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m left` : `${hours}h left`;
}
