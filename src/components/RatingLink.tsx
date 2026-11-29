import { Link } from "react-router-dom";

export default function RatingLink({ kind, id, title, rating, className = "" }: {
  kind: "movie" | "tv"; id: number; title: string; rating?: number; className?: string;
}) {
  if (!rating || rating < 0) return null;
  const score = rating.toFixed(1);
  return <Link className={`rating-link ${className}`} to={`/title/${kind}/${id}/reviews`}
    aria-label={`${title}: TMDB rating ${score} out of 10. Read reviews`}>
    <span aria-hidden="true">★</span> {score}
  </Link>;
}
