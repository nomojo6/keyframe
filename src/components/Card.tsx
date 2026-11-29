import RatingLink from "./RatingLink";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Item, img, kindOf, titleOf, yearOf } from "../lib/api";
import WatchProgress from "./WatchProgress";
import { Progress, toSaved, toggleWatchlist, watchlist } from "../lib/store";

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
  return (
    <div className="card">
      <Link to={to ?? `/title/${k}/${item.id}`}>
        <div className="poster">
          {poster}
          {progress && <span className="resume-overlay" aria-hidden="true"><span className="play-symbol" /></span>}
        </div>
        <div className="meta"><b>{titleOf(item)}</b><small>{[yearOf(item), progress?.season && progress.episode ? `S${progress.season}E${progress.episode}` : k === "tv" ? "TV" : "Movie"].filter(Boolean).join(" · ")}</small>{progress && <WatchProgress entry={progress} />}</div>
      </Link>
      <RatingLink className="score" kind={k} id={item.id} title={titleOf(item)} rating={item.vote_average} />
      <button className={`save ${saved ? "on" : ""}`} onClick={() => toggleWatchlist(toSaved(item, k))} aria-label={`Save ${titleOf(item)} to watchlist`} aria-pressed={saved}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 4h12v16l-6-4-6 4z" strokeLinejoin="round" />
        </svg>
      </button>
      {onDismiss && <button className="continue-dismiss" type="button" onClick={onDismiss}
        aria-label={`Hide ${titleOf(item)} from Continue Watching`}>Hide</button>}
    </div>
  );
}
