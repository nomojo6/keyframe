import { FormEvent, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { prefs, setTheme } from "../lib/store";

export default function Navbar() {
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const { theme } = prefs.use();
  const submit = (e: FormEvent) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q.trim())}`); } };
  return (
    <header className="nav">
      <Link to="/" className="logo">▶ Keyframe</Link>
      <nav>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/movies">Movies</NavLink>
        <NavLink to="/tv">TV Shows</NavLink>
        <NavLink to="/library">My Library</NavLink>
      </nav>
      <form onSubmit={submit} role="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, people…" aria-label="Search" />
      </form>
      <button className="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
    </header>
  );
}
