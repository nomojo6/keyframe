import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Item, Page, img, titleOf, yearOf } from "../lib/api";
import { useFetch } from "../lib/useFetch";

interface Review { id: string; author: string; content: string; created_at?: string; url: string; author_details?: { rating?: number | null } }
interface ReviewData { title: Item & { vote_count?: number; imdbId?: string }; reviews: Page<Review> | null }

export default function Reviews() {
  const { kind, id } = useParams();
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get("page"));
  const page = Number.isInteger(requested) && requested >= 1 && requested <= 500 ? requested : 1;
  const valid = (kind === "movie" || kind === "tv") && !!id && /^[1-9]\d*$/.test(id);
  const { data, loading, error, retry } = useFetch<ReviewData>(valid ? `/reviews/${kind}/${id}?page=${page}` : null);
  const title = data?.title;
  const titleName = title ? titleOf(title) : "";
  useEffect(() => {
    if (!titleName) return;
    const previous = document.title;
    document.title = `${titleName} reviews · KeyFrame`;
    return () => { document.title = previous; };
  }, [titleName]);

  return <div className="page reviews-page">
    <Link className="reviews-back" to={valid ? `/title/${kind}/${id}` : "/search"}>‹ {valid ? "Back to title" : "Search catalogue"}</Link>
    {loading && <p className="empty" role="status">Loading reviews…</p>}
    {(!valid || error) && <section className="empty">
      <h1>Reviews unavailable</h1>
      {valid && <button className="btn ghost" onClick={retry}>Try again</button>}
    </section>}
    {title && <>
      <header className="reviews-header">
        {title.poster_path && <img src={img(title.poster_path, "w185")} alt="" />}
        <div>
          <h1>{titleName} reviews</h1>
          <p className="sub">{yearOf(title)}</p>
          <p>{title.vote_average && title.vote_count ? <><strong>★ {title.vote_average.toFixed(1)} / 10</strong> on TMDB <span className="sub">· {title.vote_count.toLocaleString()} votes</span></> : "No TMDB score yet."}</p>
          <div className="title-actions">
            {title.imdbId && <a className="btn ghost" href={`https://www.imdb.com/title/${title.imdbId}/reviews/`} target="_blank" rel="noopener noreferrer">IMDb reviews ↗</a>}
            <a className="btn ghost" href={`https://www.themoviedb.org/${kind}/${id}/reviews`} target="_blank" rel="noopener noreferrer">More on TMDB ↗</a>
          </div>
        </div>
      </header>
      <h2>TMDB user reviews</h2>
      {!data.reviews && <p className="empty">TMDB reviews are temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
      {data.reviews?.results.length === 0 && <p className="empty">No TMDB reviews for this title yet.</p>}
      <div className="review-list">{data.reviews?.results.map((review) => (
        <article key={review.id}>
          <h3>{review.author}</h3>
          {typeof review.author_details?.rating === "number" && <p className="sub">{review.author_details.rating} / 10</p>}
          <p>{review.content.length > 500 ? `${review.content.slice(0, 500).trimEnd()}…` : review.content}</p>
          <a href={`https://www.themoviedb.org/review/${encodeURIComponent(review.id)}`} target="_blank" rel="noopener noreferrer">Read on TMDB ↗</a>
        </article>
      ))}</div>
      {!!data.reviews && (page > 1 || page < Math.min(data.reviews.total_pages, 500)) && <nav className="title-actions review-pagination" aria-label="Review pages">
        <button className="btn ghost" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}>Previous</button>
        <span>Page {page}</span>
        <button className="btn ghost" disabled={page >= Math.min(data.reviews.total_pages, 500)} onClick={() => setParams({ page: String(page + 1) })}>Next</button>
      </nav>}
    </>}
  </div>;
}
