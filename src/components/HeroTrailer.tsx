import { useEffect, useRef, useState } from "react";

export default function HeroTrailer({ src, enabled, onComplete, onPlaying, onProgress, onFail, muted = true }: {
  src?: string | null;
  enabled: boolean;
  muted?: boolean;
  onComplete?: () => void;
  onPlaying?: (playing: boolean) => void;
  onProgress?: (fraction: number) => void;
  onFail?: () => void;
}) {
  const progressCallback = useRef(onProgress);
  progressCallback.current = onProgress;
  const failCallback = useRef(onFail);
  failCallback.current = onFail;
  const video = useRef<HTMLVideoElement>(null);
  const muteSetting = useRef(muted);
  useEffect(() => {
    muteSetting.current = muted;
    if (video.current) video.current.muted = muted;
  }, [muted]);
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    onPlaying?.(visible);
    return () => onPlaying?.(false);
  }, [visible, onPlaying]);

  useEffect(() => {
    setStarted(false);
    setVisible(false);
    if (!enabled || !src) return;
    const delay = window.setTimeout(() => setStarted(true), 500);
    return () => clearTimeout(delay);
  }, [src, enabled, onComplete]);

  useEffect(() => {
    const element = video.current;
    if (!enabled || !started || !src || !element) return;
    let finished = false;

    /** Only a video that really ended completes; a failure just goes quiet and the page decides how long to stay. */
    function finish(ended = false) {
      if (finished || !element) return;
      finished = true;
      clearTimeout(watchdog);
      setVisible(false);
      element.pause();
      setStarted(false);
      if (ended) onComplete?.();
      else failCallback.current?.();
    }
    const ended = () => finish(true);
    const failed = () => finish(false);

    function disableTracks() {
      if (!element) return;
      for (const track of Array.from(element.textTracks)) {
        if (track.mode !== "disabled") track.mode = "disabled";
      }
    }

    const watchdog = window.setTimeout(failed, 8000);
    function reveal() {
      if (finished) return;
      clearTimeout(watchdog);
      setVisible(true);
    }

    element.textTracks.addEventListener("addtrack", disableTracks);
    element.textTracks.addEventListener("change", disableTracks);
    element.addEventListener("loadedmetadata", disableTracks);
    const progress = () => { if (element.duration > 0) progressCallback.current?.(Math.min(1, element.currentTime / element.duration)); };
    element.addEventListener("timeupdate", progress);
    element.addEventListener("playing", reveal);
    element.addEventListener("ended", ended);
    element.addEventListener("error", failed);
    disableTracks();
    element.muted = muteSetting.current;
    element.play().catch(failed);

    return () => {
      finished = true;
      clearTimeout(watchdog);
      element.pause();
      element.textTracks.removeEventListener("addtrack", disableTracks);
      element.textTracks.removeEventListener("change", disableTracks);
      element.removeEventListener("loadedmetadata", disableTracks);
      element.removeEventListener("timeupdate", progress);
      element.removeEventListener("playing", reveal);
      element.removeEventListener("ended", ended);
      element.removeEventListener("error", failed);
    };
  }, [src, enabled, started, onComplete]);

  return (
    <div className={`hero-trailer${visible ? " is-playing" : ""}`} aria-hidden="true">
      {enabled && started && src && <video ref={video} src={src} muted={muted} playsInline disablePictureInPicture disableRemotePlayback tabIndex={-1} />}
    </div>
  );
}
