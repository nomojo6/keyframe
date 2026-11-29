import { Link } from "react-router-dom";

export default function Footer() {
  return <footer className="site-footer">
    <Link className="footer-brand" to="/" aria-label="KeyFrame home">KeyFrame</Link>
    <nav aria-label="Footer navigation">
      <Link to="/movies">Movies</Link>
      <Link to="/tv">TV shows</Link>
      <Link to="/anime">Anime</Link>
        <Link to="/trailers">Trailers</Link>
      <Link to="/search">Search</Link>
      <Link to="/library">Watchlist</Link>
      <Link to="/library?view=history">History</Link>
    </nav>
  </footer>;
}
