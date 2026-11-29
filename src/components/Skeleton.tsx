import type { ReactNode } from "react";

export function Skeleton({ shape = "" }: { shape?: string }) {
  return <span className={`placeholder ${shape}`} aria-hidden="true" />;
}

export function LoadingState({ label, children, className = "" }: {
  label: string; children: ReactNode; className?: string;
}) {
  return <div role="status" className={className}>
    <span className="visually-hidden">{label}</span>
    <div aria-hidden="true" className="placeholder-content">{children}</div>
  </div>;
}

export function PosterSkeletons({ count = 8, layout = "grid" }: { count?: number; layout?: "grid" | "list" | "rail" }) {
  return <div className={`poster-placeholders poster-placeholders-${layout}`}>
    {Array.from({ length: count }, (_, index) => (
      <div className="poster-placeholder-card" key={index}>
        <Skeleton shape="placeholder-poster" />
        <div className="placeholder-copy"><Skeleton /><Skeleton shape="placeholder-short" /></div>
      </div>
    ))}
  </div>;
}

export function HeroSkeleton({ featured = false }: { featured?: boolean }) {
  return <LoadingState label={featured ? "Loading featured titles" : "Loading title"} className={featured ? "hero featured hero-placeholders" : "hero detail hero-placeholders"}>
    <div className="placeholder-copy">
      <Skeleton shape="placeholder-chip" />
      <Skeleton shape="placeholder-title" />
      <Skeleton shape="placeholder-short" />
      <Skeleton />
      <Skeleton shape="placeholder-medium" />
      <div className="title-actions"><Skeleton shape="placeholder-button" /><Skeleton shape="placeholder-button" /></div>
    </div>
  </LoadingState>;
}

export function VideoSkeleton({ label }: { label: string }) {
  return <LoadingState label={label}>
    <Skeleton shape="placeholder-video" />
  </LoadingState>;
}

export function ReadingSkeleton({ label, photo = false }: { label: string; photo?: boolean }) {
  return <LoadingState label={label}>
    <div className="reading-placeholder">
      {photo && <Skeleton shape="placeholder-poster" />}
      <div className="placeholder-copy">
        <Skeleton shape="placeholder-title" />
        <Skeleton shape="placeholder-short" />
        <Skeleton />
        <Skeleton shape="placeholder-medium" />
      </div>
    </div>
  </LoadingState>;
}
