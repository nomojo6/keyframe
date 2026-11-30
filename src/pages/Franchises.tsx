import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { img } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { LoadingState } from "../components/Skeleton";

interface Franchise { id: number; name: string; logo: string | null; art: string | null; count: number }

export default function Franchises() {
  const { data, loading, error, retry } = useFetch<{ results: Franchise[] }>("/franchises");
  const [query, setQuery] = useState("");
  const items = useMemo(() => (data?.results ?? []).filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase())), [data, query]);
  return <div className="page franchises-page">
    <Link className="brand-back" to="/">← Home</Link>
    <h1>Franchises</h1>
    <p className="sub">{data ? `${data.results.length} film series and universes.` : "Film series and universes."}</p>
    {data && <input className="franchise-filter" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a franchise" aria-label="Find a franchise" />}
    {loading && <LoadingState label="Loading franchises"><p className="sub">Gathering franchises…</p></LoadingState>}
    {error && <p className="empty">Franchises are unavailable right now. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {data && !items.length && <p className="empty">No franchise matches “{query}”.</p>}
    <div className="franchise-grid">{items.map((f) => <Link key={f.id} className="brand-tile is-franchise" to={`/brand/franchises/${f.id}`} aria-label={f.name}>
      {f.art && <img className="brand-art" loading="lazy" decoding="async" src={img(f.art, "w500")} alt="" />}
      {f.logo ? <img className="brand-logo is-color" loading="lazy" decoding="async" src={img(f.logo, "w300")} alt={f.name} /> : <span className="brand-name">{f.name}</span>}
      <span className="franchise-count">{f.count} films</span>
    </Link>)}</div>
  </div>;
}
