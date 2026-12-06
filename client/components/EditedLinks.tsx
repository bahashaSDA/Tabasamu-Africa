import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { editedHref } from "@/lib/site-content";

/**
 * Makes link destinations changed in "Edit website" work on click.
 * (Site links are router links that otherwise keep their built-in target.)
 */
const EditedLinks = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (document.documentElement.classList.contains("site-editing")) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.closest("[data-site-editor]")) return;
      const to = editedHref(a);
      if (!to) return;
      e.preventDefault();
      e.stopPropagation();
      if (to.startsWith("/") && !to.startsWith("//")) navigate(to);
      else if (to.startsWith("#")) window.location.hash = to;
      else if (a.getAttribute("target") === "_blank") window.open(to, "_blank", "noopener,noreferrer");
      else window.location.assign(to);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [navigate]);

  return null;
};

export default EditedLinks;
