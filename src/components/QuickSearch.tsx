import { LoadingState, Skeleton } from "./Skeleton";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { img, Item, kindOf, Page, titleOf, yearOf } from "../lib/api";
import RecentSearches from "./RecentSearches";
import { addRecent } from "../lib/store";
import { useFetch } from "../lib/useFetch";

function SearchResults({ query, onSelect }: { query: string; onSelect: () => void }) {
  const { data, loading, error, retry } = useFetch<Page>(`/search?q=${encodeURIComponent(query)}`);
  if (loading) return <LoadingState label="Searching">
    <div className="placeholder-stacked">{[1, 2, 3].map((row) => <div className="reading-placeholder quick-placeholder-row" key={row}>
      <Skeleton shape="placeholder-poster" /><div className="placeholder-copy"><Skeleton shape="placeholder-medium" /><Skeleton shape="placeholder-short" /></div>
    </div>)}</div>
  </LoadingState>;
  if (error) return <p role="status">Quick search is temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>;
  if (!data?.results.length) return <p role="status">No quick matches for “{query}”. Press Enter to search the catalogue.</p>;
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
    <button type="button" className="quick-trigger" onClick={show} aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K" aria-label="Search titles" title="Search (Ctrl or ⌘ + K)">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2" /><path d="m15.4 15.4 5 5" /></svg>
    </button>
    <dialog ref={dialog} className="quick-dialog" aria-label="Search Keyframe" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="quick-panel" onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>(".quick-results a, .recent-searches a")];
        if (!links.length) return;
        const index = links.indexOf(document.activeElement as HTMLAnchorElement);
        const target = event.key === "ArrowDown" ? links[index + 1] : links[index < 0 ? links.length - 1 : index - 1];
        event.preventDefault();
        (target ?? field.current)?.focus();
      }}>
        <form role="search" onSubmit={submit}>
          <input ref={field} type="search" value={value} onChange={(event) => setValue(event.target.value)} placeholder="Search movies, shows, and people" aria-label="Search titles and people" />
          <button type="button" className="icon" onClick={() => dialog.current?.close()} aria-label="Close search">×</button>
        </form>
        {open && (query
          ? settled === query && <SearchResults key={query} query={query} onSelect={() => { addRecent(query); dialog.current?.close(); }} />
          : <RecentSearches onSelect={() => dialog.current?.close()} />)}
        {query && <button type="button" className="quick-all" onClick={() => { dialog.current?.close(); navigate(`/search?q=${encodeURIComponent(query)}`); }}>See all results <span aria-hidden="true">↵</span></button>}
      </div>
    </dialog>
  </>;
}
