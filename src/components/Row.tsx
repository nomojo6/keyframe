import { useRef } from "react";
import { Item, Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import Card from "./Card";

export function Rail({ title, items, kind }: { title: string; items: Item[]; kind?: "movie" | "tv" }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <section className="row">
      <h2>{title}</h2>
      <button className="arrow l" onClick={() => by(-1)} aria-label="Scroll left">‹</button>
      <div className="rail" ref={ref}>{items.map((i) => <Card key={`${i.media_type}${i.id}`} item={i} kind={kind} />)}</div>
      <button className="arrow r" onClick={() => by(1)} aria-label="Scroll right">›</button>
    </section>
  );
}

export default function Row({ title, path, kind }: { title: string; path: string; kind?: "movie" | "tv" }) {
  const { data, error, loading } = useFetch<Page>(path);
  if (loading) return <section className="row"><h2>{title}</h2><div className="rail">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card sk" />)}</div></section>;
  if (error) return <section className="row"><h2>{title}</h2><p className="empty">{error}</p></section>;
  return <Rail title={title} items={data?.results ?? []} kind={kind} />;
}
