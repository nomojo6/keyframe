import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import QuickSearch from "./QuickSearch";
import Logo from "./Logo";

const items: { to: string; label: string; end?: boolean; icon: ReactNode }[] = [
  { to: "/", label: "Home", end: true, icon: <><path d="M3 11 12 3l9 8" /><path d="M5 10v10h14V10" /></> },
  { to: "/movies", label: "Movies", icon: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></> },
  { to: "/tv", label: "TV Shows", icon: <><rect x="2" y="7" width="20" height="13" rx="2" /><path d="m17 2-5 5-5-5" /></> },
  { to: "/anime", label: "Anime", icon: <path d="m12 3 2.2 5.6L20 10l-4.4 3.8L17 20l-5-3.2L7 20l1.4-6.2L4 10l5.8-1.4z" /> },
  { to: "/library", label: "My Library", icon: <path d="M6 4h12v16l-6-4-6 4z" /> },
];
const home = items[0];
const library = items[items.length - 1];
const browseItems = items.slice(1, 4).map((item) => item.to === "/tv" ? { ...item, label: "TV" } : item);
const icon = (path: ReactNode) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{path}</svg>;

function Browse({ dock }: { dock?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const current = browseItems.some((item) => pathname.startsWith(item.to));
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  return <div className={`browse${dock ? " in-dock" : ""}${open ? " is-open" : ""}`} ref={root}>
    <button type="button" className={`browse-trigger${current ? " active" : ""}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
      {dock && icon(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>)}
      <span>Browse</span>
      <svg className="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <div className="browse-menu"><Links list={browseItems} /></div>}
  </div>;
}

function Links({ list }: { list: typeof items }) {
  return <>{list.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{item.icon}</svg>
      <span>{item.label}</span>
    </NavLink>
  ))}</>;
}

export default function Navbar() {
  return (
    <>
      <header className="nav">
        <Link to="/" className="logo" aria-label="Keyframe home">
          <Logo tile />
        </Link>
        <nav className="main-nav" aria-label="Main navigation"><Links list={[home]} /><Browse /></nav>
        <NavLink to="/library" className="nav-library">My Library</NavLink>
        <QuickSearch />
      </header>
      <nav className="dock" aria-label="Main navigation"><Links list={[home]} /><Browse dock /><Links list={[library]} /></nav>
    </>
  );
}
