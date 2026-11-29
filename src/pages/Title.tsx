import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Item, img, titleOf, yearOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";
import Player from "../components/Player";
import { toSaved, toggleWatchlist, watchlist } from "../lib/store";

interface Detail extends Item {
  tagline?: string; runtime?: number; episode_run_time?: number[]; number_of_seasons?: number; status?: string;
  genres: { id: number; name: string }[]; seasons?: { season_number: number; name: string; episode_count: number }[];
  credits: { cast: { id: number; name: string; character: string; profile_path: string | null }[]; crew: { name: string; job: string }[] };
  videos: { results: { key: string; site: string; type: string; name: string }[] };
  recommendations: { results: Item[] }; similar: { results: Item[] };
}
interface Season { episodes: { episode_number: number; name: string; overview: string; still_path: string | null; runtime: number | null; air_date: string }[] }

export default function Title() {
  const { kind: k, id } = useParams();
  const kind = k === "tv" ? "tv" : "movie";
  const { data: d, error, loading } = useFetch<Detail>(`/title/${kind}/${id}`);
  const [season, setSeason] = useState(1);
  const [ep, setEp] = useState(1);
  const [playing, setPlaying] = useState(false);
  const eps = useFetch<Season>(kind === "tv" ? `/title/tv/${id}/season/${season}` : null);
  const list = watchlist.use();
  if (loading) return <p className="empty">Loading…</p>;
  if (error || !d) return <p className="empty">{error}</p>;
  const saved = list.some((x) => x.id === d.id && x.kind === kind);
  const trailer = (d.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer") || d.videos.results.find((v) => v.site === "YouTube"))?.key;
  const director = d.credits.crew.find((c) => c.job === "Director")?.name;
  const rt = d.runtime || d.episode_run_time?.[0];
  return (
    <>
      <section className="hero detail" style={{ backgroundImage: `linear-gradient(to top,var(--bg),transparent 70%),linear-gradient(to right,var(--bg),transparent 80%),url(${img(d.backdrop_path, "w1280")})` }}>
        <div>
          <h1>{titleOf(d)}</h1>
          {d.tagline && <p className="sub"><i>{d.tagline}</i></p>}
          <p className="sub">★ {d.vote_average?.toFixed(1)} · {yearOf(d)}{rt ? ` · ${rt} min` : ""}{d.number_of_seasons ? ` · ${d.number_of_seasons} seasons` : ""}{d.status ? ` · ${d.status}` : ""}</p>
          <p className="chips">{d.genres.map((g) => <Link key={g.id} to={`/${kind === "tv" ? "tv" : "movies"}?genre=${g.id}`}>{g.name}</Link>)}</p>
          <p className="ov">{d.overview}</p>
          {director && <p className="sub">Director: {director}</p>}
          <button className="btn" onClick={() => setPlaying((p) => !p)}>{playing ? "■ Close player" : "▶ Play"}</button>{" "}
          <button className="btn ghost" onClick={() => toggleWatchlist(toSaved(d, kind))}>{saved ? "✓ In watchlist" : "+ Watchlist"}</button>
        </div>
      </section>
      <div className="page">
        {playing && <Player key={`${kind}:${d.id}:${season}:${ep}`} kind={kind} id={d.id} trailer={trailer} entry={{ ...toSaved(d, kind), pct: 0, ...(kind === "tv" ? { season, episode: ep } : {}) }} />}
        {kind === "tv" && d.seasons && (
          <section>
            <h2>Episodes</h2>
            <select value={season} onChange={(e) => { setSeason(+e.target.value); setEp(1); }} aria-label="Season">{d.seasons.filter((s) => s.season_number > 0).map((s) => <option key={s.season_number} value={s.season_number}>{s.name} ({s.episode_count})</option>)}</select>
            <div className="eps">{eps.data?.episodes.map((e) => (
              <button key={e.episode_number} className={e.episode_number === ep ? "on" : ""} onClick={() => { setEp(e.episode_number); setPlaying(true); }}>
                {e.still_path && <img loading="lazy" src={img(e.still_path, "w300")} alt="" />}
                <span><b>{e.episode_number}. {e.name}</b><small>{e.air_date}{e.runtime ? ` · ${e.runtime}m` : ""}</small><small>{e.overview}</small></span>
              </button>))}</div>
          </section>
        )}
        <section>
          <h2>Cast</h2>
          <div className="cast">{d.credits.cast.slice(0, 20).map((c) => <Link key={c.id} to={`/person/${c.id}`}>{c.profile_path ? <img loading="lazy" src={img(c.profile_path, "w185")} alt="" /> : <span className="ph">👤</span>}<b>{c.name}</b><small>{c.character}</small></Link>)}</div>
        </section>
        {d.videos.results.filter((v) => v.site === "YouTube").length > 1 && <section><h2>Videos</h2><div className="chips">{d.videos.results.filter((v) => v.site === "YouTube").slice(0, 6).map((v) => <a key={v.key} href={`https://www.youtube.com/watch?v=${v.key}`} target="_blank" rel="noreferrer">{v.name}</a>)}</div></section>}
        <Rail title="Recommended" items={d.recommendations.results} kind={kind} />
        <Rail title="More like this" items={d.similar.results} kind={kind} />
      </div>
    </>
  );
}
