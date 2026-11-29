import { Link } from "react-router-dom";
import { Item, img, kindOf, titleOf, yearOf } from "../lib/api";
import { toSaved, toggleWatchlist, watchlist } from "../lib/store";

export default function Card({ item, kind, to }: { item: Item; kind?: "movie" | "tv"; to?: string }) {
  const list = watchlist.use();
  if (item.media_type === "person") {
    return (
      <Link className="card" to={`/person/${item.id}`}>
        <div className="poster">{item.profile_path ? <img loading="lazy" src={img(item.profile_path)} alt="" /> : <span>👤</span>}</div>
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
          {item.poster_path ? <img loading="lazy" src={img(item.poster_path)} alt={titleOf(item)} /> : <span>{titleOf(item)}</span>}
          {!!item.vote_average && <em className="score">★ {item.vote_average.toFixed(1)}</em>}
        </div>
        <div className="meta"><b>{titleOf(item)}</b><small>{yearOf(item)} · {k === "tv" ? "TV" : "Movie"}</small></div>
      </Link>
      <button className={`save ${saved ? "on" : ""}`} onClick={() => toggleWatchlist(toSaved(item, k))} aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 4h12v16l-6-4-6 4z" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
