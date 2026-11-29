import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Card from "../components/Card";
import Hero from "../components/Hero";
import Pagination from "../components/Pagination";
import Row from "../components/Row";
import { HeroSkeleton, LoadingState, PosterSkeletons } from "../components/Skeleton";
import { Page } from "../lib/api";
import { catalogue, CatalogueKind } from "../lib/catalogue";
import { useFetch } from "../lib/useFetch";

const sorts = [
  ["popularity.desc", "Popular"], ["vote_average.desc", "Top rated"],
  ["primary_release_date.desc", "Newest"], ["primary_release_date.asc", "Oldest first"],
  ["vote_count.desc", "Most voted"],
];
const descriptions: Record<CatalogueKind, string> = {
  movie: "Browse popular, top-rated and upcoming movies from TMDB.",
  tv: "Browse popular, top-rated and currently airing TV shows from TMDB.",
};
const years = Array.from({ length: 27 }, (_, index) => new Date().getFullYear() + 1 - index);

function CatalogueResults({ apiPath, criteria, kind, label, page, pathTo }: {
  apiPath: string; criteria: string; kind: CatalogueKind; label: string; page: number; pathTo: (page: number) => string;
}) {
  const { data, loading, error, retry } = useFetch<Page>(`${apiPath}?page=${page}&${criteria}`);
  return <>
    {loading && <LoadingState label={`Loading ${label}`}><PosterSkeletons /></LoadingState>}
    {error && <p className="empty">This catalogue is temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {data && <>
      {data.results.length ? <div className="grid">{data.results.map((item) => <Card key={item.id} item={item} kind={kind} />)}</div>
        : <p className="empty">No titles match these filters.</p>}
      <Pagination label={`${label} pages`} page={page} total={Math.min(data.total_pages, 500)} pathTo={pathTo} />
    </>}
  </>;
}

export default function Browse({ kind }: { kind: CatalogueKind }) {
  const [params, setParams] = useSearchParams();
  const { path, label, collections } = catalogue[kind];
  const requestedCollection = params.get("collection") ?? "";
  const collectionName = Object.entries(collections).find(([key]) => key === requestedCollection)?.[1];
  const collection = collectionName ? requestedCollection : "";
  const genre = params.get("genre") || "";
  const sort = params.get("sort") || "popularity.desc";
  const year = params.get("year") || "";
  const minimum = params.get("min") || "";
  const requested = Number(params.get("page"));
  const page = Number.isInteger(requested) && requested >= 1 && requested <= 500 ? requested : 1;
  const title = collectionName ?? (kind === "tv" ? "TV Shows" : "Movies");
  const filtered = !!(collection || genre || year || minimum || params.has("sort") || page > 1);
  const hero = useFetch<Page>(`/trending/${kind}?window=week`);
  const genres = useFetch<{ genres: { id: number; name: string }[] }>(collection ? null : `/genres/${kind}`);
  const sortKey = kind === "tv" ? sort.replace("primary_release_date.", "first_air_date.") : sort;
  const criteria = new URLSearchParams({ sort: sortKey, genre, year, minRating: minimum }).toString();
  const apiPath = collection ? `/list/${kind}/${collection}` : `/discover/${kind}`;
  const featured = (hero.data?.results ?? []).filter((item) => item.backdrop_path).slice(0, 6).map((item) => ({ ...item, media_type: kind }));

  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · Keyframe`;
    return () => { document.title = previous; };
  }, [title]);

  function set(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    setParams(next);
  }

  function pathTo(target: number) {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete("page");
    else next.set("page", String(target));
    const query = next.toString();
    return query ? `${path}?${query}` : path;
  }

  return <>
    {hero.loading && <HeroSkeleton featured />}
    <Hero items={featured} />
    <div className="page catalogue-page">
      <h1>{title}</h1>
      <p className="sub">{descriptions[kind]}</p>
      <div className="filters" role="group" aria-label={`${label} collections`}>
        <button className={!collection ? "on" : ""} aria-pressed={!collection} onClick={() => set("collection", "")}>Discover</button>
        {Object.entries(collections).map(([key, name]) => <button key={key} className={key === collection ? "on" : ""} aria-pressed={key === collection} onClick={() => set("collection", key)}>{name}</button>)}
      </div>
    </div>
    {!filtered && Object.entries(collections).map(([key, name]) => (
      <Row key={key} title={name} path={`/list/${kind}/${key}`} kind={kind} more={`${path}?collection=${key}`} />
    ))}
    <div className="page catalogue-page">
      {!filtered && <h2>Browse all {label.toLowerCase()}</h2>}
      {!collection && <>
        <div className="filters">
          <select value={genre} onChange={(event) => set("genre", event.target.value)} aria-label="Genre"><option value="">All genres</option>{genres.data?.genres.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
          <select value={sort} onChange={(event) => set("sort", event.target.value)} aria-label="Sort">{sorts.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
          <select value={year} onChange={(event) => set("year", event.target.value)} aria-label="Release year"><option value="">Any year</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <select value={minimum} onChange={(event) => set("min", event.target.value)} aria-label="Minimum rating"><option value="">Any rating</option>{[5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}+ ★</option>)}</select>
          {!!(genre || year || minimum || params.has("sort")) && <button onClick={() => setParams({})}>Reset filters</button>}
        </div>
        {genres.error && <p className="sub">The full genre list is unavailable. <button className="btn ghost" onClick={genres.retry}>Retry genres</button></p>}
      </>}
      <CatalogueResults apiPath={apiPath} criteria={criteria} kind={kind} label={title} page={page} pathTo={pathTo} />
    </div>
  </>;
}
