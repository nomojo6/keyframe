import { LoadingState, PosterSkeletons } from "../components/Skeleton";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Item, Page, titleOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Pagination from "../components/Pagination";
import Card from "../components/Card";
import RecentSearches from "../components/RecentSearches";
import { addRecent } from "../lib/store";

const categories = [
  ["all", "All"], ["movie", "Movies"], ["tv", "TV"], ["person", "People"],
] as const;
const suggestions = ["Interstellar", "Breaking Bad", "The Dark Knight"];

type SearchKind = (typeof categories)[number][0];

function SearchResults({ query, filter, setFilter, page, pathTo }: {
  query: string; filter: SearchKind; setFilter: (kind: SearchKind) => void; page: number; pathTo: (page: number) => string;
}) {
  const [sort, setSort] = useState("relevance");
  const results = useRef<HTMLElement>(null);
  const lastPage = useRef(page);
  const { data, loading, error, retry } = useFetch<Page>(`/search?${new URLSearchParams({ q: query, page: String(page), type: filter })}`);
  useEffect(() => { addRecent(query); }, [query]);
  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [page]);
  const shown = [...(data?.results ?? [])];
  if (sort === "title") shown.sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
  if (sort === "rating") shown.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));

  return <section className="search-results" ref={results} tabIndex={-1} aria-label="Search results">
    <div className="filters" role="group" aria-label="Search result filters">
      {categories.map(([value, label]) => <button key={value} aria-pressed={filter === value} className={filter === value ? "on" : ""} onClick={() => setFilter(value)}>{label}</button>)}
      <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort loaded results">
        <option value="relevance">Most relevant</option><option value="title">Title A–Z</option><option value="rating">Highest rated</option>
      </select>
    </div>
    {!loading && <p role="status" className="sub">{shown.length} results shown</p>}
    {error && <section className="empty"><h2>Unable to complete search</h2><button className="btn ghost" onClick={retry}>Try again</button></section>}
    {!error && !loading && !shown.length && <p className="empty">No matches for “{query}”. <Link to="/search">Clear search</Link></p>}
    {loading && <LoadingState label="Loading search results"><PosterSkeletons /></LoadingState>}
    <div className="grid" aria-busy={loading}>
      {shown.map((item) => <Card key={`${item.media_type}/${item.id}`} item={item} />)}
    </div>
    {data && <Pagination label="Search result pages" page={page} total={Math.min(data.total_pages, 500)} pathTo={pathTo} />}
  </section>;
}

function SearchForm({ query, submit }: { query: string; submit: (query: string) => void }) {
  const [value, setValue] = useState(query);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!query) input.current?.focus(); }, [query]);
  function search(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) submit(value.trim());
  }
  return <form className="search-page-form filters" role="search" onSubmit={search}>
    <input ref={input} type="search" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => {
      if (event.key === "Escape") setValue("");
    }} aria-label="Search movies, shows, and people" placeholder="Search movies, shows, and people" />
    <button type="submit" className="btn" disabled={!value.trim()}>Search</button>
    {query && <Link className="btn ghost" to="/search">Clear</Link>}
  </form>;
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const rawType = params.get("type");
  const requested = Number(params.get("page"));
  const page = Number.isInteger(requested) && requested >= 1 && requested <= 500 ? requested : 1;
  function pathTo(nextPage: number) {
    const next = new URLSearchParams(params);
    if (nextPage === 1) next.delete("page");
    else next.set("page", String(nextPage));
    return `/search?${next}`;
  }
  const filter = categories.find(([kind]) => kind === rawType)?.[0] ?? "all";
  function changeSearch(nextQuery: string, nextFilter: SearchKind) {
    setParams(nextFilter === "all" ? { q: nextQuery } : { q: nextQuery, type: nextFilter });
  }
  useEffect(() => {
    const previous = document.title;
    document.title = query ? `Search: ${query} · Keyframe` : "Search · Keyframe";
    return () => { document.title = previous; };
  }, [query]);
  return <div className="page">
    <h1>{query ? `Results for “${query}”` : "Search"}</h1>
    <SearchForm key={query} query={query} submit={(value) => changeSearch(value, filter)} />
    {query ? <SearchResults key={`${query}/${filter}`} query={query} filter={filter} page={page} pathTo={pathTo} setFilter={(kind) => changeSearch(query, kind)} /> : <>
      <RecentSearches allowClear />
      <section>
        <h2>Try searching for</h2>
        <div className="chips">{suggestions.map((term) => <Link key={term} to={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)}</div>
      </section>
    </>}
  </div>;
}
