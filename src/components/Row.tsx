import { LoadingState, PosterSkeletons } from "./Skeleton";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Item, Page } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import type { Progress } from "../lib/store";
import Card from "./Card";

export function Rail({ title, subtitle, moreLabel, items, kind, linkTo, more, progress, onDismiss }: { more?: string; moreLabel?: string; subtitle?: string; progress?: Progress[]; onDismiss?: (index: number) => void; title: string; items: Item[]; kind?: "movie" | "tv"; linkTo?: (item: Item, index: number) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    function update() {
      if (!rail) return;
      setEdges({ left: rail.scrollLeft > 1, right: rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1 });
    }
    update();
    const resize = new ResizeObserver(update);
    resize.observe(rail);
    rail.addEventListener("scroll", update, { passive: true });
    return () => { resize.disconnect(); rail.removeEventListener("scroll", update); };
  }, [items.length]);
  if (!items.length) return null;
  const by = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  return (
    <section className={`row${subtitle ? " with-sub" : ""}`}>
      <div className="rail-heading">
        <div><h2>{title}</h2>{subtitle && <p className="rail-sub">{subtitle}</p>}</div>
        {more && <Link to={more} aria-label={`${moreLabel ?? "See all"}: ${title}`}>{moreLabel ?? "See all"} <span aria-hidden="true">›</span></Link>}
      </div>
      {edges.left && <button className="arrow l" onClick={() => by(-1)} aria-label={`Scroll ${title} left`}>‹</button>}
      <div className="rail" ref={ref}>{items.map((i, index) => <Card key={`${i.media_type}${i.id}`} item={i} kind={kind} to={linkTo?.(i, index)} progress={progress?.[index]} onDismiss={onDismiss ? () => onDismiss(index) : undefined} />)}</div>
      {edges.right && <button className="arrow r" onClick={() => by(1)} aria-label={`Scroll ${title} right`}>›</button>}
    </section>
  );
}

export default function Row({ title, path, kind, more }: { more?: string; title: string; path: string; kind?: "movie" | "tv" }) {
  const { data, error, loading, retry } = useFetch<Page>(path);
  if (loading) return <section className="row"><h2>{title}</h2><LoadingState label={`Loading ${title}`}><PosterSkeletons layout="rail" /></LoadingState></section>;
  if (error) return <section className="row"><h2>{title}</h2><p className="empty">This collection is temporarily unavailable. <button className="btn ghost" onClick={retry}>Try again</button></p></section>;
  return <Rail title={title} items={data?.results ?? []} kind={kind} more={more} />;
}
