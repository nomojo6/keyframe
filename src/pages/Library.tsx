import { Link, useSearchParams } from "react-router-dom";
import { img } from "../lib/api";
import { history, removeHistory, resumePath, watchlist } from "../lib/store";
import Card from "../components/Card";

export default function Library() {
  const list = watchlist.use();
  const hist = history.use();
  const [params] = useSearchParams();
  const showHistory = params.get("view") === "history";
  return (
    <div className="page">
      <h1>My Library</h1>
      <nav className="library-nav" aria-label="Library">
        <Link to="/library" aria-current={!showHistory ? "page" : undefined}>Watchlist<span>{list.length}</span></Link>
        <Link to="/library?view=history" aria-current={showHistory ? "page" : undefined}>History<span>{hist.length}</span></Link>
      </nav>
      {!showHistory && <>
      {!list.length && <p className="empty">Save movies and shows with the bookmark button. <Link to="/movies">Browse movies</Link></p>}
      <div className="grid">{list.map((s) => <Card key={`${s.kind}${s.id}`} kind={s.kind} item={{ id: s.id, media_type: s.kind, title: s.title, name: s.title, poster_path: s.poster }} />)}</div>
      </>}
      {showHistory && <>
      {!hist.length && <p className="empty">Titles you open the player for show up here.</p>}
      <div className="hist">{hist.map((h) => (
        <div key={`${h.kind}${h.id}`} className="h-item">
          <Link to={resumePath(h)}>{h.poster && <img src={img(h.poster, "w92")} alt="" />}<span>{h.title}{h.season ? ` · S${h.season}E${h.episode}` : ""}</span><span className="resume-label">Resume</span></Link>
          <button onClick={() => removeHistory(h.id, h.kind)} aria-label={`Remove ${h.title} from history`}>✕</button>
        </div>))}</div>
      </>}
    </div>
  );
}
