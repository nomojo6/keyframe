import { Link } from "react-router-dom";
import { img } from "../lib/api";
import { history, removeHistory, watchlist } from "../lib/store";
import Card from "../components/Card";

export default function Library() {
  const list = watchlist.use();
  const hist = history.use();
  return (
    <div className="page">
      <h1>My Watchlist</h1>
      {!list.length && <p className="empty">Nothing saved yet. Use the + on any title.</p>}
      <div className="grid">{list.map((s) => <Card key={`${s.kind}${s.id}`} kind={s.kind} item={{ id: s.id, media_type: s.kind, title: s.title, name: s.title, poster_path: s.poster }} />)}</div>
      <h1>History</h1>
      {!hist.length && <p className="empty">Titles you open the player for show up here.</p>}
      <div className="hist">{hist.map((h) => (
        <div key={`${h.kind}${h.id}`} className="h-item">
          <Link to={`/title/${h.kind}/${h.id}`}>{h.poster && <img src={img(h.poster, "w92")} alt="" />}<span>{h.title}{h.season ? ` · S${h.season}E${h.episode}` : ""}</span></Link>
          <button onClick={() => removeHistory(h.id, h.kind)} aria-label="Remove">✕</button>
        </div>))}</div>
    </div>
  );
}
