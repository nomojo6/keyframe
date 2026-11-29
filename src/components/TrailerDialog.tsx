import { keepCaptionsOff, silenceCaptions, youtubeEmbed } from "../lib/youtube";
import { useEffect, useId, useRef, useState } from "react";
import { loadPlayer, Player } from "./YouTubeHeroTrailer";
import { report } from "../lib/report";

/**
 * Trailer pop-up with Keyframe's own chrome. The YouTube frame is taller than the visible stage and the
 * extra is cropped, so YouTube's title bar and controls fall outside it; paused and not-started states are
 * covered by our own play button, and captions are kept off.
 */
export default function TrailerDialog({ video, onClose }: {
  video: { key: string; name: string }; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [state, setState] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [apiFailed, setApiFailed] = useState(false);
  const heading = useId();
  const playing = state === 1 || state === 3;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    let alive = true;
    let created: Player | undefined;
    let stop: (() => void) | undefined;
    loadPlayer().then((api) => {
      if (!alive) return;
      created = new api.Player(element, { events: {
        onReady: ({ target }) => { player.current = target; target.playVideo(); stop = keepCaptionsOff(target); },
        onApiChange: ({ target }) => silenceCaptions(target),
        onStateChange: ({ data }) => setState(data),
        onError: ({ data }) => { report("trailer-dialog-error", { videoId: video.key, code: data }); setApiFailed(true); },
        onAutoplayBlocked: () => setState(-1),
      } });
    }).catch(() => setApiFailed(true));
    return () => {
      alive = false;
      stop?.();
      try { player.current?.mute(); created?.pauseVideo(); } catch { /* the player may already be gone */ }
      player.current = null;
      created?.destroy();
    };
  }, []);

  function toggle() {
    const target = player.current;
    if (!target) return;
    if (playing) target.pauseVideo();
    else target.playVideo();
  }

  function toggleMute() {
    const target = player.current;
    if (!target) return;
    if (target.isMuted()) target.unMute();
    else target.mute();
    setMuted(target.isMuted());
  }

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void stage.current?.requestFullscreen?.().catch(() => {});
  }

  return <dialog className="trailer-dialog" ref={dialog} aria-labelledby={heading} onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="trailer-dialog-content">
      <header>
        <h2 id={heading}>{video.name}</h2>
        <div className="trailer-controls">
          {!apiFailed && <button className="btn ghost" onClick={toggleMute}>{muted ? "Unmute" : "Mute"}</button>}
          {!apiFailed && <button className="btn ghost" onClick={fullscreen}>Fullscreen</button>}
          <button className="btn ghost" autoFocus onClick={() => dialog.current?.close()}>Close trailer</button>
        </div>
      </header>
      <div className="trailer-stage" ref={stage}>
        <iframe ref={frame} className={apiFailed ? "is-interactive" : undefined}
          src={youtubeEmbed(video.key, {
            autoplay: "1", playsinline: "1", enablejsapi: "1", origin: window.location.origin,
            controls: "0", fs: "0", disablekb: "1", rel: "0", iv_load_policy: "3", modestbranding: "1",
          })}
          title={video.name} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin" />
        {!apiFailed && <button type="button" className={`trailer-cover${playing ? "" : " is-idle"}`} onClick={toggle}
          aria-label={playing ? "Pause trailer" : "Play trailer"}>
          {!playing && <span className="cover-play" aria-hidden="true"><span className="play-symbol" /></span>}
        </button>}
      </div>
      <a href={`https://www.youtube.com/watch?v=${video.key}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
    </div>
  </dialog>;
}
