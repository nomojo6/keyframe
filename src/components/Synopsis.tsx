import { useEffect, useId, useRef, useState } from "react";

export default function Synopsis({ text }: { text: string }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const element = paragraph.current;
    if (!element || expanded) return;
    function measure() {
      if (element) setOverflowing(element.scrollHeight > element.clientHeight + 1);
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    return () => resize.disconnect();
  }, [text, expanded]);

  return <div className="synopsis">
    <p id={id} ref={paragraph} className={`ov${expanded ? "" : " synopsis-clamped"}`}>{text}</p>
    {overflowing && <button className="synopsis-toggle" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((current) => !current)}>
      {expanded ? "Show less" : "Read more"}
    </button>}
  </div>;
}
