import Rating from "./Rating";
import { useHideNav } from "../lib/useHideNav";
import ShareTitle from "./ShareTitle";
import NewTag from "./NewTag";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Item, img, kindOf, titleOf, yearOf } from "../lib/api";
import { prefersQuietPreviews, usePageVisible } from "../lib/usePageVisible";
import { useFetch } from "../lib/useFetch";
import FeaturedSynopsis from "./FeaturedSynopsis";
import HeroHeading from "./HeroHeading";
import HeroTrailer from "./HeroTrailer";
import YouTubeHeroTrailer, { findTrailer, TitleVideos } from "./YouTubeHeroTrailer";
import { watchPath } from "../lib/store";
import { usePhone } from "../lib/useMediaQuery";
import { useInView } from "../lib/useInView";
import { loadLogo, seedLogo } from "../lib/logos";

/** How long a title stays up when no trailer is playing (none exists, it failed to start, or trailers are off). */
const titleDwell = 14000;

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" />
      {on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <path d="m22 9-6 6M16 9l6 6" stroke="#fc1c04" />}
    </svg>
  );
}

function FeaturedTrailer({ item, enabled, muted, onComplete, onPlaying, onExpect, onProgress, onFail }: { item: Item; enabled: boolean; muted: boolean; onComplete?: () => void; onPlaying?: (playing: boolean) => void; onExpect?: (expected: boolean) => void; onProgress?: (fraction: number) => void; onFail?: () => void }) {
  const { data } = useFetch<{ url: string | null }>(enabled ? `/hero-trailer/${kindOf(item)}/${item.id}` : null);
  const { data: title } = useFetch<TitleVideos>(enabled ? `/title/${kindOf(item)}/${item.id}` : null);
  const youtube = findTrailer(title);
  const expected = enabled && !!(youtube || data?.url);
  useEffect(() => { onExpect?.(expected); return () => onExpect?.(false); }, [expected, onExpect]);
  if (enabled && youtube && !data?.url) return <YouTubeHeroTrailer videoId={youtube} muted={muted} onComplete={onComplete} onPlaying={onPlaying} onProgress={onProgress} onFail={onFail} />;
  return <HeroTrailer src={data?.url ?? null} enabled={enabled} muted={muted} onComplete={onComplete} onPlaying={onPlaying} onProgress={onProgress} onFail={onFail} />;
}

export default function Hero({ items }: { items: Item[] }) {
  const [i, setI] = useState(0);
  const [paused] = useState(prefersQuietPreviews);
  const [sound, setSound] = useState(false);
  const [loadedArt, setLoadedArt] = useState("");
  const pageVisible = usePageVisible();
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [advancePending, setAdvancePending] = useState(false);
  const phone = usePhone();
  const logoKeys = items.map((item) => `${kindOf(item)}/${item.id}/${item.logo_path ?? ""}`).join(",");
  // Seed before the first title renders, so it never asks for a logo the server already sent.
  useMemo(() => {
    for (const item of items) {
      if (item.logo_path !== undefined) seedLogo(kindOf(item) === "tv" ? "tv" : "movie", item.id, item.logo_path);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logoKeys]);
  useEffect(() => {
    for (const item of items) if (item.logo_path === undefined) void loadLogo(kindOf(item) === "tv" ? "tv" : "movie", item.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logoKeys]);
  const [heroRef, inView] = useInView<HTMLElement>();
  useEffect(() => { if (!inView) setSound(false); }, [inView]);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [trailerExpected, setTrailerExpected] = useState(false);
  const [trailerProgress, setTrailerProgress] = useState(0);
  useEffect(() => { setTrailerProgress(0); }, [i]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const idle = useHideNav(trailerPlaying);
  const collapsed = trailerPlaying && (idle === null ? !detailsOpen : idle);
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
    if (paused || !pageVisible || items.length < 2 || trailerPlaying) return;
    const timer = window.setTimeout(requestAdvance, titleDwell);
    return () => window.clearTimeout(timer);
  }, [active, paused, pageVisible, trailerPlaying, items.length, requestAdvance]);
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
  const fill = trailerProgress > 0 ? "trailer" : trailerExpected ? "waiting" : "dwell";
  const artwork = img(it.backdrop_path, "w1280");
  const titlePath = `/title/${kindOf(it)}/${it.id}`;
  return (
    <section className="hero featured" aria-label="Featured titles" ref={heroRef}
      onMouseEnter={() => setHovering(window.matchMedia("(hover: hover)").matches)} onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}>
      <div className="featured-art" key={titlePath} aria-hidden="true">
        {loadedArt !== artwork && <div className="featured-skeleton" />}
        <img className={loadedArt === artwork ? "art-ready" : ""} src={artwork} alt=""
          fetchPriority={active === 0 ? "high" : "auto"} onLoad={() => setLoadedArt(artwork)} />
        <FeaturedTrailer item={it} enabled={!paused && pageVisible && !phone && inView} muted={!sound} onComplete={items.length > 1 ? requestAdvance : undefined} onPlaying={setTrailerPlaying} onExpect={setTrailerExpected} onProgress={setTrailerProgress} onFail={() => setTrailerExpected(false)} />
      </div>
      <button type="button" className="trailer-tap" hidden={!trailerPlaying || idle !== null} aria-expanded={!collapsed}
        aria-label={collapsed ? "Show title details" : "Hide title details"} onClick={() => setDetailsOpen((open) => !open)} />
      <div className="featured-copy" key={titlePath}>
        <HeroHeading kind={kindOf(it)} id={it.id} title={titleOf(it)} />
        <div className={`featured-details${collapsed ? " is-collapsed" : ""}`} ref={detailsRef}>
          <div>
            {it.overview && <FeaturedSynopsis text={it.overview} />}
            <p className="featured-meta">
              <span className="featured-kind">Featured</span>
              <Rating title={titleOf(it)} rating={it.vote_average} /> {yearOf(it)}
              <NewTag date={it.release_date || it.first_air_date} />
            </p>
          </div>
        </div>
        <div className="featured-actions">
          <Link className="btn play hero-watch" to={kindOf(it) === "tv" ? watchPath("tv", it.id, 1, 1) : watchPath("movie", it.id)}><span className="play-symbol" aria-hidden="true" />Watch Now</Link>
          <Link className="btn ghost hero-details" to={titlePath}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5v.5" strokeLinecap="round" /></svg>
            Details
          </Link>
          <ShareTitle path={titlePath} title={titleOf(it)} iconOnly />
          {!paused && !phone && <button type="button" className="sound-toggle" onClick={() => setSound((current) => !current)}
            aria-label={sound ? "Mute trailer" : "Unmute trailer"} title={sound ? "Mute trailer" : "Unmute trailer"}>
            <SoundIcon on={sound} />
          </button>}
        </div>
      </div>
      <div className="dots">
        {items.map((item, n) => <button key={`${kindOf(item)}/${item.id}`} className={n === active ? "on" : ""} onClick={() => select(n)} aria-current={n === active ? "true" : undefined} aria-label={`Show ${titleOf(item)}`}>
          {n === active && <span key={i} className={`dot-fill ${fill}`} aria-hidden="true"
            style={fill === "trailer" ? { transform: `scaleX(${trailerProgress})` } : fill === "waiting" ? { transform: "scaleX(0)" } : { animationDuration: `${titleDwell}ms` }} />}
        </button>)}
      </div>
    </section>
  );
}
