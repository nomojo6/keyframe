import { useEffect, useState } from "react";

/** True while the element is at least `threshold` visible. Use the returned setter as the element's ref. */
export function useInView<T extends Element>(threshold = 0.35) {
  const [node, setNode] = useState<T | null>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, threshold]);
  return [setNode, inView] as const;
}
