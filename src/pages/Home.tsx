import { HeroSkeleton } from "../components/Skeleton";
import RatingLink from "../components/RatingLink";
import ShareTitle from "../components/ShareTitle";
import NewTag from "../components/NewTag";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Item, Page, img, kindOf, titleOf, yearOf } from "../lib/api";
import { prefersQuietPreviews, usePageVisible } from "../lib/usePageVisible";
import { useFetch } from "../lib/useFetch";
import { GenreLinks } from "../components/CatalogueLinks";
import Row, { Rail } from "../components/Row";
import FeaturedSynopsis from "../components/FeaturedSynopsis";
import HeroHeading from "../components/HeroHeading";
import HeroTrailer from "../components/HeroTrailer";
import YouTubeHeroTrailer, { findTrailer, TitleVideos } from "../components/YouTubeHeroTrailer";
import { history, isComplete, prefs, resumePath, setContinueWatching, titleKey, watchlist } from "../lib/store";

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" />
      {on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <path d="m22 9-6 6M16 9l6 6" />}
    </svg>
  );
}

function FeaturedTrailer({ item, enabled, muted, onComplete, onPlaying }: { item: Item; enabled: boolean; muted: boolean; onComplete?: () => void; onPlaying?: (playing: boolean) => void }) {
  const { data } = useFetch<{ url: string | null }>(enabled ? `/hero-trailer/${kindOf(item)}/${item.id}` : null);
  const { data: title } = useFetch<TitleVideos>(enabled ? `/title/${kindOf(item)}/${item.id}` : null);
  const youtube = findTrailer(title);
  if (enabled && youtube && !data?.url) return <YouTubeHeroTrailer videoId={youtube} muted={muted} onComplete={onComplete} onPlaying={onPlaying} />;
  return <HeroTrailer src={data?.url ?? null} enabled={enabled} muted={muted} onComplete={onComplete} onPlaying={onPlaying} />;
}

function Hero({ items }: { items: Item[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(prefersQuietPreviews);
  const [sound, setSound] = useState(false);
  const [loadedArt, setLoadedArt] = useState("");
  const pageVisible = usePageVisible();
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [advancePending, setAdvancePending] = useState(false);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const collapsed = trailerPlaying && !detailsOpen;
  const detailsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (detailsRef.current) detailsRef.current.inert = collapsed; }, [collapsed]);
  useEffect(() => { if (!trailerPlaying) setDetailsOpen(false); }, [trailerPlaying]);
  const active = items.length ? i % items.length : 0;
  const it = items[active];
  const upcomingArt = items.length > 1 ? img(items[(active + 1) % items.length].backdrop_path, "w1280") : "";
  useEffect(() => {
    if (!upcomingArt || !pageVisible || prefersQuietPreviews()) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = upcomingArt;
  }, [upcomingArt, pageVisible]);
  const requestAdvance = useCallback(() => setAdvancePending(true), []);
  useEffect(() => {
    if (!advancePending || hovering || focused || paused || !pageVisible || items.length < 2) return;
    setAdvancePending(false);
    setSound(false);
    setI((current) => (current + 1) % items.length);
  }, [advancePending, hovering, focused, paused, pageVisible, items.length]);
  function select(index: number) {
    setAdvancePending(false);
    setSound(false);
    setI(index);
  }
  if (!it) return null;
  const artwork = img(it.backdrop_path, "w1280");
  const titlePath = `/title/${kindOf(it)}/${it.id}`;
  return (
    <section className="hero featured" aria-label="Featured titles"
      onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}>
      <div className="featured-art" key={titlePath} aria-hidden="true">
        {loadedArt !== artwork && <div className="featured-skeleton" />}
        <img className={loadedArt === artwork ? "art-ready" : ""} src={artwork} alt=""
          fetchPriority={active === 0 ? "high" : "auto"} onLoad={() => setLoadedArt(artwork)} />
        <FeaturedTrailer item={it} enabled={!paused && pageVisible} muted={!sound} onComplete={items.length > 1 ? requestAdvance : undefined} onPlaying={setTrailerPlaying} />
      </div>
      <button type="button" className="trailer-tap" hidden={!trailerPlaying} aria-expanded={!collapsed}
        aria-label={collapsed ? "Show title details" : "Hide title details"} onClick={() => setDetailsOpen((open) => !open)} />
      <div className="featured-copy" key={titlePath}>
        <HeroHeading kind={kindOf(it)} id={it.id} title={titleOf(it)} />
        <div className={`featured-details${collapsed ? " is-collapsed" : ""}`} ref={detailsRef}>
          <div>
            {it.overview && <FeaturedSynopsis text={it.overview} />}
            <p className="featured-meta">
              <RatingLink kind={kindOf(it)} id={it.id} title={titleOf(it)} rating={it.vote_average} /> {yearOf(it)}
              <NewTag date={it.release_date || it.first_air_date} />
              <span className="featured-kind">Featured {kindOf(it) === "tv" ? "series" : "movie"}</span>
            </p>
          </div>
        </div>
        <div className="featured-actions">
          <Link className="btn play hero-watch" to={`${titlePath}?play=1`}><span className="play-symbol" aria-hidden="true" />Watch Now</Link>
          <Link className="btn ghost hero-details" to={titlePath}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5v.5" strokeLinecap="round" /></svg>
            Details
          </Link>
          <ShareTitle path={titlePath} title={titleOf(it)} iconOnly />
          {!paused && <button type="button" className="sound-toggle" onClick={() => setSound((current) => !current)}
            aria-label={sound ? "Mute trailer" : "Unmute trailer"} title={sound ? "Mute trailer" : "Unmute trailer"}>
            <SoundIcon on={sound} />
          </button>}
        </div>
      </div>
      <div className="dots">
        {items.length > 1 && <button className="carousel-toggle" onClick={() => select((active + items.length - 1) % items.length)} aria-label="Previous featured title">‹</button>}
        {items.map((item, n) => <button key={`${kindOf(item)}/${item.id}`} className={n === active ? "on" : ""} onClick={() => select(n)} aria-current={n === active ? "true" : undefined} aria-label={`Show ${titleOf(item)}`} />)}
        {items.length > 1 && <button className="carousel-toggle" onClick={() => select((active + 1) % items.length)} aria-label="Next featured title">›</button>}
        <button className="carousel-toggle" onClick={() => setPaused(!paused)} aria-label={paused ? "Resume carousel" : "Pause carousel"}>{paused ? "▶" : "Ⅱ"}</button>
      </div>
    </section>
  );
}

export default function Home() {
  const trending = useFetch<Page>("/trending/all?window=week");
  const historyEntries = history.use();
  const { hiddenContinue = [] } = prefs.use();
  const resumedTitles = new Set<string>(hiddenContinue);
  const hist = historyEntries.filter((entry) => {
    const key = titleKey(entry);
    if (resumedTitles.has(key)) return false;
    resumedTitles.add(key);
    return !isComplete(entry);
  });
  const saved = watchlist.use();
  
  return (
    <>
      {trending.error && <p className="empty" role="status">Trending titles are temporarily unavailable. <button className="btn ghost" onClick={trending.retry}>Try again</button></p>}
      {trending.loading && <HeroSkeleton featured />}
      <Hero items={(trending.data?.results ?? []).filter((x) => x.backdrop_path).slice(0, 6)} />
      {hist.length > 0 && <Rail title="Continue Watching" subtitle="Pick up right where you left off" more="/library?view=history" moreLabel="History" items={hist.map((h) => ({ id: h.id, media_type: h.kind, title: h.title, name: h.title, poster_path: h.poster }))} linkTo={(_, index) => resumePath(hist[index])} progress={hist} onDismiss={(index) => setContinueWatching(hist[index], false)} />}
      <Rail title="My Watchlist" items={saved.map((item) => ({ id: item.id, media_type: item.kind, title: item.title, poster_path: item.poster }))} />
      <Rail title="Trending This Week" items={trending.data?.results ?? []} />
      <section className="row"><h2>Explore movies by genre</h2><GenreLinks kind="movie" /></section>
      <Row title="Popular Movies" path="/list/movie/popular" kind="movie" more="/movies?collection=popular" />
      <Row title="Top Rated Movies" path="/list/movie/top_rated" kind="movie" more="/movies?collection=top_rated" />
      <Row title="Now Playing" path="/list/movie/now_playing" kind="movie" more="/movies?collection=now_playing" />
      <Row title="Upcoming" path="/list/movie/upcoming" kind="movie" more="/movies?collection=upcoming" />
      <section className="row"><h2>Explore TV by genre</h2><GenreLinks kind="tv" /></section>
      <Row title="Popular TV" path="/list/tv/popular" kind="tv" more="/tv?collection=popular" />
      <Row title="Top Rated TV" path="/list/tv/top_rated" kind="tv" more="/tv?collection=top_rated" />
      <Row title="Popular Anime" path="/anime/tv" kind="tv" more="/anime" />
      <Row title="On The Air" path="/list/tv/on_the_air" kind="tv" more="/tv?collection=on_the_air" />
    </>
  );
}
