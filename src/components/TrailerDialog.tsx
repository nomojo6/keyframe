import { youtubeEmbed } from "../lib/youtube";
import { useEffect, useId, useRef } from "react";

export default function TrailerDialog({ video, onClose }: {
  video: { key: string; name: string }; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return <dialog className="trailer-dialog" ref={dialog} aria-labelledby={heading} onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="trailer-dialog-content">
      <header>
        <h2 id={heading}>{video.name}</h2>
        <button className="btn ghost" autoFocus onClick={() => dialog.current?.close()}>Close trailer</button>
      </header>
      <div className="player">
        <iframe src={youtubeEmbed(video.key, { autoplay: "1", playsinline: "1" })}
          title={video.name} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin" />
      </div>
      <a href={`https://www.youtube.com/watch?v=${video.key}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
    </div>
  </dialog>;
}
