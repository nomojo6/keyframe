import { VideoSkeleton } from "./Skeleton";
import { youtubeEmbed } from "../lib/youtube";
import { useEffect, useRef, useState } from "react";
import { useFetch } from "../lib/useFetch";
import { formatPosition, frameXtvSource, playbackSample, reachedPlaybackEnd } from "../lib/playback";
import { Progress, recordProgress, setContinueWatching } from "../lib/store";

export default function Player({ kind, id, trailer, entry, start = 0, onPlaybackEnd, onRestart, restartSignal = 0, externalRestart = false }: {
  kind: "movie" | "tv"; id: number; trailer?: string; entry: Progress; start?: number; onPlaybackEnd?: () => void; onRestart?: () => void;
  /** Bump this number to restart from the beginning (used when the page owns the Restart button). */
  restartSignal?: number; externalRestart?: boolean;
}) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const endCallback = useRef(onPlaybackEnd);
  endCallback.current = onPlaybackEnd;
  const [restart, setRestart] = useState(0);
  useEffect(() => { if (restartSignal) setRestart((current) => current + 1); }, [restartSignal]);
  const episodePath = kind === "tv" ? `/${entry.season}/${entry.episode}` : "";
  const { data, loading, error, retry } = useFetch<{ url: string | null }>(`/play/${kind}/${id}${episodePath}`);
  const offset = restart ? 0 : start;
  const source = data?.url ?? null;
  const frameXtv = frameXtvSource(source, restart || offset > 0 ? offset : undefined);
  const origin = frameXtv?.origin;
  const src = frameXtv?.href || source || (trailer ? youtubeEmbed(trailer) : null);

  useEffect(() => {
    if (!source) return;
    setContinueWatching(entryRef.current, true);
    recordProgress(entryRef.current, !restart);
    if (!origin) return;

    const frameWindow = iframe.current?.contentWindow;
    let pending: ReturnType<typeof playbackSample> = null;
    let persistedAt = 0;
    let persistedPercent = 0;
    let ended = false;
    let captionsInitialized = false;

    function persist() {
      if (!pending) return;
      recordProgress({ ...entryRef.current, ...pending });
      persistedAt = Date.now();
      persistedPercent = pending.pct;
      pending = null;
    }

    function receive(event: MessageEvent) {
      if (event.origin !== origin || !frameWindow || event.source !== frameWindow) return;
      const sample = playbackSample(event.data);
      if (!sample) return;
      if (!captionsInitialized) {
        captionsInitialized = true;
        frameWindow.postMessage({ action: "setSubtitle", index: -1 }, event.origin);
      }
      pending = sample;
      if (Date.now() - persistedAt >= 5000 || (sample.pct >= 98 && persistedPercent < 98)) persist();
      if (!ended && reachedPlaybackEnd(sample)) {
        ended = true;
        persist();
        endCallback.current?.();
      }
    }

    window.addEventListener("message", receive);
    window.addEventListener("pagehide", persist);
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("pagehide", persist);
      persist();
    };
  }, [source, origin, restart]);

  if (loading) return <VideoSkeleton label="Loading player" />;
  if (!src && !error) return <p className="empty">No playable source is configured for this title.</p>;
  const isTrailer = !source && !!trailer;
  return <>
    {error && <p role="status">The playback service is temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {src && <div className="player">
      <iframe key={restart} ref={iframe} src={src} title={isTrailer ? "YouTube trailer" : "Player"}
        allow="autoplay; fullscreen; picture-in-picture" allowFullScreen
        referrerPolicy={isTrailer ? "strict-origin-when-cross-origin" : "no-referrer"} />
    </div>}
    {(frameXtv || trailer) && <div className="player-tools">
      {frameXtv && <>
        {offset > 0 && <span className="sub">Resume point {formatPosition(offset)}</span>}
        {!externalRestart && <button className="btn ghost" onClick={() => { onRestart?.(); setRestart((current) => current + 1); }}>Restart from beginning</button>}
      </>}
      {trailer && <a className="youtube-link" href={`https://www.youtube.com/watch?v=${trailer}`} target="_blank" rel="noopener noreferrer">Watch trailer on YouTube</a>}
    </div>}
  </>;
}
