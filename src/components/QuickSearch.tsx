import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { img, Item, kindOf, Page, titleOf, yearOf } from "../lib/api";
import { addRecent, prefs } from "../lib/store";
import { useFetch } from "../lib/useFetch";

function SearchResults({ query, onSelect }: { query: string; onSelect: () => void }) {
  const { data, loading, error } = useFetch<Page>(`/search?q=${encodeURIComponent(query)}`);
  if (loading) return <p role="status">Searching…</p>;
  if (error) return <p role="status">Search results are temporarily unavailable.</p>;
  if (!data?.results.length) return <p role="status">No matches for “{query}”.</p>;
  return <ul className="quick-results">
    {data.results.slice(0, 6).map((item: Item) => {
      const person = item.media_type === "person";
      const kind = kindOf(item);
      const label = person ? "Person" : kind === "tv" ? "TV show" : "Movie";
      const art = img(person ? item.profile_path : item.poster_path, "w92");
      return <li key={`${item.media_type}/${item.id}`}>
        <Link to={person ? `/person/${item.id}` : `/title/${kind}/${item.id}`} onClick={onSelect}>
          {art ? <img src={art} alt="" /> : <span className="quick-placeholder" aria-hidden="true" />}
          <span><strong>{titleOf(item)}</strong><small>{[label, yearOf(item)].filter(Boolean).join(" · ")}</small></span>
        </Link>
      </li>;
    })}
  </ul>;
}

export default function QuickSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [settled, setSettled] = useState("");
  const query = value.trim();
  const { recent } = prefs.use();
  const navigate = useNavigate();

  function show() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setOpen(true);
    field.current?.focus();
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timeout = setTimeout(() => setSettled(query), 250);
    return () => clearTimeout(timeout);
  }, [open, query]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!query) return;
    dialog.current?.close();
    navigate(`/search?q=${encodeURIComponent(query)}`);
  }

  return <>
    <button type="button" className="quick-trigger" onClick={show} aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>
      <span>Search</span><kbd>{navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} K</kbd>
    </button>
    <dialog ref={dialog} className="quick-dialog" aria-label="Search KeyFrame" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="quick-panel">
        <form role="search" onSubmit={submit}>
          <input ref={field} type="search" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search movies, shows, and people" aria-label="Search titles and people" />
          <button type="button" className="icon" onClick={() => dialog.current?.close()} aria-label="Close search">×</button>
        </form>
        {open && (query
          ? settled === query && <SearchResults key={query} query={query} onSelect={() => { addRecent(query); dialog.current?.close(); }} />
          : recent.length > 0 && <div className="quick-recent"><h2>Recent searches</h2><div className="chips">{recent.map((term) => <Link key={term} to={`/search?q=${encodeURIComponent(term)}`} onClick={() => dialog.current?.close()}>{term}</Link>)}</div></div>)}
        {query && <button type="button" className="quick-all" onClick={() => { dialog.current?.close(); navigate(`/search?q=${encodeURIComponent(query)}`); }}>See all results <span aria-hidden="true">↵</span></button>}
      </div>
    </dialog>
  </>;
}
