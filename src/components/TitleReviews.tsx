import { useState } from "react";
import { Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { ReadingSkeleton } from "./Skeleton";

interface Review { id: string; author: string; content: string; created_at?: string; url: string; author_details?: { rating?: number | null } }
interface ReviewData { title: { vote_average?: number; vote_count?: number; imdbId?: string | null }; reviews: Page<Review> | null }

export default function TitleReviews({ kind, id }: { kind: "movie" | "tv"; id: number }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, retry } = useFetch<ReviewData>(`/reviews/${kind}/${id}?page=${page}`);
  const title = data?.title;
  const reviews = data?.reviews;
  const total = reviews ? Math.min(reviews.total_pages, 500) : 1;
  return <section id="reviews" className="details-info" role="tabpanel" aria-labelledby="tab-reviews">
    <h2>Reviews</h2>
    {loading && <ReadingSkeleton label="Loading reviews" />}
    {error && <p className="empty">Reviews are temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
    {data && <>
      <p className="reviews-score">{title?.vote_average && title.vote_count
        ? <><strong>★ {title.vote_average.toFixed(1)} / 10</strong> on TMDB <span className="sub">· {title.vote_count.toLocaleString()} votes</span></>
        : "No TMDB score yet."}</p>
      {!reviews && <p className="empty">TMDB reviews are temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
      {reviews?.results.length === 0 && <p className="empty">No reviews for this title yet.</p>}
      <div className="review-list">{reviews?.results.map((review) => (
        <article key={review.id}>
          <h3>{review.author}</h3>
          {typeof review.author_details?.rating === "number" && <p className="sub">{review.author_details.rating} / 10</p>}
          <p>{review.content.length > 500 ? `${review.content.slice(0, 500).trimEnd()}…` : review.content}</p>
          <a href={`https://www.themoviedb.org/review/${encodeURIComponent(review.id)}`} target="_blank" rel="noopener noreferrer">Read on TMDB ↗</a>
        </article>
      ))}</div>
      {total > 1 && <nav className="review-pager" aria-label="Review pages">
        <button className="btn ghost" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
        <span>Page {page} of {total}</span>
        <button className="btn ghost" disabled={page >= total} onClick={() => setPage((current) => current + 1)}>Next</button>
      </nav>}
      <div className="title-actions">
        {title?.imdbId && <a className="btn ghost" href={`https://www.imdb.com/title/${title.imdbId}/reviews/`} target="_blank" rel="noopener noreferrer">IMDb reviews ↗</a>}
        <a className="btn ghost" href={`https://www.themoviedb.org/${kind}/${id}/reviews`} target="_blank" rel="noopener noreferrer">More on TMDB ↗</a>
      </div>
    </>}
  </section>;
}
