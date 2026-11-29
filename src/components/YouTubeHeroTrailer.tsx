import { keepCaptionsOff, silenceCaptions, youtubeEmbed } from "../lib/youtube";
import { report } from "../lib/report";
import { useEffect, useRef, useState } from "react";

export interface TitleVideos {
  videos?: { results: { key: string; site: string; type: string; official?: boolean }[] };
}

export function findTrailer(title?: TitleVideos) {
  const trailers = title?.videos?.results.filter(
    (video) => video.site === "YouTube" && video.type === "Trailer" && /^[\w-]{11}$/.test(video.key),
  );
  return (trailers?.find((video) => video.official) ?? trailers?.[0])?.key;
}

export interface Player {
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  playVideo(): void;
  pauseVideo(): void;
  stopVideo?(): void;
  unloadModule?(module: string): void;
  getCurrentTime(): number;
  getDuration?(): number;
  destroy(): void;
}

interface YouTubeAPI {
  Player: new (iframe: HTMLIFrameElement, options: { events: {
    onReady: (event: { target: Player }) => void;
    onStateChange: (event: { data: number; target: Player }) => void;
    onError: (event: { data?: number }) => void;
    onAutoplayBlocked: () => void;
    onApiChange?: (event: { target: Player }) => void;
  } }) => Player;
}

let loading: Promise<YouTubeAPI> | undefined;
/** Seconds the trailer waits after the page settles, and seconds of playback before it is revealed.
 *  YouTube's own startup overlay is cropped and covered and captions are forced off, so both stay short. */
const startDelay = 500;
const artworkPlaybackLead = 2;

export function loadPlayer() {
  const browser = window as Window & { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void };
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  if (loading) return loading;

  loading = new Promise<YouTubeAPI>((resolve, reject) => {
    const script = document.createElement("script");
    const previous = browser.onYouTubeIframeAPIReady;
    const cleanup = () => {
      clearTimeout(timeout);
      browser.onYouTubeIframeAPIReady = previous;
    };
    const fail = () => {
      cleanup();
      script.remove();
      loading = undefined;
      reject(new Error("YouTube player unavailable"));
    };
    const timeout = window.setTimeout(fail, 7500);
    browser.onYouTubeIframeAPIReady = () => {
      if (browser.YT?.Player) {
        cleanup();
        resolve(browser.YT);
      } else fail();
      previous?.();
    };
    script.onerror = fail;
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.head.append(script);
  });
  return loading;
}

export default function YouTubeHeroTrailer({ videoId, onComplete, onPlaying, onProgress, onFail, muted = true }: { videoId: string; onComplete?: () => void; onPlaying?: (playing: boolean) => void; onProgress?: (fraction: number) => void; onFail?: () => void; muted?: boolean }) {
  const progressCallback = useRef(onProgress);
  progressCallback.current = onProgress;
  const failCallback = useRef(onFail);
  failCallback.current = onFail;
  const readyPlayer = useRef<Player | null>(null);
  const revealed = useRef(false);
  const muteSetting = useRef(muted);
  useEffect(() => {
    muteSetting.current = muted;
    if (muted || !revealed.current) readyPlayer.current?.mute();
    else readyPlayer.current?.unMute();
  }, [muted]);
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    onPlaying?.(visible);
    return () => onPlaying?.(false);
  }, [visible, onPlaying]);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    setVisible(false);
    let active = true;
    let player: Player | undefined;
    let watchdog: number | undefined;
    let revealTimer: number | undefined;
    let stopCaptions: (() => void) | undefined;
    let progressTimer: number | undefined;
    /** Silence and stop the video before its frame is removed, so no audio can outlive the page. */
    function quiet() {
      try { player?.mute(); player?.stopVideo?.(); } catch { /* the player may already be gone */ }
    }
    window.addEventListener("pagehide", quiet);

    function hide() {
      window.clearInterval(revealTimer);
      revealed.current = false;
      readyPlayer.current?.mute();
      setVisible(false);
    }

    /** Only a trailer that really ended completes; a failure (blocked autoplay, error, timeout) just goes quiet. */
    function finish(ended = false) {
      if (!active) return;
      active = false;
      clearTimeout(watchdog);
      stopCaptions?.();
      window.clearInterval(progressTimer);
      hide();
      readyPlayer.current = null;
      quiet();
      player?.destroy();
      container?.replaceChildren();
      if (ended) onComplete?.();
      else failCallback.current?.();
    }
    const failed = (reason = "unknown") => { report("trailer-failed", { videoId, reason }); finish(false); };

    const delay = window.setTimeout(() => {
      watchdog = window.setTimeout(() => failed("no-start"), 10000);
      loadPlayer().then((api) => {
        if (!active) return;
        const iframe = document.createElement("iframe");
        const options = {
          enablejsapi: "1", origin: window.location.origin, controls: "0",
          playsinline: "1", disablekb: "1", rel: "0", fs: "0",
        };
        iframe.src = youtubeEmbed(videoId, options);
        iframe.title = "Background trailer";
        iframe.tabIndex = -1;
        iframe.setAttribute("inert", "");
        iframe.allow = "autoplay; encrypted-media";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        container.append(iframe);
        player = new api.Player(iframe, { events: {
          onReady: ({ target }) => {
            if (!active) return;
            readyPlayer.current = target;
            target.mute();
            target.playVideo();
            stopCaptions?.();
            stopCaptions = keepCaptionsOff(target);
          },
          onApiChange: ({ target }) => silenceCaptions(target),
          onStateChange: ({ data, target }) => {
            if (!active) return;
            window.clearInterval(progressTimer);
            if (data === 1) {
              progressTimer = window.setInterval(() => {
                const total = target.getDuration?.() ?? 0;
                if (total > 0) progressCallback.current?.(Math.min(1, target.getCurrentTime() / total));
              }, 250);
            }
            if (data === 1 && !revealed.current) {
              clearTimeout(watchdog);
              window.clearInterval(revealTimer);
              const startedAt = target.getCurrentTime() || 0;
              revealTimer = window.setInterval(() => {
                if (target.getCurrentTime() - startedAt < artworkPlaybackLead) return;
                window.clearInterval(revealTimer);
                clearTimeout(watchdog);
                revealed.current = true;
                if (!muteSetting.current) target.unMute();
                setVisible(true);
              }, 200);
              watchdog = window.setTimeout(() => failed("stalled"), 15000);
            }
            if (data === 2 || data === 3) {
              hide();
              clearTimeout(watchdog);
              watchdog = window.setTimeout(() => failed("stalled"), 15000);
            }
            if (data === 0) finish(true);
          },
          onError: (event: { data?: number }) => failed(`player-error-${event?.data ?? "?"}`),
          onAutoplayBlocked: () => failed("autoplay-blocked"),
        } });
      }).catch(() => failed("api-load"));
    }, startDelay);

    return () => {
      clearTimeout(delay);
      clearTimeout(watchdog);
      window.clearInterval(revealTimer);
      window.clearInterval(progressTimer);
      stopCaptions?.();
      window.removeEventListener("pagehide", quiet);
      revealed.current = false;
      readyPlayer.current = null;
      if (active) { quiet(); player?.destroy(); }
      active = false;
      container.replaceChildren();
    };
  }, [videoId, onComplete]);

  return <div className={`hero-trailer${visible ? " is-playing" : ""}`} ref={host} aria-hidden="true" />;
}
