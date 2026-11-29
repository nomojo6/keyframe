import { useEffect, useState } from "react";
import { img, Item, titleOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { LoadingState, PosterSkeletons } from "../components/Skeleton";
import TrailerDialog from "../components/TrailerDialog";

interface TrailerItem extends Item {
  media_type: "movie" | "tv";
  video: { key: string; name: string };
}

export default function Trailers() {
  const { data, loading, error, retry } = useFetch<{ items: TrailerItem[] }>("/trailer-feed");
  const [open, setOpen] = useState<TrailerItem | null>(null);
  const items = data?.items ?? [];

  useEffect(() => {
    const previous = document.title;
    document.title = "Trailers · Keyframe";
    return () => { document.title = previous; };
  }, []);

  return <div className="page catalogue-page">
    <h1>Trailers</h1>
    <p className="sub">Latest trailers for trending movies and shows.</p>
    {loading && <LoadingState label="Loading trailers"><PosterSkeletons /></LoadingState>}
    {error && <div className="empty" role="status"><p>The trailer feed is temporarily unavailable.</p><button className="btn ghost" onClick={retry}>Try again</button></div>}
    {!loading && !error && !items.length && <p className="empty">No trailers are available right now.</p>}
    {!!items.length && <div className="grid">{items.map((item) => (
      <button type="button" key={`${item.media_type}/${item.id}`} className="trailer-tile" onClick={() => setOpen(item)}
        aria-label={`Play ${titleOf(item)} trailer: ${item.video.name}`}>
        <div className="poster">
          {item.poster_path ? <img src={img(item.poster_path, "w342")} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">{titleOf(item)}</span>}
          <span className="resume-overlay" aria-hidden="true"><span className="play-symbol" /></span>
        </div>
        <span className="meta"><b>{titleOf(item)}</b><small>{item.video.name}</small></span>
      </button>
    ))}</div>}
    {open && <TrailerDialog video={open.video} onClose={() => setOpen(null)} />}
  </div>;
}
