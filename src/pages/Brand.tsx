import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { get, img } from "../lib/api";
import type { Item } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Card from "../components/Card";
import { LoadingState, PosterSkeletons } from "../components/Skeleton";

interface BrandInfo { name: string; logo: string | null; art: string | null; overview: string; franchise: boolean }
interface TitlesPage { results: Item[]; page: number; total_pages: number; has_more: boolean }

const categories = [["all", "All"], ["movies", "Movies"], ["shows", "Shows"], ["animation", "Animation"], ["documentaries", "Documentaries"], ["shorts", "Short films"]] as const;
const sorts = [["popular", "Most popular"], ["newest", "Newest"], ["rated", "Top rated"]] as const;
type Cat = typeof categories[number][0];
type Sort = typeof sorts[number][0];

/** Everything tied to a studio, service or franchise: every film, show, animation, documentary and short, paged. */
export default function Brand() {
  const { group = "", id = "" } = useParams();
  const info = useFetch<BrandInfo>(`/brand/${group}/${id}`);
  const [cat, setCat] = useState<Cat>("all");
  const [sort, setSort] = useState<Sort>("popular");
  const [items, setItems] = useState<Item[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = useRef(0);

  function load(next: number, reset: boolean) {
    const token = ++run.current;
    setBusy(true); setFailed(false);
    get<TitlesPage>(`/brand/${group}/${id}/titles?cat=${cat}&sort=${sort}&page=${next}`).then((data) => {
      if (token !== run.current) return;
      setItems((current) => {
        const seen = new Set((reset ? [] : current).map((x) => `${x.media_type}${x.id}`));
        return [...(reset ? [] : current), ...data.results.filter((x) => !seen.has(`${x.media_type}${x.id}`))];
      });
      setPage(next); setMore(data.has_more); setBusy(false);
    }).catch(() => { if (token === run.current) { setFailed(true); setBusy(false); } });
  }
  useEffect(() => { setItems([]); setPage(0); setMore(true); load(1, true); }, [group, id, cat, sort]);   // eslint-disable-line react-hooks/exhaustive-deps

  const data = info.data;
  return <div className="page brand-page">
    <Link className="brand-back" to="/">← Home</Link>
    {info.error && <p className="empty">This collection is unavailable. <button className="btn ghost" onClick={info.retry}>Try again</button></p>}
    {data && <header className="brand-header">
      {data.logo ? <img className="brand-header-logo" src={img(data.logo, "w300")} alt={data.name} /> : <h1>{data.name}</h1>}
      {data.overview && <p className="sub">{data.overview}</p>}
    </header>}
    <div className="brand-controls">
      <div className="filters" role="group" aria-label="Category">
        {categories.map(([key, label]) => <button key={key} className={cat === key ? "on" : ""} aria-pressed={cat === key} onClick={() => setCat(key)}>{label}</button>)}
      </div>
      <label className="brand-sort">
        <span className="sr-only">Sort by</span>
        <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sort by">{sorts.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
      </label>
    </div>
    {busy && !items.length && <LoadingState label="Loading"><PosterSkeletons /></LoadingState>}
    {failed && <p className="empty">Couldn't load titles. <button className="btn ghost" onClick={() => load(Math.max(1, page + 1), page === 0)}>Try again</button></p>}
    {!busy && !failed && !items.length && <p className="empty">Nothing in this category yet.</p>}
    {items.length > 0 && <div className="grid">{items.map((item) => <Card key={`${item.media_type}${item.id}`} item={item} kind={item.media_type === "tv" ? "tv" : "movie"} />)}</div>}
    {items.length > 0 && more && <div className="brand-more"><button className="btn ghost" disabled={busy} onClick={() => load(page + 1, false)}>{busy ? "Loading…" : "Load more"}</button></div>}
  </div>;
}
