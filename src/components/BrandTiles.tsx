import { Link } from "react-router-dom";
import { img } from "../lib/api";
import { useFetch } from "../lib/useFetch";

interface Brand { id: number; name: string; logo: string | null; art: string | null }

/** Disney+ style "browse by" tiles: a logo (studios, services) or franchise artwork on a dark red-black tile. */
export default function BrandTiles({ title, group, more }: { title: string; group: "studios" | "networks" | "franchises"; more?: string }) {
  const { data } = useFetch<{ results: Brand[] }>(`/brands/${group}`);
  const items = data?.results ?? [];
  if (!items.length) return null;
  return <section className="row brand-row">
    <div className="rail-heading"><div><h2>{title}</h2></div>{more && <Link className="see-all" to={more}>See all <span aria-hidden="true">›</span></Link>}</div>
    <nav className="brand-tiles" aria-label={title}>
      {items.map((brand) => <Link key={brand.id} className={`brand-tile${group === "franchises" ? " is-franchise" : ""}`} to={`/brand/${group}/${brand.id}`} aria-label={brand.name}>
        {group === "franchises" && brand.art && <img className="brand-art" loading="lazy" decoding="async" src={img(brand.art, "w500")} alt="" />}
        {brand.logo
          ? <img className={`brand-logo${group === "franchises" ? " is-color" : ""}`} loading="lazy" decoding="async" src={img(brand.logo, "w300")} alt={brand.name} />
          : <span className="brand-name">{brand.name}</span>}
      </Link>)}
    </nav>
  </section>;
}
