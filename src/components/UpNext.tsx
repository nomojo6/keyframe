import { useEffect, useState } from "react";
import { img } from "../lib/api";

const countdownSeconds = 10;

export default function UpNext({ title, season, episode, still, autoplay, visible, onPlay, onCancel }: {
  title: string; season: number; episode: number; still?: string | null;
  autoplay: boolean; visible: boolean; onPlay: () => void; onCancel: () => void;
}) {
  const [remaining, setRemaining] = useState(countdownSeconds);

  useEffect(() => {
    if (!autoplay || !visible || document.hidden) return;
    if (remaining === 0) {
      onPlay();
      return;
    }
    const timer = window.setTimeout(() => setRemaining((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [autoplay, visible, remaining, onPlay]);

  return <section className="up-next" aria-label="Up next">
    {still && <img src={img(still, "w300")} alt="" />}
    <div className="up-next-content">
      <h2>Up next</h2>
      <p><strong>{title}</strong><span className="sub"> · S{season} E{episode}</span></p>
      <p className="sub">
        {autoplay ? (visible ? `Starts in ${remaining}s` : "Countdown paused") : "Autoplay is off"}
      </p>
      {autoplay && <progress value={countdownSeconds - remaining} max={countdownSeconds} aria-label="Autoplay countdown" />}
    </div>
    <div className="title-actions">
      <button className="btn ghost" onClick={onCancel}>Cancel</button>
      <button className="btn play" onClick={onPlay}><span className="play-symbol" aria-hidden="true" />Play now</button>
    </div>
  </section>;
}
