import { useEffect, useRef, useState } from "react";

export default function HeroTrailer({ src, enabled, onComplete, onPlaying, muted = true }: {
  src?: string | null;
  enabled: boolean;
  muted?: boolean;
  onComplete?: () => void;
  onPlaying?: (playing: boolean) => void;
}) {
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
    if (!enabled) return;
    if (!src) {
      if (!onComplete) return;
      const fallback = window.setTimeout(onComplete, 8000);
      return () => clearTimeout(fallback);
    }
    const delay = window.setTimeout(() => setStarted(true), 2500);
    return () => clearTimeout(delay);
  }, [src, enabled, onComplete]);

  useEffect(() => {
    const element = video.current;
    if (!enabled || !started || !src || !element) return;
    let finished = false;

    function finish() {
      if (finished || !element) return;
      finished = true;
      clearTimeout(watchdog);
      setVisible(false);
      element.pause();
      setStarted(false);
      onComplete?.();
    }

    function disableTracks() {
      if (!element) return;
      for (const track of Array.from(element.textTracks)) {
        if (track.mode !== "disabled") track.mode = "disabled";
      }
    }

    const watchdog = window.setTimeout(finish, 8000);
    function reveal() {
      if (finished) return;
      clearTimeout(watchdog);
      setVisible(true);
    }

    element.textTracks.addEventListener("addtrack", disableTracks);
    element.textTracks.addEventListener("change", disableTracks);
    element.addEventListener("loadedmetadata", disableTracks);
    element.addEventListener("playing", reveal);
    element.addEventListener("ended", finish);
    element.addEventListener("error", finish);
    disableTracks();
    element.muted = muteSetting.current;
    element.play().catch(finish);

    return () => {
      finished = true;
      clearTimeout(watchdog);
      element.pause();
      element.textTracks.removeEventListener("addtrack", disableTracks);
      element.textTracks.removeEventListener("change", disableTracks);
      element.removeEventListener("loadedmetadata", disableTracks);
      element.removeEventListener("playing", reveal);
      element.removeEventListener("ended", finish);
      element.removeEventListener("error", finish);
    };
  }, [src, enabled, started, onComplete]);

  return (
    <div className={`hero-trailer${visible ? " is-playing" : ""}`} aria-hidden="true">
      {enabled && started && src && <video ref={video} src={src} muted={muted} playsInline disablePictureInPicture disableRemotePlayback tabIndex={-1} />}
    </div>
  );
}
