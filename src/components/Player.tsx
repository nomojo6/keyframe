import { useEffect } from "react";
import { useFetch } from "../lib/useFetch";
import { Progress, recordProgress } from "../lib/store";

export default function Player({ kind, id, trailer, entry }: { kind: "movie" | "tv"; id: number; trailer?: string; entry: Progress }) {
  const episodeQuery = kind === "tv" ? `?season=${entry.season ?? 1}&episode=${entry.episode ?? 1}` : "";
  const { data, loading } = useFetch<{ url: string | null }>(`/play/${kind}/${id}${episodeQuery}`);
  if (loading && !data) return <p className="empty">Loading player…</p>;
  return <PlayerFrame src={data?.url || (trailer ? `https://www.youtube-nocookie.com/embed/${trailer}` : null)} entry={entry} />;
}

function PlayerFrame({ src, entry }: { src: string | null; entry: Progress }) {
  useEffect(() => { if (src) recordProgress(entry); }, [src, entry.season, entry.episode]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!src) return <p className="empty">No playable source is configured for this title.</p>;
  return <div className="player"><iframe src={src} title={entry.title + " player"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>;
}
