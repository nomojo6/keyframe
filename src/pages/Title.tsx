import { HeroSkeleton, LoadingState, Skeleton, VideoSkeleton } from "../components/Skeleton";
import RatingLink from "../components/RatingLink";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Item, img, titleOf, yearOf } from "../lib/api";
import { prefersQuietPreviews, usePageVisible } from "../lib/usePageVisible";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";
import HeroHeading from "../components/HeroHeading";
import Synopsis from "../components/Synopsis";
import TrailerDialog from "../components/TrailerDialog";
import WatchProgress from "../components/WatchProgress";
import { futureRelease, movieAwaitingRelease, releaseNotice } from "../lib/release";
import { formatPosition } from "../lib/playback";
import ShareTitle from "../components/ShareTitle";
import UpNext from "../components/UpNext";
import EpisodePicker, { Episode, SeasonData, SeasonSummary } from "../components/EpisodePicker";
import PlaybackShortcuts from "../components/PlaybackShortcuts";
import Player from "../components/Player";
import HeroTrailer from "../components/HeroTrailer";
import YouTubeHeroTrailer, { findTrailer } from "../components/YouTubeHeroTrailer";
import { history, isComplete, resumePath, prefs, setAutoplayNext, toSaved, toggleWatchlist, watchlist } from "../lib/store";

interface Detail extends Item {
  original_title?: string; original_name?: string; production_companies?: { id: number; name: string }[];
  tagline?: string; runtime?: number; episode_run_time?: number[]; number_of_seasons?: number; status?: string;
  genres: { id: number; name: string }[]; seasons?: SeasonSummary[];
  credits: { cast: { id: number; name: string; character: string; profile_path: string | null }[]; crew: { name: string; job: string }[] };
  videos: { results: { key: string; site: string; type: string; name: string; official?: boolean }[] };
  recommendations: { results: Item[] }; similar: { results: Item[] };
}
function PlayerTitle({ kind, id, title }: { kind: "movie" | "tv"; id: number; title: string }) {
  const { data } = useFetch<{ path: string | null }>(`/title-logo/${kind}/${id}`);
  const [loaded, setLoaded] = useState("");
  const source = img(data?.path, "w500");
  const showLogo = !!source && loaded === source;
  return <span className={`player-title${showLogo ? " has-logo" : ""}`}>
    <span>{title}</span>
    {source && <img src={source} alt="" aria-hidden="true" onLoad={() => setLoaded(source)} />}
  </span>;
}

interface EpisodeChoice { season: number; episode: Episode }

export default function Title() {
  const { kind: k, id } = useParams();
  const kind = k === "tv" ? "tv" : "movie";
  const valid = (k === "movie" || k === "tv") && !!id && /^[1-9]\d*$/.test(id);
  const { data: d, error, loading, retry, status } = useFetch<Detail>(valid ? `/title/${kind}/${id}` : null);
  const [params] = useSearchParams();
  const start = Number(params.get("start"));
  const resumeSeason = Number(params.get("season") ?? 1);
  const resumeEpisode = Number(params.get("episode") ?? 1);
  const [season, setSeason] = useState(() => Math.max(1, Number.parseInt(params.get("season") ?? "", 10) || 1));
  const [ep, setEp] = useState(() => Math.max(1, Number.parseInt(params.get("episode") ?? "", 10) || 1));
  const [finishedEpisode, setFinishedEpisode] = useState("");
  const [resumeEnabled, setResumeEnabled] = useState(true);
  const { autoplayNext = false } = prefs.use();
  const [pickingEpisode, setPickingEpisode] = useState(false);
  const [theatre, setTheatre] = useState(false);
  const [playing, setPlaying] = useState(() => params.get("play") === "1");
  const [activeTrailer, setActiveTrailer] = useState<{ key: string; name: string } | null>(null);
  const [trailerPaused, setTrailerPaused] = useState(prefersQuietPreviews);
  const [trailerSound, setTrailerSound] = useState(false);
  const pageVisible = usePageVisible();
  const player = useRef<HTMLDivElement>(null);
  const eps = useFetch<SeasonData>(valid && kind === "tv" ? `/title/tv/${id}/season/${season}` : null);
  const episodeItems = eps.data?.episodes ?? [];
  const selectedIndex = episodeItems.findIndex((episode) => episode.episode_number === ep);
  const releaseDate = kind === "movie" ? d?.release_date : (episodeItems[selectedIndex]?.air_date || d?.first_air_date);
  const awaitingRelease = kind === "movie" ? movieAwaitingRelease(releaseDate, d?.status) : futureRelease(releaseDate);
  const showPlayer = playing && !awaitingRelease && (kind === "movie" || !eps.loading);
  useEffect(() => {
    if (showPlayer && d) player.current?.scrollIntoView({ block: "start" });
  }, [showPlayer, d, season, ep]);
  const seasons = (d?.seasons ?? []).filter((item) => item.season_number > 0 && item.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);
  const seasonIndex = seasons.findIndex((item) => item.season_number === season);
  const previousSeason = showPlayer && selectedIndex === 0 && seasonIndex > 0 ? seasons[seasonIndex - 1].season_number : null;
  const nextSeason = showPlayer && selectedIndex >= 0 && selectedIndex === episodeItems.length - 1 && seasonIndex >= 0
    ? seasons[seasonIndex + 1]?.season_number : null;
  const earlier = useFetch<SeasonData>(previousSeason ? `/title/tv/${id}/season/${previousSeason}` : null);
  const later = useFetch<SeasonData>(nextSeason ? `/title/tv/${id}/season/${nextSeason}` : null);
  const { data: heroTrailer } = useFetch<{ url: string | null }>(valid ? `/hero-trailer/${kind}/${id}` : null);
  const list = watchlist.use();
  const historyEntries = history.use();
  useEffect(() => {
    if (!d) return;
    const previous = document.title;
    document.title = `${titleOf(d)} · Keyframe`;
    return () => { document.title = previous; };
  }, [d]);
  if (loading) return <HeroSkeleton />;
  if (error || !d) {
    const missing = !valid || status === 404;
    return <section className="page empty" aria-labelledby="title-recovery">
      <h1 id="title-recovery">{missing ? (kind === "tv" ? "TV show not found" : "Movie not found") : "Title details are unavailable"}</h1>
      <p>{missing ? "This title could not be found in the catalogue." : "The catalogue didn’t respond. Try again or search for something else."}</p>
      <div className="title-actions recovery-actions">
        {!missing && <button className="btn" onClick={retry}>Try again</button>}
        <Link className="btn ghost" to="/search">Search catalogue</Link>
        <Link className="btn ghost" to="/">Home</Link>
      </div>
    </section>;
  }
  const saved = list.some((x) => x.id === d.id && x.kind === kind);
  const videos = d.videos.results.filter((video) => video.site === "YouTube" && /^[\w-]{11}$/.test(video.key));
  const youtubeHero = findTrailer(d);
  const mainTrailer = videos.find((video) => video.key === youtubeHero)
    ?? videos.find((video) => video.type === "Teaser") ?? videos[0];
  const trailer = mainTrailer?.key;
  const heroEnabled = !showPlayer && !activeTrailer && !trailerPaused && pageVisible;
  const recent = historyEntries.find((item) => item.id === d.id && item.kind === kind);
  const resume = recent && !isComplete(recent) && (recent.seconds || recent.episode) ? recent : null;
  const director = d.credits.crew.find((c) => c.job === "Director")?.name;
  const rt = d.runtime || d.episode_run_time?.[0];
  const runtime = rt && (rt >= 60 ? `${Math.floor(rt / 60)}h${rt % 60 ? ` ${rt % 60}m` : ""}` : `${rt}m`);
  const backdrop = img(d.backdrop_path, "w1280");
  const poster = img(d.poster_path, "w500");
  const titleStatus = d.status?.replace(/_/g, " ");
  const original = d.original_title || d.original_name;
  const previousItems = earlier.data?.episodes ?? [];
  const previous: EpisodeChoice | undefined = selectedIndex > 0
    ? { season, episode: episodeItems[selectedIndex - 1] }
    : previousSeason && previousItems.length ? { season: previousSeason, episode: previousItems[previousItems.length - 1] } : undefined;
  const nextEpisode = selectedIndex >= 0 ? episodeItems[selectedIndex + 1] : undefined;
  const next: EpisodeChoice | undefined = nextEpisode ? { season, episode: nextEpisode }
    : nextSeason && later.data?.episodes[0] ? { season: nextSeason, episode: later.data.episodes[0] } : undefined;
  const canAdvance = next && !futureRelease(next.episode.air_date) ? next : undefined;
  const canGoBack = previous && !futureRelease(previous.episode.air_date) ? previous : undefined;
  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void player.current?.querySelector(".player")?.requestFullscreen?.().catch(() => {});
  }
  const episodeKey = `${season}/${ep}`;

  function openTrailer(video: { key: string; name: string }) {
    setFinishedEpisode("");
    setPlaying(false);
    setActiveTrailer(video);
  }

  function playEpisode(choice: EpisodeChoice) {
    setFinishedEpisode("");
    setResumeEnabled(false);
    setSeason(choice.season);
    setEp(choice.episode.episode_number);
    setPlaying(true);
  }
  return (
    <>
      <section className="hero detail" id="title-details">
        <div>
          <HeroHeading kind={kind} id={d.id} title={titleOf(d)} />
          {original && original !== titleOf(d) && <p className="sub">{original}</p>}
          {d.tagline && <p className="sub"><i>{d.tagline}</i></p>}
          <p className="sub title-meta"><RatingLink kind={kind} id={d.id} title={titleOf(d)} rating={d.vote_average} />{[yearOf(d), runtime, d.number_of_seasons && `${d.number_of_seasons} ${d.number_of_seasons === 1 ? "season" : "seasons"}`, titleStatus].filter(Boolean).join(" · ")}</p>
          <p className="chips">{d.genres.map((g) => <Link key={g.id} to={`/${kind === "tv" ? "tv" : "movies"}?genre=${g.id}`}>{g.name}</Link>)}</p>
          {d.overview && <Synopsis text={d.overview} />}
          {director && <p className="sub">Director: {director}</p>}
          <div className="title-actions">
          {!playing && !awaitingRelease && resume && <Link className="btn play" to={resumePath(resume)}>
            <span className="play-symbol" aria-hidden="true" />Resume{resume.season && resume.episode ? ` S${resume.season} E${resume.episode}` : ""}{resume.seconds ? ` · ${formatPosition(resume.seconds)}` : ""}
          </Link>}
          {!awaitingRelease && <button className={`btn ${playing || resume ? "ghost" : "play"}`} onClick={() => { setFinishedEpisode(""); if (!playing && resume) setResumeEnabled(false); setPlaying((p) => !p); }}>
            {playing ? "Close player" : resume ? "Play from beginning" : <><span className="play-symbol" aria-hidden="true" />Play</>}
          </button>}
          {awaitingRelease && <span className="release-notice">{releaseNotice(releaseDate)}</span>}
          <button className="btn ghost" onClick={() => toggleWatchlist(toSaved(d, kind))}>{saved ? "✓ In watchlist" : "+ Watchlist"}</button>
          {mainTrailer && <button className="btn ghost" onClick={() => openTrailer(mainTrailer)}>{mainTrailer.type === "Teaser" ? "Watch teaser" : "Watch trailer"}</button>}
          <ShareTitle path={`/title/${kind}/${d.id}`} title={titleOf(d)} />
          </div>
          {!playing && !!resume?.duration && <div className="title-progress"><WatchProgress entry={resume} /></div>}
        </div>
        {(backdrop || poster) && <picture className="detail-art" aria-hidden="true">
          {poster && backdrop && <source media="(max-width: 540px)" srcSet={poster} />}
          <img src={backdrop || poster} alt="" fetchPriority="high" />
        </picture>}
        {heroEnabled && (heroTrailer?.url
          ? <HeroTrailer src={heroTrailer.url} muted={!trailerSound} enabled />
          : youtubeHero && <YouTubeHeroTrailer videoId={youtubeHero} muted={!trailerSound} />)}
        {(heroTrailer?.url || youtubeHero) && !showPlayer && <div className="title-actions detail-trailer-toggle">
          <button className="btn ghost" onClick={() => setTrailerPaused((paused) => !paused)}>{trailerPaused ? "Enable trailer preview" : "Turn off trailer preview"}</button>
          {!trailerPaused && <button className="btn ghost" aria-pressed={trailerSound} onClick={() => setTrailerSound((current) => !current)}>Trailer sound</button>}
        </div>}
      </section>
      {pickingEpisode && <EpisodePicker id={d.id} seasons={seasons} currentSeason={season} currentEpisode={ep}
        onClose={() => setPickingEpisode(false)} onSelect={(targetSeason, episode) => playEpisode({ season: targetSeason, episode })} />}
      {activeTrailer && <TrailerDialog video={activeTrailer} onClose={() => setActiveTrailer(null)} />}
      <div className="page">
        {playing && !awaitingRelease && eps.loading && <VideoSkeleton label="Loading episode player" />}
        {showPlayer && <div className={`player-anchor${theatre ? " theatre" : ""}`} ref={player}>
          <header className="player-bar">
            <div className="player-bar-left">
              <button className="btn ghost player-back" onClick={() => { setFinishedEpisode(""); setPlaying(false); document.getElementById("title-details")?.scrollIntoView({ block: "start" }); }}>← Back to details</button>
              <div className="player-heading">
                <PlayerTitle kind={kind} id={d.id} title={titleOf(d)} />
                <span className="player-badge">{kind === "tv" ? "Series" : "Film"}</span>
                <p className="player-meta">{[yearOf(d), d.genres.map((g) => g.name).join(" / ")].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <div className="player-actions">
              <button className="btn ghost" onClick={() => toggleWatchlist(toSaved(d, kind))}>{saved ? "✓ In List" : "Add to List"}</button>
              <ShareTitle path={`/title/${kind}/${d.id}`} title={titleOf(d)} />
              <button className="btn ghost" aria-pressed={theatre} onClick={() => setTheatre((current) => !current)}>Theater</button>
            </div>
          </header>
          <div className="watching-strip">
            <span className="watching-label"><span className="watching-dot" aria-hidden="true" />You’re watching</span>
            <span className="watching-title">{titleOf(d)}{kind === "tv" ? ` · S${season} E${ep}` : ""}</span>
          </div>
          <Player key={`${kind}/${d.id}/${season}/${ep}`} kind={kind} id={d.id} trailer={trailer} onPlaybackEnd={kind === "tv" ? () => setFinishedEpisode(episodeKey) : undefined} onRestart={() => setFinishedEpisode("")} start={resumeEnabled && Number.isFinite(start) && start > 0 && (kind === "movie" || (season === resumeSeason && ep === resumeEpisode)) ? start : 0} entry={{ ...toSaved(d, kind), pct: 0, ...(kind === "tv" ? { season, episode: ep } : {}) }} />
          <div className="player-footer">
            <span className="sub">{kind === "tv" ? `Season ${season} · Episode ${ep}` : "Feature film"}</span>
            <div className="player-actions">
              <button className="btn ghost" onClick={fullscreen}>Fullscreen</button>
            </div>
          </div>
          <PlaybackShortcuts theatre={theatre} onTheatre={() => setTheatre((current) => !current)} onFullscreen={fullscreen}
            onPrevious={canGoBack ? () => playEpisode(canGoBack) : undefined}
            onNext={canAdvance ? () => playEpisode(canAdvance) : undefined} />
          {kind === "tv" && selectedIndex >= 0 && <nav className="episode-nav" aria-label="Episode playback">
            <button className="btn ghost" disabled={!canGoBack} onClick={() => canGoBack && playEpisode(canGoBack)}>{!previous && !previousSeason ? "First episode" : "Previous episode"}</button>
            <span>Now playing · S{season} E{ep}</span>
            <button className="btn ghost" disabled={!canAdvance} onClick={() => canAdvance && playEpisode(canAdvance)}>{!next && !nextSeason ? "Final episode" : "Next episode"}</button>
          </nav>}
          {kind === "tv" && <div className="episode-options">
            <button className="btn ghost" aria-haspopup="dialog" onClick={() => setPickingEpisode(true)}>Browse episodes</button>
            <button className="btn ghost" onClick={() => { setFinishedEpisode(""); setPlaying(false); document.getElementById("title-details")?.scrollIntoView({ block: "start" }); }}>Back to details</button>
            <label><input type="checkbox" checked={autoplayNext} onChange={(event) => setAutoplayNext(event.target.checked)} /> Autoplay next episode</label>
          </div>}
          {(earlier.error || later.error) && <p className="sub">An adjacent season is unavailable. <button className="btn ghost" onClick={() => { if (earlier.error) earlier.retry(); if (later.error) later.retry(); }}>Try again</button></p>}
          {kind === "tv" && finishedEpisode === episodeKey && (next && canAdvance
            ? <UpNext key={episodeKey} title={next.episode.name} season={next.season} episode={next.episode.episode_number}
              still={next.episode.still_path} autoplay={autoplayNext} visible={pageVisible} onPlay={() => playEpisode(next)} onCancel={() => setFinishedEpisode("")} />
            : !later.loading && !later.error && <p className="sub" role="status">{next ? "The next episode hasn’t aired yet." : "You’re caught up."}</p>)}
        </div>}
        {kind === "tv" && d.seasons && (
          <section id="episodes">
            <h2>Episodes</h2>
            <select value={season} onChange={(e) => { setFinishedEpisode(""); setResumeEnabled(false); setSeason(+e.target.value); setEp(1); }} aria-label="Season">{d.seasons.filter((s) => s.season_number > 0).map((s) => <option key={s.season_number} value={s.season_number}>{s.name} ({s.episode_count})</option>)}</select>
            {eps.loading && <LoadingState label="Loading episodes">
              <div className="placeholder-stacked">{[1, 2, 3].map((row) => <div key={row} className="reading-placeholder episode-placeholder">
                <Skeleton shape="placeholder-thumbnail" /><div className="placeholder-copy"><Skeleton shape="placeholder-medium" /><Skeleton /></div>
              </div>)}</div>
            </LoadingState>}
            {eps.error && <p role="status" className="sub">Episodes are temporarily unavailable. <button className="btn ghost" onClick={eps.retry}>Try again</button></p>}
            {!eps.loading && !eps.error && !eps.data?.episodes.length && <p className="sub">No episodes listed for this season.</p>}
            <div className="eps">{episodeItems.map((e) => (
              <button key={e.episode_number} className={e.episode_number === ep ? "on" : ""} aria-pressed={e.episode_number === ep} disabled={futureRelease(e.air_date)} onClick={() => playEpisode({ season, episode: e })}>
                {e.still_path && <img loading="lazy" src={img(e.still_path, "w300")} alt="" />}
                <span><b>{e.episode_number}. {e.name}</b><small>{futureRelease(e.air_date) ? "Not released yet · " : ""}{e.air_date}{e.runtime ? ` · ${e.runtime}m` : ""}</small><small>{e.overview}</small></span>
              </button>))}</div>
          </section>
        )}
        {!!d.production_companies?.length && <section className="title-studios">
          <h2>Studios</h2>
          <ul className="chips">{d.production_companies.map((company) => <li key={company.id}>{company.name}</li>)}</ul>
        </section>}
        <section>
          <h2>Cast</h2>
          <div className="cast">{d.credits.cast.slice(0, 20).map((c) => <Link key={c.id} to={`/person/${c.id}`}>{c.profile_path ? <img loading="lazy" src={img(c.profile_path, "w185")} alt="" /> : <span className="ph">👤</span>}<b>{c.name}</b><small>{c.character}</small></Link>)}</div>
        </section>
        {videos.length > 1 && <section><h2>Videos</h2><div className="chips">{videos.slice(0, 6).map((video) => (
          <button key={video.key} onClick={() => openTrailer(video)}>{video.name}</button>
        ))}</div></section>}
        <Rail title="Recommended" items={d.recommendations.results} kind={kind} />
        <Rail title="More like this" items={d.similar.results} kind={kind} />
      </div>
    </>
  );
}
