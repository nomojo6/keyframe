import { HeroSkeleton, LoadingState, Skeleton } from "../components/Skeleton";
import { useHideNav } from "../lib/useHideNav";
import Rating from "../components/Rating";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Item, img, titleOf, yearOf } from "../lib/api";
import { prefersQuietPreviews, usePageVisible } from "../lib/usePageVisible";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";
import HeroHeading from "../components/HeroHeading";
import Synopsis from "../components/Synopsis";
import TrailerDialog from "../components/TrailerDialog";
import WatchProgress from "../components/WatchProgress";
import { futureRelease, isNewRelease, movieAwaitingRelease, releaseNotice } from "../lib/release";
import { formatPosition } from "../lib/playback";
import ShareTitle from "../components/ShareTitle";
import { SoundIcon } from "../components/Hero";
import NewTag from "../components/NewTag";
import TitleDetails, { TitleCast, TitleVideos } from "../components/TitleDetails";
import TitleReviews from "../components/TitleReviews";
import { usePhone } from "../lib/useMediaQuery";
import { useInView } from "../lib/useInView";
import { loadLogo } from "../lib/logos";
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
  vote_count?: number; homepage?: string; imdb_id?: string; external_ids?: { imdb_id?: string | null };
  budget?: number; revenue?: number; original_language?: string; type?: string; in_production?: boolean;
  spoken_languages?: { english_name: string }[]; production_countries?: { iso_3166_1: string; name: string }[];
  belongs_to_collection?: { name: string } | null;
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  created_by?: { id: number; name: string }[]; networks?: { id: number; name: string }[];
  number_of_episodes?: number; last_air_date?: string;
  next_episode_to_air?: { air_date?: string; season_number?: number; episode_number?: number } | null;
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
  const [trailerPaused] = useState(prefersQuietPreviews);
  const [trailerSound, setTrailerSound] = useState(false);
  const phone = usePhone();
  useEffect(() => { if (valid && id) void loadLogo(kind, Number(id)); }, [valid, kind, id]);
  const [heroRef, heroInView] = useInView<HTMLElement>();
  useEffect(() => { if (!heroInView) setTrailerSound(false); }, [heroInView]);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsRef = useRef<HTMLDivElement>(null);
  const idle = useHideNav(trailerPlaying);
  const collapsed = trailerPlaying && (idle === null ? !detailsOpen : idle);
  useEffect(() => { if (!trailerPlaying) setDetailsOpen(false); }, [trailerPlaying]);
  useEffect(() => { if (detailsRef.current) detailsRef.current.inert = collapsed; }, [collapsed]);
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
    { id: "details", label: "Details" },
  ].filter((item): item is { id: string; label: string } => !!item);
  const activeTab = tabs.find((item) => item.id === tab)?.id ?? tabs[0]?.id;
  const videos = d.videos.results.filter((video) => video.site === "YouTube" && /^[\w-]{11}$/.test(video.key));
  const youtubeHero = findTrailer(d);
  const heroEnabled = !activeTrailer && !trailerPaused && pageVisible && !phone && heroInView;
  const recent = historyEntries.find((item) => item.id === d.id && item.kind === kind);
  const resume = recent && !isComplete(recent) && (recent.seconds || recent.episode) ? recent : null;
  const rt = d.runtime || d.episode_run_time?.[0];
  const runtime = rt && (rt >= 60 ? `${Math.floor(rt / 60)}h${rt % 60 ? ` ${rt % 60}m` : ""}` : `${rt}m`);
  const backdrop = img(d.backdrop_path, "w1280");
  const poster = img(d.poster_path, "w500");
  const metaItems = [
    d.vote_average && d.vote_average > 0 ? <Rating key="rating" title={titleOf(d)} rating={d.vote_average} /> : null,
    yearOf(d) || null,
    kind === "tv" ? "Series" : "Movie",
    kind === "tv" ? (d.number_of_seasons ? `${d.number_of_seasons} ${d.number_of_seasons === 1 ? "season" : "seasons"}` : null) : runtime || null,
    isNewRelease(releaseDate) ? <span key="new" className="new-tag">New</span> : null,
  ].filter(Boolean);
  const playPath = kind === "tv" ? watchPath(kind, d.id, season, 1) : watchPath(kind, d.id);

  function openTrailer(video: { key: string; name: string }) {
    setActiveTrailer(video);
  }

  return (
    <>
      <section className="hero detail" id="title-details" ref={heroRef}>
        <button type="button" className="trailer-tap" hidden={!trailerPlaying || idle !== null} aria-expanded={!collapsed}
          aria-label={collapsed ? "Show title details" : "Hide title details"} onClick={() => setDetailsOpen((open) => !open)} />
        <div className="detail-copy">
          <HeroHeading kind={kind} id={d.id} title={titleOf(d)} />
          <div className={`featured-details${collapsed ? " is-collapsed" : ""}`} ref={detailsRef}>
            <div>
            <p className="detail-meta">{metaItems.map((item, index) => <span key={index}>{index > 0 && <i className="dot" aria-hidden="true" />}{item}</span>)}</p>
            <p className="chips">{d.genres.map((g) => <Link key={g.id} to={`/${kind === "tv" ? "tv" : "movies"}?genre=${g.id}`}>{g.name}</Link>)}</p>
            {d.overview && <Synopsis text={d.overview} />}
            </div>
          </div>
          <div className="title-actions">
            {!awaitingRelease && resume && <Link className="btn play" to={resumePath(resume)}>
              <span className="play-symbol" aria-hidden="true" />Resume{resume.season && resume.episode ? ` S${resume.season} E${resume.episode}` : ""}{resume.seconds ? ` · ${formatPosition(resume.seconds)}` : ""}
            </Link>}
            {!awaitingRelease && <Link className={`btn ${resume ? "ghost begin" : "play"}`} to={playPath}>
              {resume ? "Play from beginning" : <><span className="play-symbol" aria-hidden="true" />{kind === "movie" ? "Watch Movie" : "Watch Now"}</>}
            </Link>}
            {awaitingRelease && <span className="release-notice">{releaseNotice(releaseDate)}</span>}
            <button className="btn ghost my-list" onClick={() => toggleWatchlist(toSaved(d, kind))} aria-pressed={saved}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{saved ? <path d="m5 12 5 5 9-10" /> : <path d="M12 5v14M5 12h14" />}</svg>
              My List
            </button>
            <ShareTitle path={`/title/${kind}/${d.id}`} title={titleOf(d)} iconOnly />
            {(heroTrailer?.url || youtubeHero) && !phone && <>
              {!trailerPaused && <button type="button" className="sound-toggle" onClick={() => setTrailerSound((current) => !current)}
                aria-label={trailerSound ? "Mute trailer" : "Unmute trailer"} title={trailerSound ? "Mute trailer" : "Unmute trailer"}><SoundIcon on={trailerSound} /></button>}
            </>}
          </div>
          {!!resume?.duration && <div className="title-progress"><WatchProgress entry={resume} /></div>}
        </div>
        {(backdrop || poster) && <picture className="detail-art" aria-hidden="true">
          {poster && backdrop && <source media="(max-width: 540px)" srcSet={poster} />}
          <img src={backdrop || poster} alt="" fetchPriority="high" />
        </picture>}
        {heroEnabled && (heroTrailer?.url
          ? <HeroTrailer src={heroTrailer.url} muted={!trailerSound} enabled onPlaying={setTrailerPlaying} />
          : youtubeHero && <YouTubeHeroTrailer videoId={youtubeHero} muted={!trailerSound} onPlaying={setTrailerPlaying} />)}
      </section>
      {activeTrailer && <TrailerDialog video={activeTrailer} onClose={() => setActiveTrailer(null)} />}
      <div className="page title-body">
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
                  <span className="episode-heading"><b>{e.episode_number}. {e.name}</b><NewTag date={e.air_date} className="ep-new-title" /></span>
                  <small><NewTag date={e.air_date} className="ep-new-meta" />{future ? "Not released yet · " : ""}{e.air_date}{e.vote_average ? ` · ★ ${e.vote_average.toFixed(1)}` : ""}{e.runtime ? ` · ${e.runtime}m` : ""}</small>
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
        {activeTab === "details" && <div className="details-stack" role="tabpanel" aria-labelledby="tab-details">
          <TitleDetails d={d} kind={kind} />
          {!!d.credits.cast.length && <TitleCast d={d} />}
          <TitleReviews kind={kind} id={d.id} />
          {!phone && <TitleVideos videos={videos} onTrailer={openTrailer} />}
        </div>}
      </div>
    </>
  );
}
