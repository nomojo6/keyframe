import { Link } from "react-router-dom";
import { catalogue, CatalogueKind } from "../lib/catalogue";

// Simple line icons, 24x24, drawn with currentColor.
const icons: Record<number, string> = {
  28: "M13 2 4 14h7l-1 8 9-12h-7z",                                                                   // Action: bolt
  878: "M12 3c3 2 5 5 5 9l-2 4H9l-2-4c0-4 2-7 5-9zM9 16l-3 4M15 16l3 4M12 9.5v.01",                  // Sci-fi: rocket
  53: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",             // Thriller: eye
  35: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 10v.01M15.5 10v.01M8 14.5c1 2 2.4 3 4 3s3-1 4-3",   // Comedy: smile
  27: "M6 21V10a6 6 0 0 1 12 0v11l-3-2-3 2-3-2zM10 11v.01M14 11v.01",                               // Horror: ghost
  18: "M4 5h9v6a4.5 4.5 0 0 1-9 0zM11 13h9v3a4.5 4.5 0 0 1-9 0zM7 9v.01M10 9v.01M14 16v.01M17 16v.01", // Drama: masks
  80: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4",                                      // Crime: shield
  10765: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z", // Sci-fi & fantasy: sparkles
  9648: "M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM16 16l5 5M10.5 7.5a2.5 2.5 0 0 1 1 4.8V13M10.5 15v.01", // Mystery: magnifier with ?
};

export function GenreLinks({ kind }: { kind: CatalogueKind }) {
  const { path, label, genres } = catalogue[kind];
  return <nav className="genre-tiles" aria-label={`${label} by genre`}>
    {genres.map(([id, name]) => <Link key={id} className="genre-tile" to={`${path}?genre=${id}`}>
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={icons[id] ?? icons[28]} /></svg>
      <span>{name}</span>
    </Link>)}
  </nav>;
}
