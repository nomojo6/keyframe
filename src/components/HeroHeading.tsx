import { useState } from "react";
import { img } from "../lib/api";
import { useFetch } from "../lib/useFetch";

export default function HeroHeading({ kind, id, title }: { kind: "movie" | "tv"; id: number; title: string }) {
  const { data } = useFetch<{ path: string | null }>(`/title-logo/${kind}/${id}`);
  const [loaded, setLoaded] = useState("");
  const source = img(data?.path, "w500");
  const showLogo = !!source && loaded === source;
  return <h1 className={`hero-heading${showLogo ? " has-logo" : ""}`}>
    <span>{title}</span>
    {source && <img src={source} alt="" aria-hidden="true" onLoad={() => setLoaded(source)} />}
  </h1>;
}
