import Rating from "./Rating";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Item, img, kindOf, titleOf, yearOf } from "../lib/api";
import { isComplete, Progress, toSaved, toggleWatchlist, watchlist } from "../lib/store";
import { formatRemaining } from "../lib/playback";
import NewTag from "./NewTag";

export default function Card({ item, kind, to, progress, onDismiss }: { item: Item; kind?: "movie" | "tv"; to?: string; progress?: Progress; onDismiss?: () => void }) {
  const list = watchlist.use();
  const [loadedImage, setLoadedImage] = useState("");
  const [failedImage, setFailedImage] = useState("");
  const source = img(item.media_type === "person" ? item.profile_path : item.poster_path);
  const showImage = source && source !== failedImage;
  const label = titleOf(item);
  const poster = showImage ? <>
    {loadedImage !== source && <span className="poster-loading sk" aria-hidden="true" />}
    <img className={loadedImage === source ? "poster-fade ready" : "poster-fade"}
      loading="lazy" decoding="async" src={source} alt=""
      onLoad={() => setLoadedImage(source)} onError={() => setFailedImage(source)} />
  </> : <span aria-hidden="true">{label}</span>;
  if (item.media_type === "person") {
    return (
      <Link className="card" to={`/person/${item.id}`}>
        <div className="poster">{poster}</div>
        <div className="meta"><b>{item.name}</b><small>{item.known_for_department}</small></div>
      </Link>
    );
  }
  const k = kindOf(item, kind);
  const saved = list.some((x) => x.id === item.id && x.kind === k);
  if (progress) {
    const remaining = progress.duration && progress.seconds !== undefined && !isComplete(progress) ? formatRemaining(progress.duration - progress.seconds) : null;
    const episode = progress.season && progress.episode ? `S${progress.season} · E${progress.episode}` : null;
    return (
      <div className="card resume-card">
        <Link to={to ?? `/title/${k}/${item.id}`} className="resume-link">
          <div className="resume-art">
            {source && <img className="resume-backdrop" src={source} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
            {source && <img className="resume-poster" src={source} alt="" loading="lazy" decoding="async" />}
            <span className="resume-play" aria-hidden="true"><span className="play-symbol" /></span>
            {episode && <span className="resume-episode">{episode}</span>}
            <progress className="resume-bar" max={100} value={progress.pct} aria-label="Playback progress" aria-valuetext={`${progress.pct}% watched`} />
          </div>
          <div className="meta"><b>{titleOf(item)}</b>{remaining && <small>{remaining}</small>}</div>
        </Link>
        {onDismiss && <button className="continue-dismiss" type="button" onClick={onDismiss}
          aria-label={`Hide ${titleOf(item)} from Continue Watching`}>Hide</button>}
      </div>
    );
  }
  return (
    <div className="card">
      <div className="card-art">
        <Link to={to ?? `/title/${k}/${item.id}`} className="card-poster-link" tabIndex={-1} aria-hidden="true">
          <div className="poster">
            {poster}
          </div>
        </Link>
        <div className="card-badges">
          <Rating className="score" title={titleOf(item)} rating={item.vote_average} />
        </div>
        <NewTag className="poster-new" date={item.release_date || item.first_air_date} />
        <button className={`save ${saved ? "on" : ""}`} onClick={() => toggleWatchlist(toSaved(item, k))} aria-label={`Save ${titleOf(item)} to watchlist`} aria-pressed={saved}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M6 4h12v16l-6-4-6 4z" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <Link to={to ?? `/title/${k}/${item.id}`} className="card-meta-link">
        <div className="meta"><b>{titleOf(item)}</b><small>{[yearOf(item), k === "tv" ? "TV" : "Movie"].filter(Boolean).join(" · ")}</small></div>
      </Link>
      {onDismiss && <button className="continue-dismiss" type="button" onClick={onDismiss}
        aria-label={`Hide ${titleOf(item)} from Continue Watching`}>Hide</button>}
    </div>
  );
}
