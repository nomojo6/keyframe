import { LoadingState, PosterSkeletons } from "../components/Skeleton";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Item, Page } from "../lib/api";
import { catalogue, CatalogueKind } from "../lib/catalogue";
import { useFetch } from "../lib/useFetch";
import Card from "../components/Card";
import { GenreLinks } from "../components/CatalogueLinks";

const sorts = [
  ["popularity.desc", "Popular"], ["vote_average.desc", "Top rated"],
  ["primary_release_date.desc", "Newest"], ["primary_release_date.asc", "Oldest first"],
  ["vote_count.desc", "Most voted"],
];

function CatalogueResults({ path, criteria, kind, layout }: { path: string; criteria: string; kind: CatalogueKind; layout: "grid" | "list" }) {
  const [page, setPage] = useState(1);
  const [earlier, setEarlier] = useState<Item[]>([]);
  const { data, loading, error, retry } = useFetch<Page>(`${path}?page=${page}&${criteria}`);
  const items = [...new Map([...earlier, ...(data?.results ?? [])].map((item) => [item.id, item])).values()];

  return <>
    {error && <p className="empty">This catalogue is temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {loading && !items.length && <LoadingState label="Loading titles"><PosterSkeletons layout={layout} /></LoadingState>}
    {!loading && !error && !items.length && <p className="empty">No titles match these filters.</p>}
    {!!items.length && <p className="sub" role="status">{items.length} titles shown{loading ? " · Loading more…" : ""}</p>}
    <div className={layout === "list" ? "catalogue-list" : "grid"} aria-busy={loading}>{items.map((item) => <Card key={item.id} item={item} kind={kind} />)}</div>
    {data && page < Math.min(data.total_pages, 500) && <button className="btn center" onClick={() => { setEarlier(items); setPage((current) => current + 1); }}>Load more</button>}
  </>;
}

export default function Browse({ kind }: { kind: CatalogueKind }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { path, label, collections } = catalogue[kind];
  const requestedCollection = params.get("collection") ?? "";
  const collectionName = Object.entries(collections).find(([key]) => key === requestedCollection)?.[1];
  const collection = collectionName ? requestedCollection : "";
  const layout = params.get("layout") === "list" ? "list" : "grid";
  const genre = params.get("genre") || "";
  const sort = params.get("sort") || "popularity.desc";
  const year = params.get("year") || "";
  const minimum = params.get("min") || "";
  const title = collectionName ?? label;
  const genres = useFetch<{ genres: { id: number; name: string }[] }>(collection ? null : `/genres/${kind}`);
  const sortKey = kind === "tv" ? sort.replace("primary_release_date.", "first_air_date.") : sort;
  const criteria = new URLSearchParams({ sort: sortKey, genre, year, minRating: minimum }).toString();
  const apiPath = collection ? `/list/${kind}/${collection}` : `/discover/${kind}`;

  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · KeyFrame`;
    return () => { document.title = previous; };
  }, [title]);

  function search(event: FormEvent) {
    event.preventDefault();
    if (query.trim()) navigate(`/search?${new URLSearchParams({ q: query.trim(), type: kind })}`);
  }

  function setFilter(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  return <div className="page">
    <h1>{title}</h1>
    <form className="filters catalogue-search" role="search" aria-label={`Search ${label.toLowerCase()}`} onSubmit={search}>
      <input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} value={query} onChange={(event) => setQuery(event.target.value)} />
      <button type="submit" disabled={!query.trim()}>Search</button>
    </form>
    <nav className="chips" aria-label={`${label} collections`}>
      <Link to={path} aria-current={!collection ? "page" : undefined}>Browse all</Link>
      {Object.entries(collections).map(([key, name]) => <Link key={key} to={`${path}?collection=${key}`} aria-current={key === collection ? "page" : undefined}>{name}</Link>)}
    </nav>
    {!collection && <>
      <GenreLinks kind={kind} />
      <div className="filters">
        <select value={genre} onChange={(event) => setFilter("genre", event.target.value)} aria-label="Genre"><option value="">All genres</option>{genres.data?.genres.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
        <select value={sort} onChange={(event) => setFilter("sort", event.target.value)} aria-label="Sort">{sorts.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        <input type="number" placeholder="Year" value={year} onChange={(event) => setFilter("year", event.target.value)} aria-label="Year" />
        <select value={minimum} onChange={(event) => setFilter("min", event.target.value)} aria-label="Minimum rating"><option value="">Any rating</option>{[5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}+ ★</option>)}</select>
        {!!(genre || year || minimum || params.has("sort")) && <button onClick={() => setParams(layout === "list" ? { layout } : {})}>Reset filters</button>}
      </div>
      {genres.error && <p className="sub">The full genre list is unavailable. <button className="btn ghost" onClick={genres.retry}>Retry genres</button></p>}
    </>}
    <div className="filters catalogue-layout" role="group" aria-label="Result layout">
      <button aria-pressed={layout === "grid"} className={layout === "grid" ? "on" : ""} onClick={() => setFilter("layout", "")}>Grid</button>
      <button aria-pressed={layout === "list"} className={layout === "list" ? "on" : ""} onClick={() => setFilter("layout", "list")}>List</button>
    </div>
    <CatalogueResults layout={layout} key={`${apiPath}?${criteria}`} path={apiPath} criteria={criteria} kind={kind} />
  </div>;
}
