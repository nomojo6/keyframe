import { useRef, useState } from "react";
import { useFetch } from "../lib/useFetch";
import { Link, useSearchParams } from "react-router-dom";
import { img } from "../lib/api";
import WatchProgress from "../components/WatchProgress";
import { history, isComplete, Progress, progressKey, removeHistory, resumePath, watchlist } from "../lib/store";
import Card from "../components/Card";

/** One or two lines about the episode (shows) or the film, filling the empty middle of a history row. */
function ResumeSynopsis({ item }: { item: Progress }) {
  const season = useFetch<{ episodes: { episode_number: number; overview?: string }[] }>(item.kind === "tv" ? `/title/tv/${item.id}/season/${item.season ?? 1}` : null);
  const title = useFetch<{ overview?: string }>(`/title/${item.kind}/${item.id}`);
  const episode = item.kind === "tv" ? season.data?.episodes?.find((e) => e.episode_number === (item.episode ?? 1))?.overview : undefined;
  const text = episode || title.data?.overview;
  return text ? <span className="h-synopsis">{text}</span> : <span className="h-synopsis" aria-hidden="true" />;
}

function HistorySection({ title, entries }: { title: string; entries: Progress[] }) {
  if (!entries.length) return null;
  return <section className="history-section">
    <h2>{title} <span className="sub">({entries.length})</span></h2>
    <div className="hist">{entries.map((item) => (
      <div key={progressKey(item)} className="h-item">
        <Link to={resumePath(item)}>
          {item.poster && <img src={img(item.poster, "w92")} alt="" />}
          <span>{item.title}{item.season ? ` · S${item.season}E${item.episode}` : ""}<WatchProgress entry={item} /></span>
          <ResumeSynopsis item={item} />
          <span className="resume-label">{isComplete(item) ? "Watch again" : "Resume"}</span>
        </Link>
        <button onClick={() => removeHistory(item)} aria-label={`Remove ${item.title}${item.season ? ` season ${item.season} episode ${item.episode}` : ""} from history`}>✕</button>
      </div>
    ))}</div>
  </section>;
}

export default function Library() {
  const list = watchlist.use();
  const hist = history.use();
  const [params] = useSearchParams();
  const showHistory = params.get("view") === "history";
  const [filter, setFilter] = useState<"all" | "movie" | "tv">("all");
  const dialog = useRef<HTMLDialogElement>(null);
  const visible = list.filter((title) => filter === "all" || title.kind === filter);
  const listName = showHistory ? "history" : "watchlist";

  return <div className="page">
    <h1>My Library</h1>
    <p className="sub">Your watchlist and history are saved in this browser.</p>
    <nav className="filters library-tabs" aria-label="Library">
      <Link to="/library" aria-current={!showHistory ? "page" : undefined}>Watchlist<span>{list.length}</span></Link>
      <Link to="/library?view=history" aria-current={showHistory ? "page" : undefined}>History<span>{hist.length}</span></Link>
    </nav>
    {(showHistory ? hist.length : list.length) > 0 && <button className="btn ghost" onClick={() => dialog.current?.showModal()}>Clear {listName}</button>}
    {!showHistory && <>
      {list.length > 0 && <div className="filters" role="group" aria-label="Watchlist categories">
        {([["all", "All"], ["movie", "Movies"], ["tv", "TV"]] as const).map(([value, label]) => (
          <button key={value} className={filter === value ? "on" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
        ))}
      </div>}
      {!list.length && <div className="empty"><p>Save movies and shows with the bookmark button.</p><Link className="btn ghost" to="/movies">Browse movies</Link> <Link className="btn ghost" to="/tv">Browse TV</Link></div>}
      {list.length > 0 && !visible.length && <p className="empty">No saved titles in this category.</p>}
      <div className="grid">{visible.map((item) => <Card key={`${item.kind}/${item.id}`} kind={item.kind} item={{ id: item.id, media_type: item.kind, title: item.title, poster_path: item.poster }} />)}</div>
    </>}
    {showHistory && <>
      {!hist.length && <div className="empty"><p>Titles you open the player for show up here.</p><Link className="btn ghost" to="/">Discover something to watch</Link></div>}
      <HistorySection title="In progress" entries={hist.filter((item) => !isComplete(item))} />
      <HistorySection title="Completed" entries={hist.filter(isComplete)} />
    </>}
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="clear-library-heading">
      <h2 id="clear-library-heading">Clear {listName}?</h2>
      <p>{showHistory ? "This removes viewing history and episode resume points saved in this browser." : "This removes every saved title from your watchlist in this browser."}</p>
      <div className="title-actions">
        <button className="btn ghost" autoFocus onClick={() => dialog.current?.close()}>Cancel</button>
        <button className="btn" onClick={() => { if (showHistory) history.set([]); else watchlist.set([]); dialog.current?.close(); }}>Clear {listName}</button>
      </div>
    </dialog>
  </div>;
}
