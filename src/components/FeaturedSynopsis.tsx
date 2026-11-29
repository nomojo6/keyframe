import { useLayoutEffect, useMemo, useRef, useState } from "react";

type SentenceSegmenter = new (locale: string, options: { granularity: "sentence" }) => {
  segment(text: string): Iterable<{ segment: string }>;
};
const endsWithEllipsis = /(?:\.{3,}|…)[”"’')\]]*$/;

function sentencesOf(text: string) {
  const Segmenter = (Intl as typeof Intl & { Segmenter?: SentenceSegmenter }).Segmenter;
  const sentences = Segmenter
    ? Array.from(new Segmenter("en", { granularity: "sentence" }).segment(text), ({ segment }) => segment.trim())
    : text.split(/(?<=[.!?])\s+/);
  return sentences.filter(Boolean);
}

export default function FeaturedSynopsis({ text }: { text: string }) {
  const measureRef = useRef<HTMLParagraphElement>(null);
  const sentences = useMemo(() => {
    const parts = sentencesOf(text.trim());
    while (endsWithEllipsis.test(parts[parts.length - 1] ?? "")) parts.pop();
    return parts;
  }, [text]);
  const firstComplete = sentences.findIndex((sentence) => !endsWithEllipsis.test(sentence));
  const fallback = sentences.slice(0, firstComplete + 1).join(" ");
  const [summary, setSummary] = useState(fallback);

  useLayoutEffect(() => {
    const element = measureRef.current;
    if (!element || sentences.length === 0) {
      setSummary("");
      return;
    }

    let active = true;
    function measure() {
      if (!active || !element || !element.clientWidth) return;
      const maxHeight = parseFloat(getComputedStyle(element).lineHeight) * 3 + 1;
      let visible = fallback;
      let candidate = "";
      for (const sentence of sentences) {
        candidate = candidate ? `${candidate} ${sentence}` : sentence;
        element.textContent = candidate;
        if (element.scrollHeight > maxHeight) break;
        if (!endsWithEllipsis.test(sentence)) visible = candidate;
      }
      element.textContent = "";
      setSummary(visible);
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    void document.fonts.ready.then(measure);
    return () => {
      active = false;
      resize.disconnect();
    };
  }, [sentences, fallback]);

  if (!sentences.length) return null;
  return <div className="featured-synopsis">
    <p className="ov">{summary}</p>
    <p className="ov featured-synopsis-measure" ref={measureRef} aria-hidden="true" />
  </div>;
}
