import { Link } from "react-router-dom";
import { clearRecent, prefs, removeRecent } from "../lib/store";

export default function RecentSearches({ onSelect, allowClear = false }: { onSelect?: () => void; allowClear?: boolean }) {
  const { recent } = prefs.use();
  if (!recent.length) return null;
  return <section className="recent-searches">
    <h2>Recent searches</h2>
    <ul>
      {recent.map((term) => <li key={term}>
        <Link to={`/search?q=${encodeURIComponent(term)}`} onClick={onSelect}>{term}</Link>
        <button type="button" aria-label={`Remove ${term} from recent searches`} onClick={() => removeRecent(term)}>×</button>
      </li>)}
    </ul>
    {allowClear && <button className="btn ghost" onClick={clearRecent}>Clear recent searches</button>}
  </section>;
}
