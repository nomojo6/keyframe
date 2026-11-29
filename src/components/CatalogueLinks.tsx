import { Link } from "react-router-dom";
import { catalogue, CatalogueKind } from "../lib/catalogue";

export function GenreLinks({ kind }: { kind: CatalogueKind }) {
  const { path, label, genres } = catalogue[kind];
  return <nav className="chips genre-links" aria-label={`${label} by genre`}>
    {genres.map(([id, name]) => <Link key={id} to={`${path}?genre=${id}`}>{name}</Link>)}
  </nav>;
}
