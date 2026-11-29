import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Item, img, titleOf, yearOf } from "../lib/api";
import { prefersQuietPreviews, usePageVisible } from "../lib/usePageVisible";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";
import HeroHeading from "../components/HeroHeading";
import ShareTitle from "../components/ShareTitle";
import Player from "../components/Player";
import HeroTrailer from "../components/HeroTrailer";
import YouTubeHeroTrailer, { findTrailer } from "../components/YouTubeHeroTrailer";
import { toSaved, toggleWatchlist, watchlist } from "../lib/store";

interface Detail extends Item {
  original_title?: string; original_name?: string; production_companies?: { id: number; name: string }[];
  tagline?: string; runtime?: number; episode_run_time?: number[]; number_of_seasons?: number; status?: string;
  genres: { id: number; name: string }[]; seasons?: { season_number: number; name: string; episode_count: number }[];
  credits: { cast: { id: number; name: string; character: string; profile_path: string | null }[]; crew: { name: string; job: string }[] };
  videos: { results: { key: string; site: string; type: string; name: string; official?: boolean }[] };
  recommendations: { results: Item[] }; similar: { results: Item[] };
}
interface Season { episodes: { episode_number: number; name: string; overview: string; still_path: string | null; runtime: number | null; air_date: string }[] }

export default function Title() {
  const { kind: k, id } = useParams();
  const kind = k === "tv" ? "tv" : "movie";
  const { data: d, error, loading } = useFetch<Detail>(`/title/${kind}/${id}`);
  const [params] = useSearchParams();
  const start = Number(params.get("start"));
  const resumeSeason = Number(params.get("season") ?? 1);
  const resumeEpisode = Number(params.get("episode") ?? 1);
  const [season, setSeason] = useState(() => Math.max(1, Number.parseInt(params.get("season") ?? "", 10) || 1));
  const [ep, setEp] = useState(() => Math.max(1, Number.parseInt(params.get("episode") ?? "", 10) || 1));
  const [playing, setPlaying] = useState(() => params.get("play") === "1");
  const [trailerPaused, setTrailerPaused] = useState(prefersQuietPreviews);
  const [trailerSound, setTrailerSound] = useState(false);
  const pageVisible = usePageVisible();
  const player = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (playing && d) player.current?.scrollIntoView({ block: "start" });
  }, [playing, d, season, ep]);
  const eps = useFetch<Season>(kind === "tv" ? `/title/tv/${id}/season/${season}` : null);
  const { data: heroTrailer } = useFetch<{ url: string | null }>(`/hero-trailer/${kind}/${id}`);
  const list = watchlist.use();
  useEffect(() => {
    if (!d) return;
    const previous = document.title;
    document.title = `${titleOf(d)} · KeyFrame`;
    return () => { document.title = previous; };
  }, [d]);
  if (loading) return <p className="empty">Loading…</p>;
  if (error || !d) return <p className="empty">{error}</p>;
  const saved = list.some((x) => x.id === d.id && x.kind === kind);
  const trailer = (d.videos.results.find((v) => v.site === "YouTube" && v.type === "Trailer") || d.videos.results.find((v) => v.site === "YouTube"))?.key;
  const youtubeHero = findTrailer(d);
  const heroEnabled = !playing && !trailerPaused && pageVisible;
  const director = d.credits.crew.find((c) => c.job === "Director")?.name;
  const rt = d.runtime || d.episode_run_time?.[0];
  const runtime = rt && (rt >= 60 ? `${Math.floor(rt / 60)}h${rt % 60 ? ` ${rt % 60}m` : ""}` : `${rt}m`);
  const original = d.original_title || d.original_name;
  const episodeItems = eps.loading ? [] : eps.data?.episodes ?? [];
  const selectedIndex = episodeItems.findIndex((episode) => episode.episode_number === ep);
  const previous = selectedIndex > 0 ? episodeItems[selectedIndex - 1] : undefined;
  const next = selectedIndex >= 0 ? episodeItems[selectedIndex + 1] : undefined;
  const unreleased = (date?: string) => !!date && date > new Date().toISOString().slice(0, 10);
  return (
    <>
      <section className="hero detail" style={{ backgroundImage: `url(${img(d.backdrop_path, "w1280") || img(d.poster_path, "w500")})` }}>
        <div>
          <HeroHeading kind={kind} id={d.id} title={titleOf(d)} />
          {original && original !== titleOf(d) && <p className="sub">{original}</p>}
          {d.tagline && <p className="sub"><i>{d.tagline}</i></p>}
          <p className="sub">{[(d.vote_average ?? 0) > 0 && `★ ${d.vote_average?.toFixed(1)}`, yearOf(d), runtime, d.number_of_seasons && `${d.number_of_seasons} ${d.number_of_seasons === 1 ? "season" : "seasons"}`, d.status].filter(Boolean).join(" · ")}</p>
          <p className="chips">{d.genres.map((g) => <Link key={g.id} to={`/${kind === "tv" ? "tv" : "movies"}?genre=${g.id}`}>{g.name}</Link>)}</p>
          <p className="ov">{d.overview}</p>
          {director && <p className="sub">Director: {director}</p>}
          <div className="title-actions">
          <button className={`btn ${playing ? "ghost" : "play"}`} onClick={() => setPlaying((p) => !p)}>
            {playing ? "Close player" : <><span className="play-symbol" aria-hidden="true" />Play</>}
          </button>{" "}
          <button className="btn ghost" onClick={() => toggleWatchlist(toSaved(d, kind))}>{saved ? "✓ In watchlist" : "+ Watchlist"}</button>
          <ShareTitle path={`/title/${kind}/${d.id}`} title={titleOf(d)} />
          </div>
        </div>
        {heroEnabled && (heroTrailer?.url
          ? <HeroTrailer src={heroTrailer.url} muted={!trailerSound} enabled />
          : youtubeHero && <YouTubeHeroTrailer videoId={youtubeHero} muted={!trailerSound} />)}
        {(heroTrailer?.url || youtubeHero) && !playing && <div className="title-actions detail-trailer-toggle">
          <button className="btn ghost" onClick={() => setTrailerPaused((paused) => !paused)}>{trailerPaused ? "Enable trailer preview" : "Turn off trailer preview"}</button>
          {!trailerPaused && <button className="btn ghost" aria-pressed={trailerSound} onClick={() => setTrailerSound((current) => !current)}>Trailer sound</button>}
        </div>}
      </section>
      <div className="page">
        {playing && <div className="player-anchor" ref={player}>
          <Player key={`${kind}/${d.id}/${season}/${ep}`} kind={kind} id={d.id} trailer={trailer} start={Number.isFinite(start) && start > 0 && (kind === "movie" || (season === resumeSeason && ep === resumeEpisode)) ? start : 0} entry={{ ...toSaved(d, kind), pct: 0, ...(kind === "tv" ? { season, episode: ep } : {}) }} />
          {kind === "tv" && selectedIndex >= 0 && <nav className="episode-nav" aria-label="Episode playback">
            <button className="btn ghost" disabled={!previous || unreleased(previous.air_date)} onClick={() => previous && setEp(previous.episode_number)}>Previous episode</button>
            <span>Now playing · S{season} E{ep}</span>
            <button className="btn ghost" disabled={!next || unreleased(next.air_date)} onClick={() => next && setEp(next.episode_number)}>Next episode</button>
          </nav>}
        </div>}
        {kind === "tv" && d.seasons && (
          <section>
            <h2>Episodes</h2>
            <select value={season} onChange={(e) => { setSeason(+e.target.value); setEp(1); }} aria-label="Season">{d.seasons.filter((s) => s.season_number > 0).map((s) => <option key={s.season_number} value={s.season_number}>{s.name} ({s.episode_count})</option>)}</select>
            {eps.loading && <p role="status" className="sub">Loading episodes…</p>}
            {eps.error && <p role="status" className="sub">Episodes are temporarily unavailable.</p>}
            {!eps.loading && !eps.error && !eps.data?.episodes.length && <p className="sub">No episodes listed for this season.</p>}
            <div className="eps">{episodeItems.map((e) => (
              <button key={e.episode_number} className={e.episode_number === ep ? "on" : ""} aria-pressed={e.episode_number === ep} disabled={unreleased(e.air_date)} onClick={() => { setEp(e.episode_number); setPlaying(true); }}>
                {e.still_path && <img loading="lazy" src={img(e.still_path, "w300")} alt="" />}
                <span><b>{e.episode_number}. {e.name}</b><small>{unreleased(e.air_date) ? "Not released yet · " : ""}{e.air_date}{e.runtime ? ` · ${e.runtime}m` : ""}</small><small>{e.overview}</small></span>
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
