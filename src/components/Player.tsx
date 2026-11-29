import { useEffect } from "react";
import { useFetch } from "../lib/useFetch";
import { Progress, recordProgress } from "../lib/store";

export default function Player({ kind, id, trailer, entry }: { kind: "movie" | "tv"; id: number; trailer?: string; entry: Progress }) {
  const episodePath = kind === "tv" ? `/${entry.season}/${entry.episode}` : "";
  const { data, loading } = useFetch<{ url: string | null }>(`/play/${kind}/${id}${episodePath}`);
  const src = loading ? null : data?.url || (trailer ? `https://www.youtube-nocookie.com/embed/${trailer}` : null);
  useEffect(() => { if (data?.url && !loading) recordProgress(entry); }, [data?.url, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <p className="empty">Loading player…</p>;
  if (!src) return <p className="empty">No playable source is configured for this title.</p>;
  const isTrailer = !data?.url && !!trailer;
  return (
    <>
      <div className="player">
        <iframe
          src={src}
          title={isTrailer ? "YouTube trailer" : "Player"}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy={isTrailer ? "strict-origin-when-cross-origin" : "no-referrer"}
        />
      </div>
      {trailer && (
        <p>
          <a href={`https://www.youtube.com/watch?v=${trailer}`} target="_blank" rel="noopener noreferrer">Watch trailer on YouTube</a>
        </p>
      )}
    </>
  );
}
