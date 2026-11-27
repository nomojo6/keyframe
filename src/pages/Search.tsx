import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Item, Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Card from "../components/Card";
import { addRecent, clearRecent, prefs } from "../lib/store";

export default function Search() {
  const [sp] = useSearchParams();
  const q = sp.get("q") || "";
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "movie" | "tv" | "person">("all");
  const [acc, setAcc] = useState<Item[]>([]);
  const { recent } = prefs.use();
  const { data, loading, error } = useFetch<Page>(q ? `/search?q=${encodeURIComponent(q)}&page=${page}` : null);
  useEffect(() => { setPage(1); setAcc([]); if (q) addRecent(q); }, [q]);
  useEffect(() => { if (data) setAcc((a) => (data.page === 1 ? data.results : [...a, ...data.results])); }, [data]);
  const shown = acc.filter((i) => filter === "all" || i.media_type === filter);
  return (
    <div className="page">
      <h1>{q ? `Results for “${q}”` : "Search"}</h1>
      {!q && recent.length > 0 && <p className="chips">Recent: {recent.map((r) => <Link key={r} to={`/search?q=${encodeURIComponent(r)}`}>{r}</Link>)} <button onClick={clearRecent}>clear</button></p>}
      <div className="filters">{(["all", "movie", "tv", "person"] as const).map((f) => <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>{f === "all" ? "All" : f === "tv" ? "TV" : f === "movie" ? "Movies" : "People"}</button>)}</div>
      {error && <p className="empty">{error}</p>}
      {q && !loading && !shown.length && <p className="empty">No results.</p>}
      <div className="grid">{shown.map((i) => <Card key={`${i.media_type}${i.id}`} item={i} />)}</div>
      {data && page < data.total_pages && <button className="btn center" disabled={loading} onClick={() => setPage((p) => p + 1)}>Load more</button>}
    </div>
  );
}
