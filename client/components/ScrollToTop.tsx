import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Opens every page at the top. Without this, moving to a new page keeps the
 * previous page's scroll position. Links with a #section still jump to that
 * section.
 */
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;
