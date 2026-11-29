import { useEffect } from "react";

/**
 * While `active` (a trailer is playing) on a desktop pointer device, the top bar slides away.
 * Moving the mouse brings it back; it hides again once the pointer has been still for a moment.
 */
export function useHideNav(active: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    if (!active || !window.matchMedia("(hover: hover) and (min-width: 701px)").matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      const nav = document.querySelector(".nav");
      if (nav?.matches(":hover, :focus-within")) { timer = setTimeout(hide, 1200); return; }
      root.dataset.navHidden = "true";
    };
    const reveal = () => {
      delete root.dataset.navHidden;
      clearTimeout(timer);
      timer = setTimeout(hide, 2500);
    };
    hide();
    window.addEventListener("mousemove", reveal);
    return () => {
      window.removeEventListener("mousemove", reveal);
      clearTimeout(timer);
      delete root.dataset.navHidden;
    };
  }, [active]);
}
