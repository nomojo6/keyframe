import { ChipIcon } from "./Browse";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Card from "../components/Card";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import Row from "../components/Row";
import { HeroSkeleton, LoadingState, PosterSkeletons } from "../components/Skeleton";
import { Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";

const rails = [["popular", "Popular"], ["rated", "Top rated"], ["recent", "Newest"]] as const;

export default function Anime() {
  const [params, setParams] = useSearchParams();
  const kind = params.get("type") === "movie" ? "movie" : "tv";
  const year = params.get("year") ?? "";
  const season = year ? params.get("season") ?? "" : "";
  const sort = params.get("sort") === "rated" ? "rated" : params.get("sort") === "recent" ? "recent" : "popular";
  const requested = Number(params.get("page"));
  const page = Number.isInteger(requested) && requested >= 1 && requested <= 500 ? requested : 1;
  const filtered = !!(year || sort !== "popular" || page > 1);
  const request = new URLSearchParams({ year, season, sort, page: String(page) });
  const { data, loading, error, retry } = useFetch<Page>(`/anime/${kind}?${request}`);
  const hero = useFetch<Page>(`/anime/${kind}?sort=popular&page=1`);
  const featured = (hero.data?.results ?? []).filter((item) => item.backdrop_path).slice(0, 6);
  const label = kind === "movie" ? "anime movies" : "anime series";

  useEffect(() => {
    const previous = document.title;
    document.title = "Anime · Keyframe";
    return () => { document.title = previous; };
  }, []);

  function set(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name === "year" && !value) next.delete("season");
    next.delete("page");
    setParams(next);
  }

  function railLink(railSort: string) {
    const next = new URLSearchParams(kind === "movie" ? { type: "movie" } : {});
    if (railSort !== "popular") next.set("sort", railSort);
    const query = next.toString();
    return query ? `/anime?${query}` : "/anime";
  }

  return <>
    {hero.loading && <HeroSkeleton featured />}
    <Hero items={featured} />
    <div className="page catalogue-page anime-catalogue">
      <h1>Anime</h1>
      <p className="sub">Browse Japanese animated films and series.</p>
      <div className="filters" role="group" aria-label="Anime format">
        <button className={kind === "tv" ? "on" : ""} aria-pressed={kind === "tv"} onClick={() => set("type", "")}><ChipIcon name="series" />Series</button>
        <button className={kind === "movie" ? "on" : ""} aria-pressed={kind === "movie"} onClick={() => set("type", "movie")}><ChipIcon name="now_playing" />Movies</button>
      </div>
    </div>
    {!filtered && rails.map(([railSort, name]) => (
      <Row key={railSort} title={`${name} ${label}`} path={`/anime/${kind}?sort=${railSort}`} kind={kind} more={railLink(railSort)} />
    ))}
    <div className="page catalogue-page anime-catalogue">
      {!filtered && <h2>Browse all {label}</h2>}
      <div className="filters">
        <select value={year} aria-label="Release year" onChange={(event) => set("year", event.target.value)}>
          <option value="">Any year</option>
          {Array.from({ length: 27 }, (_, index) => new Date().getFullYear() + 1 - index).map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select value={season} aria-label="Release season" disabled={!year} onChange={(event) => set("season", event.target.value)}>
          <option value="">Any season</option><option value="winter">Winter</option><option value="spring">Spring</option>
          <option value="summer">Summer</option><option value="fall">Fall</option>
        </select>
        <select value={sort} aria-label="Sort anime" onChange={(event) => set("sort", event.target.value === "popular" ? "" : event.target.value)}>
          <option value="popular">Popular</option><option value="rated">Top rated</option><option value="recent">Newest</option>
        </select>
        {(year || sort !== "popular") && <button onClick={() => setParams(kind === "movie" ? { type: "movie" } : {})}>Reset filters</button>}
      </div>
      {loading && <LoadingState label="Loading anime"><PosterSkeletons /></LoadingState>}
      {error && <p className="empty">Anime titles are temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
      {data && <>
        {data.results.length ? <div className="grid">{data.results.map((item) => <Card key={item.id} item={item} kind={kind} />)}</div>
          : <p className="empty">No anime titles match these filters.</p>}
        <Pagination label="Anime pages" page={page} total={Math.min(data.total_pages, 500)} pathTo={(target) => {
          const next = new URLSearchParams(params);
          if (target === 1) next.delete("page");
          else next.set("page", String(target));
          return `/anime?${next}`;
        }} />
      </>}
    </div>
  </>;
}
