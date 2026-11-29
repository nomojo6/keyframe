import { Link, NavLink } from "react-router-dom";
import QuickSearch from "./QuickSearch";
import { prefs, setTheme } from "../lib/store";

export default function Navbar() {
  const { theme } = prefs.use();
  return (
    <header className="nav">
      <Link to="/" className="logo">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
          <path d="M12 2 21 7v10l-9 5-9-5V7z" stroke="currentColor" strokeWidth="1.4" />
          <path d="M12 2v20" stroke="currentColor" opacity=".4" />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        </svg>
        Keyframe
      </Link>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/movies">Movies</NavLink>
        <NavLink to="/tv">TV Shows</NavLink>
        <NavLink to="/anime">Anime</NavLink>
        <NavLink to="/trailers">Trailers</NavLink>
        <NavLink to="/library">My Library</NavLink>
      </nav>
      <QuickSearch />
      <button className="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
    </header>
  );
}
