import { useEffect, useState } from "react";

const pointerQuery = "(hover: hover) and (min-width: 701px)";

/**
 * While `active` (a trailer is playing) on a desktop pointer device, the top bar and the title details
 * fade away. Any mouse movement brings them back; they leave again after 5 seconds of stillness.
 * Returns true while hidden, or null where the mechanism doesn't apply (touch / phone).
 */
export function useHideNav(active: boolean): boolean | null {
  const [idle, setIdle] = useState<boolean | null>(null);
  useEffect(() => {
    const root = document.documentElement;
    if (!active || !window.matchMedia(pointerQuery).matches) { setIdle(null); return; }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const set = (hidden: boolean) => {
      setIdle(hidden);
      if (hidden) root.dataset.navHidden = "true"; else delete root.dataset.navHidden;
    };
    const hide = () => {
      // Stay put while the pointer or keyboard focus is on the bar or the details.
      if (document.querySelector(".nav:is(:hover, :focus-within), .featured-copy:is(:hover, :focus-within)")) { timer = setTimeout(hide, 1500); return; }
      set(true);
    };
    const reveal = () => { set(false); clearTimeout(timer); timer = setTimeout(hide, 5000); };
    set(true);
    window.addEventListener("mousemove", reveal);
    return () => {
      window.removeEventListener("mousemove", reveal);
      clearTimeout(timer);
      delete root.dataset.navHidden;
      setIdle(null);
    };
  }, [active]);
  return idle;
}
