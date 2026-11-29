import { Link } from "react-router-dom";
import Logo, { Tagline } from "./Logo";

export default function Footer() {
  return <footer className="site-footer">
    <Link className="footer-brand" to="/" aria-label="Keyframe home"><Logo /></Link>
    <Tagline />
    <nav aria-label="Footer navigation">
      <Link to="/movies">Movies</Link>
      <Link to="/tv">TV shows</Link>
      <Link to="/anime">Anime</Link>
      <Link to="/library">Watchlist</Link>
      <Link to="/library?view=history">History</Link>
    </nav>
    <p className="footer-legal">
      <span>This product uses the TMDB API but is not endorsed or certified by <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>.</span>
      <span><Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link></span>
    </p>
  </footer>;
}
