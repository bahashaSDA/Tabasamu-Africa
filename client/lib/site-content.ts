import type { SiteEdit } from "@shared/site-content";
import { sessionActive } from "./admin-session";

/*
 * Applies the admin's website edits to the live page.
 *
 * Every edit says: "on this page (or in the menu/footer everywhere), show
 * VALUE instead of ORIGINAL". It works on three kinds of things:
 *   text  - any piece of text, down to a single full stop
 *   img   - an image's address
 *   href  - where a link goes
 *
 * A MutationObserver watches the page, so text React renders later (new
 * pages, carousel slides, opened menus) is replaced as soon as it appears,
 * before the browser paints it.
 */

const CACHE_KEY = "site_edits_v1";
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);

let edits = new Map<string, string>(); // "scope|kind|original" -> value
let observer: MutationObserver | null = null;
const listeners = new Set<() => void>();

// What each node showed originally, and what we last set it to.
const textOriginal = new WeakMap<Text, string>();
const textApplied = new WeakMap<Text, string>();
const attrOriginal = new WeakMap<Element, string>();
const attrApplied = new WeakMap<Element, string>();

const keyOf = (scope: string, kind: string, original: string) =>
  `${scope}|${kind}|${original}`;

export const currentPath = () => {
  const p = window.location.pathname.replace(/\/+$/, "");
  return p === "" ? "/" : p;
};

/** Admin pages are never edited. */
const isAdminPage = () => currentPath().startsWith("/samu");

/** Menu and footer edits apply on every page; everything else per page. */
export const scopeOf = (el: Element | null) =>
  el?.closest("nav, footer") ? "global" : currentPath();

const isEditorUi = (el: Element | null) => !!el?.closest("[data-site-editor]");

export function getEdit(scope: string, kind: SiteEdit["kind"], original: string) {
  return edits.get(keyOf(scope, kind, original));
}

export function allEdits(): SiteEdit[] {
  return [...edits.entries()].map(([k, value]) => {
    const [scope, kind, ...rest] = k.split("|");
    return { scope, kind: kind as SiteEdit["kind"], original: rest.join("|"), value };
  });
}

export function onEditsChange(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setEdits(list: SiteEdit[]) {
  edits = new Map(list.map((e) => [keyOf(e.scope, e.kind, e.original), e.value]));
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked: fine */
  }
  refreshAll();
  listeners.forEach((fn) => fn());
}

/** Update one edit locally (after saving it on the server). */
export function putLocalEdit(e: SiteEdit) {
  setEdits([...allEdits().filter((x) => !(x.scope === e.scope && x.kind === e.kind && x.original === e.original)), e]);
}

export function removeLocalEdit(scope: string, kind: SiteEdit["kind"], original: string) {
  setEdits(allEdits().filter((x) => !(x.scope === scope && x.kind === kind && x.original === original)));
}

// ---- Applying ---------------------------------------------------------------

/** The original (unedited) text of a text node. */
export function originalText(node: Text): string {
  const cur = node.nodeValue ?? "";
  if (textApplied.get(node) === cur && textOriginal.has(node)) return textOriginal.get(node)!;
  return cur.trim();
}

function refreshText(node: Text) {
  const parent = node.parentElement;
  if (!parent || SKIP_TAGS.has(parent.tagName) || isEditorUi(parent)) return;
  const cur = node.nodeValue ?? "";
  let orig: string;
  if (textApplied.get(node) === cur && textOriginal.has(node)) {
    orig = textOriginal.get(node)!;
  } else {
    orig = cur.trim();
    if (!orig) return;
    textOriginal.set(node, orig);
  }
  const value = edits.get(keyOf(scopeOf(parent), "text", orig));
  const lead = cur.match(/^\s*/)![0];
  const trail = cur.length > lead.length ? cur.match(/\s*$/)![0] : "";
  const desired = lead + (value ?? orig) + trail;
  textApplied.set(node, desired);
  if (desired !== cur) node.nodeValue = desired;
}

/** The original (unedited) value of an image src or link href. */
export function originalAttr(el: Element, attr: "src" | "href"): string {
  const cur = el.getAttribute(attr) ?? "";
  if (attrApplied.get(el) === cur && attrOriginal.has(el)) return attrOriginal.get(el)!;
  return cur;
}

/** Defence in depth: only ever apply safe addresses (never javascript: etc.). */
export function isSafeUrl(value: string, kind: "img" | "href") {
  const v = value.trim();
  return (
    v.startsWith("/") ||
    v.startsWith("#") ||
    /^https?:\/\//i.test(v) ||
    (kind === "href" && /^(mailto|tel):/i.test(v))
  );
}

/** If this link's destination was edited, the new destination (else null). */
export function editedHref(a: Element): string | null {
  const cur = a.getAttribute("href");
  if (cur === null || !attrOriginal.has(a)) return null;
  const orig = attrOriginal.get(a)!;
  return attrApplied.get(a) === cur && cur !== orig ? cur : null;
}

function refreshAttr(el: Element) {
  if (isEditorUi(el)) return;
  const attr = el.tagName === "IMG" ? "src" : el.tagName === "A" ? "href" : null;
  if (!attr) return;
  const cur = el.getAttribute(attr);
  if (cur === null) return;
  let orig: string;
  if (attrApplied.get(el) === cur && attrOriginal.has(el)) orig = attrOriginal.get(el)!;
  else {
    orig = cur;
    attrOriginal.set(el, orig);
  }
  const kind = attr === "src" ? "img" : "href";
  const edited = edits.get(keyOf(scopeOf(el), kind, orig));
  const value = edited !== undefined && isSafeUrl(edited, kind) ? edited : undefined;
  const desired = value ?? orig;
  attrApplied.set(el, desired);
  if (desired !== cur) {
    el.setAttribute(attr, desired);
    if (attr === "src") el.removeAttribute("srcset");
  }
}

function refreshTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return refreshText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP_TAGS.has(el.tagName) || isEditorUi(el)) return;
  refreshAttr(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) refreshText(n as Text);
    else refreshAttr(n as Element);
    n = walker.nextNode();
  }
}

export function refreshAll() {
  if (typeof document === "undefined" || !document.body || isAdminPage()) return;
  refreshTree(document.body);
}

// ---- Start-up -----------------------------------------------------------------

/** Start watching the page. Call once, before React renders. */
export function startSiteContent() {
  if (typeof window === "undefined" || observer) return;

  // Apply the last known edits immediately (no flash of old text)...
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (Array.isArray(cached)) edits = new Map(cached.map((e: SiteEdit) => [keyOf(e.scope, e.kind, e.original), e.value]));
  } catch {
    /* ignore */
  }

  observer = new MutationObserver((mutations) => {
    if (isAdminPage()) return;
    for (const m of mutations) {
      if (m.type === "characterData") refreshText(m.target as Text);
      else if (m.type === "attributes") refreshAttr(m.target as Element);
      else m.addedNodes.forEach(refreshTree);
    }
  });
  const begin = () => {
    observer!.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["src", "href"],
    });
    refreshAll();
  };
  if (document.body) begin();
  else document.addEventListener("DOMContentLoaded", begin, { once: true });

  // ...then fetch the latest from the server.
  loadEdits(isEditor());
}

export async function loadEdits(fresh = false) {
  try {
    const res = await fetch(`/api/content${fresh ? "?fresh=1" : ""}`);
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data?.edits)) setEdits(data.edits);
  } catch {
    /* offline: keep cached edits */
  }
}

// ---- Admin session -------------------------------------------------------------

/** Whether the admin is logged in (the server still checks every request). */
export const isEditor = () => sessionActive();
