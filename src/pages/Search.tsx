import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { get, Item, Page, titleOf } from "../lib/api";
import Card from "../components/Card";
import { addRecent, clearRecent, prefs } from "../lib/store";

const categories = [
  ["all", "All"], ["movie", "Movies"], ["tv", "TV"], ["person", "People"],
] as const;
const suggestions = ["Interstellar", "Breaking Bad", "The Dark Knight"];

type SearchKind = (typeof categories)[number][0];

function SearchResults({ query, filter, setFilter }: { query: string; filter: SearchKind; setFilter: (kind: SearchKind) => void }) {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [sort, setSort] = useState("relevance");
  const [items, setItems] = useState<Item[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => { addRecent(query); }, [query]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    get<Page>(`/search?${new URLSearchParams({ q: query, page: String(page), type: filter })}`).then((data) => {
      if (!active) return;
      setTotalPages(Math.min(data.total_pages, 500));
      setItems((previous) => {
        const merged = page === 1 ? data.results : [...previous, ...data.results];
        return [...new Map(merged.map((item) => [`${item.media_type}/${item.id}`, item])).values()];
      });
    }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, query, retry, filter]);

  const shown = [...items];
  if (sort === "title") shown.sort((a, b) => titleOf(a).localeCompare(titleOf(b)));
  if (sort === "rating") shown.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));

  return <>
    <div className="filters" role="group" aria-label="Search result filters">
      {categories.map(([value, label]) => <button key={value} aria-pressed={filter === value} className={filter === value ? "on" : ""} onClick={() => setFilter(value)}>{label}</button>)}
      <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort loaded results">
        <option value="relevance">Most relevant</option><option value="title">Title A–Z</option><option value="rating">Highest rated</option>
      </select>
    </div>
    <p role="status" className="sub">{loading ? "Loading search results…" : `${shown.length} results shown`}</p>
    {failed && <p className="empty">Search is temporarily unavailable. <button className="btn ghost" onClick={() => setRetry((current) => current + 1)}>Try again</button></p>}
    {!failed && !loading && !shown.length && <p className="empty">No matches for “{query}”. <Link to="/search">Clear search</Link></p>}
    <div className="grid" aria-busy={loading}>
      {loading && !items.length && Array.from({ length: 8 }, (_, index) => <div key={index} className="sk" />)}
      {shown.map((item) => <Card key={`${item.media_type}/${item.id}`} item={item} />)}
    </div>
    {page < totalPages && !failed && <button className="btn center" disabled={loading} onClick={() => setPage((current) => current + 1)}>Load more</button>}
  </>;
}

function SearchForm({ query, submit }: { query: string; submit: (query: string) => void }) {
  const [value, setValue] = useState(query);
  function search(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) submit(value.trim());
  }
  return <form className="search-page-form filters" role="search" onSubmit={search}>
    <input type="search" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => {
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
  const filter = categories.find(([kind]) => kind === rawType)?.[0] ?? "all";
  function changeSearch(nextQuery: string, nextFilter: SearchKind) {
    setParams(nextFilter === "all" ? { q: nextQuery } : { q: nextQuery, type: nextFilter });
  }
  const { recent } = prefs.use();
  useEffect(() => {
    const previous = document.title;
    document.title = query ? `Search: ${query} · KeyFrame` : "Search · KeyFrame";
    return () => { document.title = previous; };
  }, [query]);
  return <div className="page">
    <h1>{query ? `Results for “${query}”` : "Search"}</h1>
    <SearchForm key={query} query={query} submit={(value) => changeSearch(value, filter)} />
    {query ? <SearchResults key={`${query}/${filter}`} query={query} filter={filter} setFilter={(kind) => changeSearch(query, kind)} /> : <>
      {!!recent.length && <section>
        <h2>Recent searches</h2>
        <div className="chips">{recent.map((term) => <Link key={term} to={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)} <button onClick={clearRecent}>Clear recent searches</button></div>
      </section>}
      <section>
        <h2>Try searching for</h2>
        <div className="chips">{suggestions.map((term) => <Link key={term} to={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)}</div>
      </section>
    </>}
  </div>;
}
