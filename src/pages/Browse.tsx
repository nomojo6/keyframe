import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Item, Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Card from "../components/Card";

const SORTS: [string, string][] = [["popularity.desc", "Popular"], ["vote_average.desc", "Top rated"], ["primary_release_date.desc", "Newest"], ["primary_release_date.asc", "Oldest first"], ["vote_count.desc", "Most voted"]];

export default function Browse({ kind }: { kind: "movie" | "tv" }) {
  const [sp, setSp] = useSearchParams();
  const genre = sp.get("genre") || "", sort = sp.get("sort") || "popularity.desc", year = sp.get("year") || "", min = sp.get("min") || "";
  const [pages, setPages] = useState<Item[]>([]);
  const [page, setPage] = useState(1);
  const genres = useFetch<{ genres: { id: number; name: string }[] }>(`/genres/${kind}`);
  const sortParam = kind === "tv" ? sort.replace("primary_release_date.", "first_air_date.") : sort;
  const q = `/discover/${kind}?page=${page}&sort=${sortParam}&genre=${genre}&year=${year}&minRating=${min}`;
  const { data, loading, error } = useFetch<Page>(q);
  useEffect(() => { setPages([]); setPage(1); }, [kind, genre, sort, year, min]);
  useEffect(() => { if (data) setPages((p) => (data.page === 1 ? data.results : [...p, ...data.results.filter((r) => !p.some((x) => x.id === r.id))])); }, [data]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); };
  return (
    <div className="page">
      <h1>{kind === "tv" ? "TV Shows" : "Movies"}</h1>
      <div className="filters">
        <select value={genre} onChange={(e) => set("genre", e.target.value)} aria-label="Genre"><option value="">All genres</option>{genres.data?.genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <select value={sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <input type="number" placeholder="Year" value={year} onChange={(e) => set("year", e.target.value)} aria-label="Year" />
        <select value={min} onChange={(e) => set("min", e.target.value)} aria-label="Minimum rating"><option value="">Any rating</option>{[5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}+ ★</option>)}</select>
        {!!sp.size && <button onClick={() => setSp({})}>Reset filters</button>}
      </div>
      {error && <p className="empty">{error}</p>}
      {loading && !pages.length && <div className="grid" role="status" aria-label="Loading titles">{Array.from({ length: 8 }, (_, index) => <div key={index} className="sk" />)}</div>}
      {!loading && !error && !pages.length && <p className="empty">No titles match these filters.</p>}
      {!!pages.length && <p className="sub" role="status">{pages.length} titles shown</p>}
      <div className="grid">{pages.map((i) => <Card key={i.id} item={i} kind={kind} />)}</div>
      {data && page < Math.min(data.total_pages, 500) && <button className="btn center" disabled={loading} onClick={() => setPage((p) => p + 1)}>{loading ? "Loading…" : "Load more"}</button>}
    </div>
  );
}
