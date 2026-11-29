import { Link, NavLink } from "react-router-dom";
import QuickSearch from "./QuickSearch";
import Logo from "./Logo";
import { prefs, setTheme } from "../lib/store";

export default function Navbar() {
  const { theme } = prefs.use();
  return (
    <header className="nav">
      <Link to="/" className="logo" aria-label="Keyframe home">
        <Logo />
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
