export default function Rating({ title, rating, className = "" }: { title: string; rating?: number; className?: string }) {
  if (!rating || rating < 0) return null;
  const score = rating.toFixed(1);
  return <span className={`rating-link ${className}`.trim()} aria-label={`${title}: TMDB rating ${score} out of 10`}>
    <span aria-hidden="true">★</span> {score}
  </span>;
}
