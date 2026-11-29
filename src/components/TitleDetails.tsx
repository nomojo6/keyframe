import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { img } from "../lib/api";
import { formatDate, formatMinutes, peopleFor } from "../lib/details";
import type { Detail } from "../pages/Title";

export default function TitleDetails({ d, kind, videos, onTrailer }: {
  d: Detail; kind: "movie" | "tv"; videos: { key: string; name: string }[]; onTrailer: (video: { key: string; name: string }) => void;
}) {
  const tv = kind === "tv";
  const certification = tv
    ? d.content_ratings?.results.find((item) => item.iso_3166_1 === "US")?.rating
    : d.release_dates?.results.find((item) => item.iso_3166_1 === "US")?.release_dates.find((item) => item.certification)?.certification;
  const next = d.next_episode_to_air;
  const directors = peopleFor(d.credits.crew, ["Director"]);
  const facts: [string, ReactNode][] = [];
  const add = (label: string, value: ReactNode | null | undefined | false) => { if (value) facts.push([label, value]); };

  if (tv) {
    add("First aired", formatDate(d.first_air_date));
    add("Status", [d.status, d.in_production ? "in production" : ""].filter(Boolean).join(" · "));
    add("Seasons", d.number_of_seasons);
    add("Episodes", d.number_of_episodes);
    add("Episode runtime", formatMinutes(d.runtime || d.episode_run_time?.[0]));
    add("Next episode", next ? `${formatDate(next.air_date) ?? "Date to be announced"}${next.season_number ? ` · S${next.season_number} E${next.episode_number}` : ""}` : null);
  } else {
    add("Release date", formatDate(d.release_date));
    add("Runtime", formatMinutes(d.runtime));
  }
  add("Rated", certification);
  add("Rating", d.vote_average ? `★ ${d.vote_average.toFixed(1)}${d.vote_count ? ` · ${d.vote_count.toLocaleString()} votes` : ""}` : null);
  add(tv ? "Created by" : directors.length > 1 ? "Directors" : "Director", tv ? d.created_by?.map((person) => person.name).join(", ") : directors.join(", "));
  add(tv ? "Network" : "Studio", (tv ? d.networks : d.production_companies)?.slice(0, 3).map((item) => item.name).join(", "));

  return <div id="details-info" className="details-info" role="tabpanel" aria-labelledby="tab-details">
    <section>
      <h2>Details</h2>
      <dl>{facts.map(([label, value]) => <div key={label} className="details-fact"><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    {videos.length > 1 && <section><h2>Videos</h2>
      <div className="chips">{videos.slice(0, 6).map((video) => <button key={video.key} onClick={() => onTrailer(video)}>{video.name}</button>)}</div></section>}
  </div>;
}

export function TitleCast({ d }: { d: Detail }) {
  const cast = d.credits.cast.slice(0, 24);
  return <section id="cast" className="details-info" role="tabpanel" aria-labelledby="tab-cast">
    <h2>Cast</h2>
    <div className="cast">{cast.map((person) => <Link key={person.id} to={`/person/${person.id}`}>
      {person.profile_path ? <img loading="lazy" src={img(person.profile_path, "w185")} alt="" /> : <span className="ph">👤</span>}
      <b>{person.name}</b><small>{person.character}</small>
    </Link>)}</div>
  </section>;
}
