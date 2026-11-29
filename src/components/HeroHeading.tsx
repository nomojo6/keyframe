import { useTitleLogo } from "../lib/logos";

export default function HeroHeading({ kind, id, title }: { kind: "movie" | "tv"; id: number; title: string }) {
  const logo = useTitleLogo(kind, id);
  return <h1 className={`hero-heading${logo.showLogo ? " has-logo" : ""}${logo.pending ? " is-pending" : ""}`}>
    <span>{title}</span>
    {logo.source && <img ref={logo.imageRef} src={logo.source} alt="" aria-hidden="true" onLoad={logo.onLoad} onError={logo.onError} />}
  </h1>;
}
