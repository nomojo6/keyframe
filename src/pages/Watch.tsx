import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { img, titleOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { usePageVisible } from "../lib/usePageVisible";
import { futureRelease, movieAwaitingRelease, releaseNotice } from "../lib/release";
import { findTrailer } from "../components/YouTubeHeroTrailer";
import { VideoSkeleton } from "../components/Skeleton";
import Player from "../components/Player";
import PlaybackShortcuts from "../components/PlaybackShortcuts";
import UpNext from "../components/UpNext";
import EpisodePicker, { Episode, SeasonData } from "../components/EpisodePicker";
import ShareTitle from "../components/ShareTitle";
import Rating from "../components/Rating";
import { formatMinutes } from "../lib/details";
import type { Detail } from "./Title";
import { useTitleLogo } from "../lib/logos";
import { prefs, setAutoplayNext, toSaved, toggleWatchlist, watchlist, watchPath } from "../lib/store";

interface EpisodeChoice { season: number; episode: Episode }

function PlayerTitle({ kind, id, title, large = false, textOnly = false }: { kind: "movie" | "tv"; id: number; title: string; large?: boolean; textOnly?: boolean }) {
  const logo = useTitleLogo(kind, id);
  if (textOnly) return <span className="player-title is-text"><span>{title}</span></span>;
  return <span className={`player-title${logo.showLogo ? " has-logo" : ""}${logo.pending ? " is-pending" : ""}${large ? " is-large" : ""}`}>
    <span>{title}</span>
    {logo.source && <img ref={logo.imageRef} src={logo.source} alt="" aria-hidden="true" onLoad={logo.onLoad} onError={logo.onError} />}
  </span>;
}

export default function Watch() {
  const { kind: k, id, season: seasonParam, episode: episodeParam } = useParams();
  const navigate = useNavigate();
  const kind = k === "tv" ? "tv" : "movie";
  const valid = (k === "movie" || k === "tv") && !!id && /^[1-9]\d*$/.test(id);
  const { data: d, error, loading, retry, status } = useFetch<Detail>(valid ? `/title/${kind}/${id}` : null);
  const [params] = useSearchParams();
  const season = Math.max(1, Number.parseInt(seasonParam ?? "", 10) || 1);
  const ep = Math.max(1, Number.parseInt(episodeParam ?? "", 10) || 1);
  const start = Number(params.get("start"));
  const [finishedEpisode, setFinishedEpisode] = useState("");
  const { autoplayNext = false } = prefs.use();
  const [pickingEpisode, setPickingEpisode] = useState(false);
  const [theatre, setTheatre] = useState(false);
  const [restartSignal, setRestartSignal] = useState(0);
  const player = useRef<HTMLDivElement>(null);
  const pageVisible = usePageVisible();
  const list = watchlist.use();
  const eps = useFetch<SeasonData>(valid && kind === "tv" ? `/title/tv/${id}/season/${season}` : null);
  const episodeItems = eps.data?.episodes ?? [];
  const selectedIndex = episodeItems.findIndex((episode) => episode.episode_number === ep);
  const releaseDate = kind === "movie" ? d?.release_date : (episodeItems[selectedIndex]?.air_date || d?.first_air_date);
  const awaitingRelease = kind === "movie" ? movieAwaitingRelease(releaseDate, d?.status) : futureRelease(releaseDate);
  const seasons = (d?.seasons ?? []).filter((item) => item.season_number > 0 && item.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);
  const seasonIndex = seasons.findIndex((item) => item.season_number === season);
  const previousSeason = selectedIndex === 0 && seasonIndex > 0 ? seasons[seasonIndex - 1].season_number : null;
  const nextSeason = selectedIndex >= 0 && selectedIndex === episodeItems.length - 1 && seasonIndex >= 0
    ? seasons[seasonIndex + 1]?.season_number : null;
  const earlier = useFetch<SeasonData>(previousSeason ? `/title/tv/${id}/season/${previousSeason}` : null);
  const later = useFetch<SeasonData>(nextSeason ? `/title/tv/${id}/season/${nextSeason}` : null);
  const episodeKey = `${season}/${ep}`;

  useEffect(() => {
    if (!d) return;
    const previous = document.title;
    document.title = `${kind === "tv" ? `${titleOf(d)} S${season} E${ep}` : titleOf(d)} · Keyframe`;
    return () => { document.title = previous; };
  }, [d, kind, season, ep]);

  if (loading || (kind === "tv" && eps.loading && !awaitingRelease)) return <div className="page"><VideoSkeleton label="Loading player" /></div>;
  if (error || !d) {
    const missing = !valid || status === 404;
    return <section className="page empty" aria-labelledby="watch-recovery">
      <h1 id="watch-recovery">{missing ? "Nothing to play here" : "The player is unavailable"}</h1>
      <p>{missing ? "This title could not be found in the catalogue." : "The catalogue didn’t respond. Try again."}</p>
      <div className="title-actions recovery-actions">
        {!missing && <button className="btn" onClick={retry}>Try again</button>}
        <Link className="btn ghost" to="/">Home</Link>
      </div>
    </section>;
  }

  const detailsPath = `/title/${kind}/${d.id}`;
  const saved = list.some((x) => x.id === d.id && x.kind === kind);
  const videos = d.videos.results.filter((video) => video.site === "YouTube" && /^[\w-]{11}$/.test(video.key));
  const youtubeHero = findTrailer(d);
  const mainTrailer = videos.find((video) => video.key === youtubeHero)
    ?? videos.find((video) => video.type === "Teaser") ?? videos[0];
  const trailer = mainTrailer?.key;
  const previousItems = earlier.data?.episodes ?? [];
  const previous: EpisodeChoice | undefined = selectedIndex > 0
    ? { season, episode: episodeItems[selectedIndex - 1] }
    : previousSeason && previousItems.length ? { season: previousSeason, episode: previousItems[previousItems.length - 1] } : undefined;
  const nextEpisode = selectedIndex >= 0 ? episodeItems[selectedIndex + 1] : undefined;
  const next: EpisodeChoice | undefined = nextEpisode ? { season, episode: nextEpisode }
    : nextSeason && later.data?.episodes[0] ? { season: nextSeason, episode: later.data.episodes[0] } : undefined;
  const canAdvance = next && !futureRelease(next.episode.air_date) ? next : undefined;
  const canGoBack = previous && !futureRelease(previous.episode.air_date) ? previous : undefined;
  const current = selectedIndex >= 0 ? episodeItems[selectedIndex] : undefined;
  const releaseYear = (kind === "tv" ? current?.air_date || d.first_air_date : d.release_date)?.slice(0, 4);
  const infoItems = [
    releaseYear || null,
    kind === "tv" && d.number_of_seasons ? `Season ${season} of ${d.number_of_seasons}` : null,
    formatMinutes(kind === "tv" ? current?.runtime || d.episode_run_time?.[0] : d.runtime),
    kind === "movie" ? "Feature Film" : null,
    d.genres.length ? d.genres.map((genre) => genre.name).join(" · ") : null,
  ].filter(Boolean);
  const synopsis = (kind === "tv" && current?.overview) || d.overview;
  const resumeStart = Number.isFinite(start) && start > 0 ? start : 0;

  function restartFromBeginning() {
    setFinishedEpisode("");
    setRestartSignal((current) => current + 1);
  }

  function playEpisode(choice: EpisodeChoice) {
    setFinishedEpisode("");
    navigate(watchPath(kind, d!.id, choice.season, choice.episode.episode_number));
  }

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void player.current?.querySelector(".player")?.requestFullscreen?.().catch(() => {});
  }

  if (awaitingRelease) {
    return <section className="page empty" aria-labelledby="watch-release">
      <h1 id="watch-release">{titleOf(d)}</h1>
      <p className="release-notice">{releaseNotice(releaseDate)}</p>
      <Link className="btn ghost" to={detailsPath}>Back to details</Link>
    </section>;
  }

  return (
    <div className="page">
      <div className={`player-anchor${theatre ? " theatre" : ""}`} ref={player}>
        <header className="player-bar">
          <div className="player-bar-left">
            <Link className="btn ghost player-back" to={detailsPath} aria-label="Back to details">← <span className="back-long">Back to details</span><span className="back-short">Back</span></Link>
            <div className="player-heading">
              <PlayerTitle kind={kind} id={d.id} title={titleOf(d)} textOnly />
            </div>
          </div>
          <div className="player-actions">
            <button className="btn ghost my-list" aria-pressed={saved} aria-label={saved ? "In List" : "Add to List"} onClick={() => toggleWatchlist(toSaved(d, kind))}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
              <span className="btn-label">{saved ? "In List" : "Add to List"}</span>
            </button>
            <ShareTitle path={detailsPath} title={titleOf(d)} />
            <button className="btn ghost theater-toggle" aria-pressed={theatre} onClick={() => setTheatre((current) => !current)}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 21h8M12 18v3" /></svg>
              Theater
            </button>
          </div>
        </header>
        <Player key={`${kind}/${d.id}/${season}/${ep}`} kind={kind} id={d.id} trailer={trailer}
          onPlaybackEnd={kind === "tv" ? () => setFinishedEpisode(episodeKey) : undefined}
          onRestart={() => setFinishedEpisode("")} restartSignal={restartSignal} externalRestart
          start={resumeStart}
          entry={{ ...toSaved(d, kind), pct: 0, ...(kind === "tv" ? { season, episode: ep } : {}) }} />
        <section className="watch-info">
          <div className="watch-info-main">
            <div className="watch-info-title">
              {kind === "tv"
                ? <><div className="watch-logo"><PlayerTitle kind={kind} id={d.id} title={titleOf(d)} large /></div>
                    <h2 className="watch-heading">Season {season} · Episode {ep}{current?.name && <span className="watch-heading-name"> — {current.name}</span>}</h2></>
                : <><PlayerTitle kind={kind} id={d.id} title={titleOf(d)} large /><Rating title={titleOf(d)} rating={d.vote_average} /></>}
            </div>
            <p className="detail-meta">{infoItems.map((item, index) => <span key={index}>{index > 0 && <i className="dot" aria-hidden="true" />}{item}</span>)}</p>
            {synopsis && <p className="watch-synopsis">{synopsis}</p>}
          </div>
          <div className="player-actions">
            <ShareTitle path={detailsPath} title={titleOf(d)} />
            <button className="btn ghost" aria-label="Restart" onClick={restartFromBeginning}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
              <span className="btn-label">Restart</span>
            </button>
            <Link className="btn ghost" to={detailsPath} aria-label="Details">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5v.5" /></svg>
              <span className="btn-label">Details</span>
            </Link>
          </div>
        </section>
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
          <Link className="btn ghost" to={detailsPath}>Back to details</Link>
          <label><input type="checkbox" checked={autoplayNext} onChange={(event) => setAutoplayNext(event.target.checked)} /> Autoplay next episode</label>
        </div>}
        {(earlier.error || later.error) && <p className="sub">An adjacent season is unavailable. <button className="btn ghost" onClick={() => { if (earlier.error) earlier.retry(); if (later.error) later.retry(); }}>Try again</button></p>}
        {kind === "tv" && finishedEpisode === episodeKey && (next && canAdvance
          ? <UpNext key={episodeKey} title={next.episode.name} season={next.season} episode={next.episode.episode_number}
            still={next.episode.still_path} autoplay={autoplayNext} visible={pageVisible} onPlay={() => playEpisode(next)} onCancel={() => setFinishedEpisode("")} />
          : !later.loading && !later.error && <p className="sub" role="status">{next ? "The next episode hasn’t aired yet." : "You’re caught up."}</p>)}
      </div>
      {pickingEpisode && <EpisodePicker id={d.id} seasons={seasons} currentSeason={season} currentEpisode={ep}
        onClose={() => setPickingEpisode(false)} onSelect={(targetSeason, episode) => playEpisode({ season: targetSeason, episode })} />}
    </div>
  );
}
