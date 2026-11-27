import { useEffect } from "react";
import { useFetch } from "../lib/useFetch";
import { Progress, recordProgress } from "../lib/store";

// Plays a trailer, or a source the operator configured and is licensed to stream (server LICENSED_PLAYER_URL_TEMPLATE).
export default function Player({ kind, id, trailer, entry }: { kind: "movie" | "tv"; id: number; trailer?: string; entry: Progress }) {
  const { data } = useFetch<{ url: string | null }>(`/play/${kind}/${id}`);
  const src = data?.url || (trailer ? `https://www.youtube-nocookie.com/embed/${trailer}` : null);
  useEffect(() => { if (src) recordProgress(entry); }, [src, entry.season, entry.episode]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!src) return <p className="empty">No playable source is configured for this title.</p>;
  return <div className="player"><iframe src={src} title="Player" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="no-referrer" /></div>;
}
