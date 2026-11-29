import { Link, useParams } from "react-router-dom";
import { img } from "../lib/api";
import type { Item } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Card from "../components/Card";
import { LoadingState, PosterSkeletons } from "../components/Skeleton";

interface BrandData { name: string; logo: string | null; art: string | null; overview: string; movies: Item[]; tv: Item[] }

export default function Brand() {
  const { group = "", id = "" } = useParams();
  const { data, loading, error, retry } = useFetch<BrandData>(`/brand/${group}/${id}`);
  return <div className="page brand-page">
    <Link className="brand-back" to="/">← Home</Link>
    {loading && <LoadingState label="Loading"><PosterSkeletons /></LoadingState>}
    {error && <p className="empty">This collection is unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {data && <>
      <header className="brand-header">
        {data.logo ? <img className="brand-header-logo" src={img(data.logo, "w300")} alt={data.name} /> : <h1>{data.name}</h1>}
        {data.overview && <p className="sub">{data.overview}</p>}
      </header>
      {data.movies.length > 0 && <section><h2>Movies</h2><div className="grid">{data.movies.map((item) => <Card key={item.id} item={item} kind="movie" />)}</div></section>}
      {data.tv.length > 0 && <section><h2>{group === "franchises" ? "Series" : "Shows"}</h2><div className="grid">{data.tv.map((item) => <Card key={item.id} item={item} kind="tv" />)}</div></section>}
      {!data.movies.length && !data.tv.length && <p className="empty">Nothing to show here yet.</p>}
    </>}
  </div>;
}
