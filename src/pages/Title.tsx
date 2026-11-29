import { HeroSkeleton, LoadingState, Skeleton } from "../components/Skeleton";
import RatingLink from "../components/RatingLink";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import NewTag from "../components/NewTag";
import { SeasonData, SeasonSummary } from "../components/EpisodePicker";
import HeroTrailer from "../components/HeroTrailer";
import YouTubeHeroTrailer, { findTrailer } from "../components/YouTubeHeroTrailer";
import { history, isComplete, resumePath, toSaved, toggleWatchlist, watchlist, watchPath } from "../lib/store";

export interface Detail extends Item {
  original_title?: string; original_name?: string; production_companies?: { id: number; name: string }[];
  tagline?: string; runtime?: number; episode_run_time?: number[]; number_of_seasons?: number; status?: string;
  genres: { id: number; name: string }[]; seasons?: SeasonSummary[];
  credits: { cast: { id: number; name: string; character: string; profile_path: string | null }[]; crew: { name: string; job: string }[] };
  videos: { results: { key: string; site: string; type: string; name: string; official?: boolean }[] };
  recommendations: { results: Item[] }; similar: { results: Item[] };
}

export default function Title() {
  const { kind: k, id } = useParams();
  const navigate = useNavigate();
  const kind = k === "tv" ? "tv" : "movie";
  const valid = (k === "movie" || k === "tv") && !!id && /^[1-9]\d*$/.test(id);
  const { data: d, error, loading, retry, status } = useFetch<Detail>(valid ? `/title/${kind}/${id}` : null);
  const [chosenSeason, setChosenSeason] = useState<number | null>(null);
  const [tab, setTab] = useState("");
  const [activeTrailer, setActiveTrailer] = useState<{ key: string; name: string } | null>(null);
  const [trailerPaused, setTrailerPaused] = useState(prefersQuietPreviews);
  const [trailerSound, setTrailerSound] = useState(false);
  const pageVisible = usePageVisible();
  const seasons = (d?.seasons ?? []).filter((item) => item.season_number > 0 && item.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number);
  const season = chosenSeason ?? seasons[0]?.season_number ?? 1;
  const eps = useFetch<SeasonData>(valid && kind === "tv" ? `/title/tv/${id}/season/${season}` : null);
  const episodeItems = eps.data?.episodes ?? [];
  const { data: heroTrailer } = useFetch<{ url: string | null }>(valid ? `/hero-trailer/${kind}/${id}` : null);
  const list = watchlist.use();
  const historyEntries = history.use();
  const releaseDate = kind === "movie" ? d?.release_date : d?.first_air_date;
  const awaitingRelease = kind === "movie" ? movieAwaitingRelease(releaseDate, d?.status) : futureRelease(releaseDate);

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
  const tabs = [
    kind === "tv" && !!seasons.length && { id: "episodes", label: "Episodes" },
    (!!d.similar.results.length || !!d.recommendations.results.length) && { id: "more", label: "More like this" },
    !!d.credits.cast.length && { id: "cast", label: "Cast" },
    { id: "details", label: "Details" },
  ].filter((item): item is { id: string; label: string } => !!item);
  const activeTab = tabs.find((item) => item.id === tab)?.id ?? tabs[0]?.id;
  const videos = d.videos.results.filter((video) => video.site === "YouTube" && /^[\w-]{11}$/.test(video.key));
  const youtubeHero = findTrailer(d);
  const mainTrailer = videos.find((video) => video.key === youtubeHero)
    ?? videos.find((video) => video.type === "Teaser") ?? videos[0];
  const heroEnabled = !activeTrailer && !trailerPaused && pageVisible;
  const recent = historyEntries.find((item) => item.id === d.id && item.kind === kind);
  const resume = recent && !isComplete(recent) && (recent.seconds || recent.episode) ? recent : null;
  const director = d.credits.crew.find((c) => c.job === "Director")?.name;
  const rt = d.runtime || d.episode_run_time?.[0];
  const runtime = rt && (rt >= 60 ? `${Math.floor(rt / 60)}h${rt % 60 ? ` ${rt % 60}m` : ""}` : `${rt}m`);
  const backdrop = img(d.backdrop_path, "w1280");
  const poster = img(d.poster_path, "w500");
  const titleStatus = d.status?.replace(/_/g, " ");
  const original = d.original_title || d.original_name;
  const playPath = kind === "tv" ? watchPath(kind, d.id, season, 1) : watchPath(kind, d.id);

  function openTrailer(video: { key: string; name: string }) {
    setActiveTrailer(video);
  }

  return (
    <>
      <section className="hero detail" id="title-details">
        <div>
          <HeroHeading kind={kind} id={d.id} title={titleOf(d)} />
          {original && original !== titleOf(d) && <p className="sub">{original}</p>}
          {d.tagline && <p className="sub"><i>{d.tagline}</i></p>}
          <p className="sub title-meta"><RatingLink kind={kind} id={d.id} title={titleOf(d)} rating={d.vote_average} /><NewTag date={releaseDate} />{[yearOf(d), runtime, d.number_of_seasons && `${d.number_of_seasons} ${d.number_of_seasons === 1 ? "season" : "seasons"}`, titleStatus].filter(Boolean).join(" · ")}</p>
          <p className="chips">{d.genres.map((g) => <Link key={g.id} to={`/${kind === "tv" ? "tv" : "movies"}?genre=${g.id}`}>{g.name}</Link>)}</p>
          {d.overview && <Synopsis text={d.overview} />}
          {director && <p className="sub">Director: {director}</p>}
          <div className="title-actions">
            {!awaitingRelease && resume && <Link className="btn play" to={resumePath(resume)}>
              <span className="play-symbol" aria-hidden="true" />Resume{resume.season && resume.episode ? ` S${resume.season} E${resume.episode}` : ""}{resume.seconds ? ` · ${formatPosition(resume.seconds)}` : ""}
            </Link>}
            {!awaitingRelease && <Link className={`btn ${resume ? "ghost" : "play"}`} to={playPath}>
              {resume ? "Play from beginning" : <><span className="play-symbol" aria-hidden="true" />Play</>}
            </Link>}
            {awaitingRelease && <span className="release-notice">{releaseNotice(releaseDate)}</span>}
            <button className="btn ghost" onClick={() => toggleWatchlist(toSaved(d, kind))}>{saved ? "✓ In watchlist" : "+ Watchlist"}</button>
            {mainTrailer && <button className="btn ghost" onClick={() => openTrailer(mainTrailer)}>{mainTrailer.type === "Teaser" ? "Watch teaser" : "Watch trailer"}</button>}
            <ShareTitle path={`/title/${kind}/${d.id}`} title={titleOf(d)} />
          </div>
          {!!resume?.duration && <div className="title-progress"><WatchProgress entry={resume} /></div>}
        </div>
        {(backdrop || poster) && <picture className="detail-art" aria-hidden="true">
          {poster && backdrop && <source media="(max-width: 540px)" srcSet={poster} />}
          <img src={backdrop || poster} alt="" fetchPriority="high" />
        </picture>}
        {heroEnabled && (heroTrailer?.url
          ? <HeroTrailer src={heroTrailer.url} muted={!trailerSound} enabled />
          : youtubeHero && <YouTubeHeroTrailer videoId={youtubeHero} muted={!trailerSound} />)}
        {(heroTrailer?.url || youtubeHero) && <div className="title-actions detail-trailer-toggle">
          <button className="btn ghost" onClick={() => setTrailerPaused((paused) => !paused)}>{trailerPaused ? "Enable trailer preview" : "Turn off trailer preview"}</button>
          {!trailerPaused && <button className="btn ghost" aria-pressed={trailerSound} onClick={() => setTrailerSound((current) => !current)}>Trailer sound</button>}
        </div>}
      </section>
      {activeTrailer && <TrailerDialog video={activeTrailer} onClose={() => setActiveTrailer(null)} />}
      <div className="page">
        <div className="section-tabs" role="tablist" aria-label="Title sections">
          {tabs.map((item) => (
            <button key={item.id} type="button" role="tab" id={`tab-${item.id}`} aria-selected={activeTab === item.id}
              aria-controls={`panel-${item.id}`} className={activeTab === item.id ? "on" : ""} onClick={() => setTab(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        {activeTab === "episodes" && kind === "tv" && !!seasons.length && (
          <section id="episodes" role="tabpanel" aria-labelledby="tab-episodes">
            <div className="season-pills" role="group" aria-label="Season">
              {seasons.map((item) => (
                <button key={item.season_number} type="button" aria-pressed={item.season_number === season}
                  onClick={() => setChosenSeason(item.season_number)}>
                  Season {item.season_number}<span>{item.episode_count}</span>
                </button>
              ))}
            </div>
            {eps.loading && <LoadingState label="Loading episodes">
              <div className="placeholder-stacked">{[1, 2, 3].map((row) => <div key={row} className="reading-placeholder episode-placeholder">
                <Skeleton shape="placeholder-thumbnail" /><div className="placeholder-copy"><Skeleton shape="placeholder-medium" /><Skeleton /></div>
              </div>)}</div>
            </LoadingState>}
            {eps.error && <p role="status" className="sub">Episodes are temporarily unavailable. <button className="btn ghost" onClick={eps.retry}>Try again</button></p>}
            {!eps.loading && !eps.error && !episodeItems.length && <p className="sub">No episodes listed for this season.</p>}
            <div className="episode-list">{episodeItems.map((e) => {
              const future = futureRelease(e.air_date);
              const body = <>
                <span className="episode-thumb">
                  {e.still_path ? <img loading="lazy" decoding="async" src={img(e.still_path, "w300")} alt="" /> : <span className="episode-thumb-empty" aria-hidden="true" />}
                  <span className="episode-play" aria-hidden="true"><span className="play-symbol" /></span>
                  <span className="episode-chip">E{e.episode_number}</span>
                </span>
                <span className="episode-info">
                  <b>{e.episode_number}. {e.name}</b>
                  <small><NewTag date={e.air_date} />{future ? "Not released yet · " : ""}{e.air_date}{e.vote_average ? ` · ★ ${e.vote_average.toFixed(1)}` : ""}{e.runtime ? ` · ${e.runtime}m` : ""}</small>
                  {e.overview && <span className="episode-overview">{e.overview}</span>}
                </span>
                {!future && <span className="episode-cta"><span className="play-symbol" aria-hidden="true" />Play</span>}
              </>;
              return future
                ? <div key={e.episode_number} className="episode-row is-future" aria-disabled="true">{body}</div>
                : <Link key={e.episode_number} className="episode-row" to={watchPath(kind, d.id, season, e.episode_number)} aria-label={`Play episode ${e.episode_number}: ${e.name}`}>{body}</Link>;
            })}</div>
          </section>
        )}
        {activeTab === "more" && (!!d.similar.results.length || !!d.recommendations.results.length) && <div id="more-like-this" role="tabpanel" aria-labelledby="tab-more">
          <Rail title="Recommended" items={d.recommendations.results} kind={kind} />
          <Rail title="More like this" items={d.similar.results} kind={kind} />
        </div>}
        {activeTab === "cast" && <section id="cast" role="tabpanel" aria-labelledby="tab-cast">
          <h2>Cast</h2>
          <div className="cast">{d.credits.cast.slice(0, 20).map((c) => <Link key={c.id} to={`/person/${c.id}`}>{c.profile_path ? <img loading="lazy" src={img(c.profile_path, "w185")} alt="" /> : <span className="ph">👤</span>}<b>{c.name}</b><small>{c.character}</small></Link>)}</div>
        </section>}
        {activeTab === "details" && videos.length > 1 && <section><h2>Videos</h2><div className="chips">{videos.slice(0, 6).map((video) => (
          <button key={video.key} onClick={() => openTrailer(video)}>{video.name}</button>
        ))}</div></section>}
        {activeTab === "details" && <section id="details-info" className="details-info" role="tabpanel" aria-labelledby="tab-details">
          <h2>Details</h2>
          <dl>
            {original && original !== titleOf(d) && <><dt>Original title</dt><dd>{original}</dd></>}
            {titleStatus && <><dt>Status</dt><dd>{titleStatus}</dd></>}
            {runtime && <><dt>Runtime</dt><dd>{runtime}</dd></>}
            {director && <><dt>Director</dt><dd>{director}</dd></>}
            {d.number_of_seasons && <><dt>Seasons</dt><dd>{d.number_of_seasons}</dd></>}
          </dl>
          {!!d.production_companies?.length && <>
            <h3>Studios</h3>
            <ul className="chips">{d.production_companies.map((company) => <li key={company.id}>{company.name}</li>)}</ul>
          </>}
        </section>}
      </div>
    </>
  );
}
