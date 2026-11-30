import { HeroSkeleton } from "../components/Skeleton";
import Hero from "../components/Hero";
import { Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { GenreLinks } from "../components/CatalogueLinks";
import Row, { Rail } from "../components/Row";
import BrandTiles from "../components/BrandTiles";
import { history, isComplete, prefs, resumePath, setContinueWatching, titleKey, watchlist } from "../lib/store";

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
      {hist.length > 0 && <Rail title="Continue Watching" subtitle="Pick up right where you paused" more="/library?view=history" moreLabel="History" items={hist.map((h) => ({ id: h.id, media_type: h.kind, title: h.title, name: h.title, poster_path: h.poster }))} linkTo={(_, index) => resumePath(hist[index])} progress={hist} onDismiss={(index) => setContinueWatching(hist[index], false)} />}
      <Rail title="My Watchlist" items={saved.map((item) => ({ id: item.id, media_type: item.kind, title: item.title, poster_path: item.poster }))} />
      <section className="row"><h2>Explore movies by genre</h2><GenreLinks kind="movie" /></section>
      <Rail title="Trending This Week" items={trending.data?.results ?? []} />
      <BrandTiles title="Studios" group="studios" />
      <BrandTiles title="Streaming services & networks" group="networks" />
      <BrandTiles title="Franchises" group="franchises" more="/franchises" />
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
