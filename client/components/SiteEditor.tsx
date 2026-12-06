import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Image as ImageIcon, Link2, MousePointerClick, Pencil, RotateCcw, Type, X } from "lucide-react";
import type { SiteEdit } from "@shared/site-content";
import {
  adminToken,
  getEdit,
  loadEdits,
  originalAttr,
  originalText,
  putLocalEdit,
  refreshAll,
  removeLocalEdit,
  scopeOf,
} from "@/lib/site-content";

/*
 * "Edit website" mode for logged-in admins.
 * Click any text (even a single full stop), image or link on the real site
 * to change it. Changes are saved to the SQLite database and shown to every
 * visitor. Hold Alt (or switch to "Browse") to click things normally, e.g.
 * to open a dropdown menu and then edit its items.
 */

type Target = {
  x: number;
  y: number;
  text?: { node: Text; scope: string; original: string };
  img?: { el: HTMLImageElement; scope: string; original: string };
  link?: { el: HTMLAnchorElement; scope: string; original: string };
};

const inEditorUi = (el: Element | null) => !!el?.closest("[data-site-editor]");

function textNodeAt(x: number, y: number): Text | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | null | undefined = null;
  if (d.caretPositionFromPoint) node = d.caretPositionFromPoint(x, y)?.offsetNode;
  else if (d.caretRangeFromPoint) node = d.caretRangeFromPoint(x, y)?.startContainer;
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const t = node as Text;
  if (!t.nodeValue?.trim() || inEditorUi(t.parentElement)) return null;
  // caret functions return the nearest text even when you click empty space
  const r = document.createRange();
  r.selectNodeContents(t);
  for (const rect of Array.from(r.getClientRects())) {
    if (x >= rect.left - 3 && x <= rect.right + 3 && y >= rect.top - 3 && y <= rect.bottom + 3) return t;
  }
  return null;
}

function targetAt(x: number, y: number): Target | null {
  const stack = document.elementsFromPoint(x, y).filter((el) => !inEditorUi(el));
  if (!stack.length) return null;
  const t: Target = { x, y };

  const node = textNodeAt(x, y);
  if (node) t.text = { node, scope: scopeOf(node.parentElement), original: originalText(node) };

  if (!node) {
    const img = stack.find(
      (el) => el.tagName === "IMG" && !el.closest(".opacity-0"),
    ) as HTMLImageElement | undefined;
    if (img) t.img = { el: img, scope: scopeOf(img), original: originalAttr(img, "src") };
  }

  const a = (node?.parentElement?.closest("a") ??
    stack.map((el) => el.closest("a")).find(Boolean)) as HTMLAnchorElement | null | undefined;
  if (a && a.getAttribute("href") !== null)
    t.link = { el: a, scope: scopeOf(a), original: originalAttr(a, "href") };

  return t.text || t.img || t.link ? t : null;
}

function highlightRect(t: Target): DOMRect | null {
  if (t.text) {
    const r = document.createRange();
    r.selectNodeContents(t.text.node);
    return r.getBoundingClientRect();
  }
  if (t.img) return t.img.el.getBoundingClientRect();
  if (t.link) return t.link.el.getBoundingClientRect();
  return null;
}

/** Shrink big photos before upload (max 1600px), so the database stays small. */
async function prepareImage(file: File): Promise<Blob> {
  if (file.type === "image/gif" || file.size < 350_000) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b || file), type, 0.85));
}

async function api(method: string, path: string, body?: unknown) {
  const token = adminToken();
  if (!token) throw new Error("login");
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) throw new Error("login");
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Save failed");
  return res.json();
}

async function saveEdit(edit: SiteEdit, original: string) {
  if (edit.value === original) {
    await api("DELETE", "/api/content", { scope: edit.scope, kind: edit.kind, original });
    removeLocalEdit(edit.scope, edit.kind, original);
  } else {
    await api("PUT", "/api/content", edit);
    putLocalEdit(edit);
  }
}

const reportError = (err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === "login") toast.error("Your admin login has expired. Log in again at /samu.");
  else toast.error(msg);
};

const SiteEditor = () => {
  const { pathname } = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);
  const [editing, setEditing] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [hover, setHover] = useState<{ rect: DOMRect; label: string } | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const altDown = useRef(false);

  // Re-apply edits whenever the page changes (they are stored per page).
  useEffect(() => refreshAll(), [pathname]);

  // Only logged-in admins see the editor (never on the admin pages).
  useEffect(() => {
    setIsAdmin(!!adminToken() && !pathname.startsWith("/samu"));
  }, [pathname]);

  // The dashboard's "Edit website" button opens the site in edit mode.
  useEffect(() => {
    if (isAdmin && localStorage.getItem("samu_edit") === "1") {
      localStorage.removeItem("samu_edit");
      setEditing(true);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (editing) loadEdits(true);
    else {
      setHover(null);
      setTarget(null);
    }
  }, [editing]);

  useEffect(() => setTarget(null), [pathname]);

  const active = editing && !browsing;

  // Intercept clicks and hovers on the page while editing.
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const onKey = (e: KeyboardEvent) => {
      altDown.current = e.altKey;
      if (e.key === "Escape") setTarget(null);
    };
    const onMove = (e: PointerEvent) => {
      if (altDown.current || inEditorUi(e.target as Element)) return setHover(null);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const t = targetAt(e.clientX, e.clientY);
        const rect = t && highlightRect(t);
        setHover(
          t && rect
            ? { rect, label: t.text ? (t.link ? "Text · Link" : "Text") : t.img ? (t.link ? "Image · Link" : "Image") : "Link" }
            : null,
        );
      });
    };
    const block = (e: Event) => {
      if (altDown.current || inEditorUi(e.target as Element)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };
    const onClick = (e: MouseEvent) => {
      if (altDown.current || inEditorUi(e.target as Element)) return;
      block(e);
      const t = targetAt(e.clientX, e.clientY);
      if (t) setTarget(t);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", block, true);
    window.addEventListener("auxclick", block, true);
    document.documentElement.classList.add("site-editing");
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", block, true);
      window.removeEventListener("auxclick", block, true);
      document.documentElement.classList.remove("site-editing");
      setHover(null);
    };
  }, [active]);

  if (!isAdmin) return null;

  if (!editing) {
    return (
      <div data-site-editor className="fixed bottom-4 left-4 z-[200]">
        <button
          onClick={() => setEditing(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-charity-neutral-900 text-white text-sm font-semibold shadow-xl hover:bg-black"
        >
          <Pencil className="h-4 w-4" /> Edit website
        </button>
      </div>
    );
  }

  return (
    <div data-site-editor>
      {/* hover outline */}
      {active && hover && !target && (
        <div
          className="fixed z-[190] pointer-events-none rounded-md ring-2 ring-sky-500 bg-sky-400/10 transition-all duration-75"
          style={{ left: hover.rect.left - 4, top: hover.rect.top - 3, width: hover.rect.width + 8, height: hover.rect.height + 6 }}
        >
          <span className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-sky-500 text-white text-[11px] font-semibold whitespace-nowrap">
            {hover.label} · click to edit
          </span>
        </div>
      )}

      {target && <EditPopover target={target} onClose={() => setTarget(null)} />}

      {/* toolbar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-2 pl-4 pr-2 py-2 rounded-full bg-charity-neutral-900/95 text-white shadow-2xl backdrop-blur max-w-[calc(100vw-1rem)]">
        <MousePointerClick className="h-4 w-4 text-sky-300 shrink-0" />
        <span className="text-sm hidden sm:inline">
          {browsing ? "Browsing: click around normally" : "Click any text, image or link to change it · hold Alt to click normally"}
        </span>
        <button
          onClick={() => setBrowsing((b) => !b)}
          className="ml-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-sm font-semibold whitespace-nowrap"
        >
          {browsing ? "Back to editing" : "Browse"}
        </button>
        <button
          onClick={() => {
            setEditing(false);
            setBrowsing(false);
          }}
          className="px-3 py-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-sm font-semibold whitespace-nowrap"
        >
          Done
        </button>
      </div>
    </div>
  );
};

const EditPopover = ({ target, onClose }: { target: Target; onClose: () => void }) => {
  const { text, img, link } = target;
  const [textValue, setTextValue] = useState(() =>
    text ? getEdit(text.scope, "text", text.original) ?? text.original : "",
  );
  const [linkValue, setLinkValue] = useState(() =>
    link ? getEdit(link.scope, "href", link.original) ?? link.original : "",
  );
  const [imgValue, setImgValue] = useState(() =>
    img ? getEdit(img.scope, "img", img.original) ?? img.original : "",
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: target.x, top: target.y + 16 });

  // keep the box on screen
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = Math.min(Math.max(8, target.x - w / 2), window.innerWidth - w - 8);
    let top = target.y + 18;
    if (top + h > window.innerHeight - 70) top = Math.max(8, target.y - h - 18);
    setPos({ left, top });
  }, [target]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const hasEdits =
    (text && getEdit(text.scope, "text", text.original) !== undefined) ||
    (link && getEdit(link.scope, "href", link.original) !== undefined) ||
    (img && getEdit(img.scope, "img", img.original) !== undefined);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      if (text) {
        const value = textValue.replace(/\s+$/, "").replace(/^\s+/, "");
        await saveEdit({ scope: text.scope, kind: "text", original: text.original, value }, text.original);
      }
      if (link) {
        await saveEdit({ scope: link.scope, kind: "href", original: link.original, value: linkValue.trim() }, link.original);
      }
      if (img) {
        let value = imgValue.trim();
        if (file) {
          const token = adminToken();
          if (!token) throw new Error("login");
          const body = new FormData();
          body.append("file", await prepareImage(file), file.name);
          const res = await fetch("/api/content/media", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body,
          });
          if (res.status === 401) throw new Error("login");
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || "Upload failed");
          value = data.url;
        }
        await saveEdit({ scope: img.scope, kind: "img", original: img.original, value }, img.original);
      }
      refreshAll();
      toast.success("Saved. Visitors will see it within a few seconds.");
      onClose();
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  }, [text, link, img, textValue, linkValue, imgValue, file, onClose]);

  const reset = useCallback(async () => {
    setSaving(true);
    try {
      if (text) await saveEdit({ scope: text.scope, kind: "text", original: text.original, value: text.original }, text.original);
      if (link) await saveEdit({ scope: link.scope, kind: "href", original: link.original, value: link.original }, link.original);
      if (img) await saveEdit({ scope: img.scope, kind: "img", original: img.original, value: img.original }, img.original);
      refreshAll();
      toast.success("Back to the original.");
      onClose();
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  }, [text, link, img, onClose]);

  const where = (scope: string) => (scope === "global" ? "Menu / footer (every page)" : `This page (${scope})`);

  return (
    <div
      ref={boxRef}
      className="fixed z-[210] w-[min(26rem,calc(100vw-1rem))] rounded-2xl bg-white text-charity-neutral-800 shadow-2xl ring-1 ring-black/10 p-4 space-y-4"
      style={pos}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-charity-neutral-500">
          {where((text || img || link)!.scope)}
        </p>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-charity-neutral-100" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="-mt-2 text-[11px] text-charity-neutral-500">
        {(text || img || link)!.scope === "global"
          ? "Changes the same text/image/link everywhere in the menu and footer."
          : "If the exact same text appears twice on this page, both change."}
      </p>

      {text && (
        <label className="block">
          <span className="flex items-center gap-1.5 text-sm font-semibold mb-1.5">
            <Type className="h-4 w-4" /> Text
          </span>
          <textarea
            autoFocus
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            rows={Math.min(8, Math.max(2, Math.ceil(textValue.length / 45)))}
            className="w-full rounded-lg border border-charity-neutral-300 p-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          {getEdit(text.scope, "text", text.original) !== undefined && (
            <span className="block mt-1 text-xs text-charity-neutral-500 line-clamp-2">Original: {text.original}</span>
          )}
        </label>
      )}

      {img && (
        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold mb-1.5">
            <ImageIcon className="h-4 w-4" /> Image
          </span>
          <img src={preview ?? imgValue} alt="" className="w-full h-36 object-cover rounded-lg bg-charity-neutral-100" />
          <div className="mt-2 flex gap-2">
            <label className="flex-1 text-center cursor-pointer px-3 py-2 rounded-lg bg-charity-neutral-100 hover:bg-charity-neutral-200 text-sm font-semibold">
              Upload new image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setFile(f);
                  setPreview(URL.createObjectURL(f));
                }}
              />
            </label>
          </div>
          {!file && (
            <input
              value={imgValue}
              onChange={(e) => setImgValue(e.target.value)}
              placeholder="or paste an image address"
              className="mt-2 w-full rounded-lg border border-charity-neutral-300 p-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          )}
        </div>
      )}

      {link && (
        <label className="block">
          <span className="flex items-center gap-1.5 text-sm font-semibold mb-1.5">
            <Link2 className="h-4 w-4" /> Link goes to
          </span>
          <input
            autoFocus={!text && !img}
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            placeholder="/about or https://…"
            className="w-full rounded-lg border border-charity-neutral-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </label>
      )}

      <div className="flex items-center gap-2 pt-1">
        {hasEdits && (
          <button
            onClick={reset}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-charity-neutral-600 hover:bg-charity-neutral-100 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" /> Undo my change
          </button>
        )}
        <div className="flex-1" />
        <button onClick={onClose} className="px-3 py-2 rounded-lg text-sm font-semibold hover:bg-charity-neutral-100">
          Cancel
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
};

export default SiteEditor;
