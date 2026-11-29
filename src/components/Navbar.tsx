import { Link, NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import QuickSearch from "./QuickSearch";
import Logo from "./Logo";
import { prefs, setTheme } from "../lib/store";

const items: { to: string; label: string; end?: boolean; icon: ReactNode }[] = [
  { to: "/", label: "Home", end: true, icon: <><path d="M3 11 12 3l9 8" /><path d="M5 10v10h14V10" /></> },
  { to: "/movies", label: "Movies", icon: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></> },
  { to: "/tv", label: "TV Shows", icon: <><rect x="2" y="7" width="20" height="13" rx="2" /><path d="m17 2-5 5-5-5" /></> },
  { to: "/anime", label: "Anime", icon: <path d="m12 3 2.2 5.6L20 10l-4.4 3.8L17 20l-5-3.2L7 20l1.4-6.2L4 10l5.8-1.4z" /> },
  { to: "/trailers", label: "Trailers", icon: <><circle cx="12" cy="12" r="9" /><path d="m10 8.5 6 3.5-6 3.5z" /></> },
  { to: "/library", label: "My Library", icon: <path d="M6 4h12v16l-6-4-6 4z" /> },
];

function Links() {
  return <>{items.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{item.icon}</svg>
      <span>{item.label}</span>
    </NavLink>
  ))}</>;
}

export default function Navbar() {
  const { theme } = prefs.use();
  return (
    <>
      <header className="nav">
        <Link to="/" className="logo" aria-label="Keyframe home">
          <Logo />
        </Link>
        <nav className="main-nav" aria-label="Main navigation"><Links /></nav>
        <QuickSearch />
        <button className="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
      </header>
      <nav className="dock" aria-label="Main navigation"><Links /></nav>
    </>
  );
}
