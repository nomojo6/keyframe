import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Item, Page, img, kindOf, titleOf, yearOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Row, { Rail } from "../components/Row";
import { history } from "../lib/store";

function Hero({ items }: { items: Item[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % items.length), 8000); return () => clearInterval(t); }, [items.length]);
  const it = items[i];
  if (!it) return null;
  return (
    <section className="hero" style={{ backgroundImage: `linear-gradient(to top,var(--bg),transparent 60%),linear-gradient(to right,var(--bg),transparent 70%),url(${img(it.backdrop_path, "w1280")})` }}>
      <div>
        <h1>{titleOf(it)}</h1>
        <p className="sub">★ {it.vote_average?.toFixed(1)} · {yearOf(it)} · {kindOf(it) === "tv" ? "TV Show" : "Movie"}</p>
        <p className="ov">{it.overview}</p>
        <Link className="btn" to={`/title/${kindOf(it)}/${it.id}`}>▶ Watch / Details</Link>
      </div>
      <div className="dots">{items.map((_, n) => <button key={n} className={n === i ? "on" : ""} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} />)}</div>
    </section>
  );
}

export default function Home() {
  const trending = useFetch<Page>("/trending/all?window=week");
  const hist = history.use();
  if (trending.error) return <p className="empty">{trending.error}. Set <code>TMDB_API_KEY</code> on the server.</p>;
  return (
    <>
      <Hero items={(trending.data?.results ?? []).filter((x) => x.backdrop_path).slice(0, 6)} />
      {hist.length > 0 && <Rail title="Continue Watching" items={hist.map((h) => ({ id: h.id, media_type: h.kind, title: h.title, name: h.title, poster_path: h.poster }))} />}
      <Rail title="Trending This Week" items={trending.data?.results ?? []} />
      <Row title="Popular Movies" path="/list/movie/popular" kind="movie" />
      <Row title="Top Rated Movies" path="/list/movie/top_rated" kind="movie" />
      <Row title="Now Playing" path="/list/movie/now_playing" kind="movie" />
      <Row title="Upcoming" path="/list/movie/upcoming" kind="movie" />
      <Row title="Popular TV" path="/list/tv/popular" kind="tv" />
      <Row title="Top Rated TV" path="/list/tv/top_rated" kind="tv" />
      <Row title="On The Air" path="/list/tv/on_the_air" kind="tv" />
    </>
  );
}
