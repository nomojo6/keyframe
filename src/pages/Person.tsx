import { ReadingSkeleton } from "../components/Skeleton";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Item, img } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";
import Card from "../components/Card";

type Credit = Item & { order?: number; vote_count?: number; character?: string };
interface P { name: string; biography: string; birthday?: string; place_of_birth?: string; profile_path?: string; combined_credits: { cast: Credit[] } }

const dateOf = (c: Credit) => c.release_date || c.first_air_date || "";

export default function Person() {
  const { id } = useParams();
  const { data, error, loading } = useFetch<P>(`/person/${id}`);
  const [filter, setFilter] = useState<"all" | "movie" | "tv">("all");
  if (loading) return <div className="page"><ReadingSkeleton label="Loading person" photo /></div>;
  if (error || !data) return <p className="empty">{error}</p>;

  // One entry per title (a show appears once however many episodes they were in).
  const seen = new Set<string>();
  const all = data.combined_credits.cast.filter((c) => !seen.has(`${c.media_type}${c.id}`) && seen.add(`${c.media_type}${c.id}`));

  // Known for: up to 15 of their most popular films where they were top-billed (falls back to any role if there are too few).
  const films = all.filter((c) => c.media_type === "movie" && c.poster_path);
  const starring = films.filter((c) => typeof c.order === "number" && c.order <= 5);
  const pool = starring.length >= 5 ? starring : films;
  const knownFor = [...pool].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).slice(0, 15);

  // All appearances, newest first (titles with no date are listed last).
  const appearances = all.filter((c) => filter === "all" || c.media_type === filter)
    .sort((a, b) => (dateOf(b) || "0000").localeCompare(dateOf(a) || "0000"));
  const counts = { all: all.length, movie: all.filter((c) => c.media_type === "movie").length, tv: all.filter((c) => c.media_type === "tv").length };

  return (
    <div className="page">
      <div className="person">
        {data.profile_path && <img src={img(data.profile_path, "w342")} alt={data.name} />}
        <div><h1>{data.name}</h1><p className="sub">{[data.birthday, data.place_of_birth].filter(Boolean).join(" · ")}</p><p className="ov">{data.biography || "No biography available."}</p></div>
      </div>
      <Rail title="Known for" subtitle="Their most popular starring films" items={knownFor} kind="movie" />
      <section className="appearances">
        <div className="appearances-head">
          <h2>All appearances <span className="sub">({counts[filter]})</span></h2>
          <div className="filters" role="group" aria-label="Filter appearances">
            {(["all", "movie", "tv"] as const).map((key) => <button key={key} className={filter === key ? "on" : ""} aria-pressed={filter === key} onClick={() => setFilter(key)}>{key === "all" ? "All" : key === "movie" ? "Movies" : "TV"}</button>)}
          </div>
        </div>
        {appearances.length ? <div className="grid">{appearances.map((c) => <Card key={`${c.media_type}${c.id}`} item={c} kind={c.media_type === "tv" ? "tv" : "movie"} />)}</div>
          : <p className="empty">No appearances to show.</p>}
      </section>
    </div>
  );
}
