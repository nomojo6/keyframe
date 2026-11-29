import { useEffect, useRef, useState } from "react";
import { img } from "../lib/api";
import { futureRelease } from "../lib/release";
import { useFetch } from "../lib/useFetch";
import { LoadingState, Skeleton } from "./Skeleton";

export interface Episode { episode_number: number; name: string; overview: string; still_path: string | null; runtime: number | null; air_date: string; vote_average?: number }
export interface SeasonData { episodes: Episode[] }
export interface SeasonSummary { season_number: number; name: string; episode_count: number }

export default function EpisodePicker({ id, seasons, currentSeason, currentEpisode, onSelect, onClose }: {
  id: number; seasons: SeasonSummary[]; currentSeason: number; currentEpisode: number;
  onSelect: (season: number, episode: Episode) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const activeSeason = useRef<HTMLButtonElement>(null);
  const [season, setSeason] = useState(currentSeason);
  const { data, loading, error, retry } = useFetch<SeasonData>(`/title/tv/${id}/season/${season}`);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(() => {
    activeSeason.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [season]);

  return <dialog ref={dialog} className="episode-picker" aria-labelledby="episode-picker-heading" onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="episode-picker-content">
      <header className="episode-picker-header">
        <h2 id="episode-picker-heading">Choose an episode</h2>
        <button className="btn ghost" autoFocus onClick={() => dialog.current?.close()}>Close episodes</button>
      </header>
      <div className="chips episode-picker-seasons" role="group" aria-label="Seasons">
        {seasons.map(({ season_number, name }) => <button key={season_number} aria-pressed={season === season_number}
          ref={season === season_number ? activeSeason : undefined} onClick={() => setSeason(season_number)}>{name}</button>)}
      </div>
      {loading && <LoadingState label="Loading episodes">
        <div className="placeholder-stacked">{[1, 2, 3].map((row) => <Skeleton key={row} shape="placeholder-title" />)}</div>
      </LoadingState>}
      {error && <p role="status">Episodes are temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p>}
      {data?.episodes.length === 0 && <p>No episodes listed for this season.</p>}
      <div className="eps">
        {data?.episodes.map((episode) => {
          const current = currentSeason === season && currentEpisode === episode.episode_number;
          const unavailable = futureRelease(episode.air_date);
          return <button key={episode.episode_number} className={current ? "on" : ""} aria-current={current ? "true" : undefined}
            disabled={unavailable} onClick={() => { dialog.current?.close(); onSelect(season, episode); }}>
            {episode.still_path && <img src={img(episode.still_path, "w300")} alt="" loading="lazy" />}
            <span><b>{episode.episode_number}. {episode.name}</b>
              {current && <small>Now playing</small>}
              {unavailable && <small>Not released yet</small>}
              {episode.runtime && <small>{episode.runtime}m</small>}
            </span>
          </button>;
        })}
      </div>
    </div>
  </dialog>;
}
