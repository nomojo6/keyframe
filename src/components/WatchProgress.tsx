import { formatRemaining } from "../lib/playback";
import { isComplete, Progress } from "../lib/store";

export default function WatchProgress({ entry }: { entry: Progress }) {
  if (entry.seconds === undefined || !entry.duration) return null;
  if (isComplete(entry)) return <small className="progress-caption">Watched</small>;
  return <span>
    <progress className="watch-progress" max={100} value={entry.pct} aria-label="Playback progress" aria-valuetext={`${entry.pct}% watched`} />
    <small className="progress-caption">{formatRemaining(entry.duration - entry.seconds)}</small>
  </span>;
}
