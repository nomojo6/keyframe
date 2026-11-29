import { VideoSkeleton } from "../components/Skeleton";
import { youtubeEmbed } from "../lib/youtube";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { img, Item, titleOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";

interface TrailerItem extends Item {
  media_type: "movie" | "tv";
  video: { key: string; name: string };
}

export default function Trailers() {
  const { data, loading, error, retry } = useFetch<{ items: TrailerItem[] }>("/trailer-feed");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const items = data?.items ?? [];
  const active = items[index];

  useEffect(() => {
    const previous = document.title;
    document.title = "Trailers · Keyframe";
    return () => { document.title = previous; };
  }, []);

  function choose(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  return <div className="page trailer-feed">
    <h1>Trailers</h1>
    {loading && <VideoSkeleton label="Loading trailers" />}
    {error && <div className="empty" role="status"><p>The trailer feed is temporarily unavailable.</p><button className="btn ghost" onClick={retry}>Try again</button></div>}
    {!loading && !error && !active && <p className="empty">No trailers are available right now. <Link to="/">Browse titles</Link></p>}
    {active && <section aria-label="Featured trailers">
      <div className="trailer-stage">
        {playing ? <iframe title={active.video.name} src={youtubeEmbed(active.video.key, { autoplay: "1", playsinline: "1" })}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          : <>
            {active.backdrop_path && <img src={img(active.backdrop_path, "w1280")} alt="" fetchPriority="high" />}
            <button type="button" className="btn play" onClick={() => setPlaying(true)}>
              <span className="play-symbol" aria-hidden="true" />Play trailer
            </button>
          </>}
      </div>
      <div className="trailer-feed-info">
        <div>
          <h2>{titleOf(active)}</h2>
          <p className="sub">{active.video.name} · {active.media_type === "tv" ? "TV show" : "Movie"}</p>
        </div>
        <div className="title-actions">
          {playing && <button className="btn ghost" onClick={() => setPlaying(false)}>Close trailer</button>}
          <Link className="btn ghost" to={`/title/${active.media_type}/${active.id}`}>Details</Link>
          <a className="btn ghost" href={`https://www.youtube.com/watch?v=${active.video.key}`} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
        </div>
      </div>
      {items.length > 1 && <nav className="trailer-feed-nav title-actions" aria-label="Trailer navigation">
        <button className="btn ghost" disabled={index === 0} onClick={() => choose(index - 1)}>Previous trailer</button>
        <span aria-live="polite">{index + 1} of {items.length}</span>
        <button className="btn ghost" disabled={index === items.length - 1} onClick={() => choose(index + 1)}>Next trailer</button>
      </nav>}
      <ul className="trailer-picker" aria-label="Choose a trailer">
        {items.map((item, number) => <li key={`${item.media_type}/${item.id}`}>
          <button type="button" aria-current={index === number ? "true" : undefined} onClick={() => choose(number)}>
            {item.poster_path && <img src={img(item.poster_path, "w92")} alt="" loading="lazy" />}
            <span>{titleOf(item)}</span>
          </button>
        </li>)}
      </ul>
    </section>}
  </div>;
}
