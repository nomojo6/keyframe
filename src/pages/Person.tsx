import { ReadingSkeleton } from "../components/Skeleton";
import { useParams } from "react-router-dom";
import { Item, img } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { Rail } from "../components/Row";

interface P { name: string; biography: string; birthday?: string; place_of_birth?: string; profile_path?: string; combined_credits: { cast: Item[] } }

export default function Person() {
  const { id } = useParams();
  const { data, error, loading } = useFetch<P>(`/person/${id}`);
  if (loading) return <div className="page"><ReadingSkeleton label="Loading person" photo /></div>;
  if (error || !data) return <p className="empty">{error}</p>;
  const seen = new Set<string>();
  const credits = data.combined_credits.cast.filter((c) => c.poster_path && !seen.has(`${c.media_type}${c.id}`) && seen.add(`${c.media_type}${c.id}`)).sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)).slice(0, 40);
  return (
    <div className="page">
      <div className="person">
        {data.profile_path && <img src={img(data.profile_path, "w342")} alt={data.name} />}
        <div><h1>{data.name}</h1><p className="sub">{[data.birthday, data.place_of_birth].filter(Boolean).join(" · ")}</p><p className="ov">{data.biography || "No biography available."}</p></div>
      </div>
      <Rail title="Known for" items={credits} />
    </div>
  );
}
