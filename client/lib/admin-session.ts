/*
 * Admin session on the browser side.
 *
 * The real login lives in a secure HttpOnly cookie that page scripts can't
 * read. Here we only remember WHEN it expires, to decide whether to show
 * admin tools. The server checks the cookie on every request.
 */

const KEY = "samu_session";

/** Header our own pages send with every change (blocks cross-site forgery). */
export const CSRF_HEADERS = { "X-Requested-With": "tabasamu" } as const;

// remove the old, readable login token from earlier versions
try {
  localStorage.removeItem("samu_token");
  localStorage.removeItem("samu_auth");
} catch {
  /* storage blocked */
}

export function sessionActive(): boolean {
  const exp = Number(localStorage.getItem(KEY) || 0);
  return exp > Date.now();
}

export function setSession(expiresAt: number) {
  localStorage.setItem(KEY, String(expiresAt));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

/** fetch() for admin calls: sends the cookie + CSRF header, handles expiry. */
export async function adminFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  for (const [k, v] of Object.entries(CSRF_HEADERS)) headers.set(k, v);
  const res = await fetch(path, { ...init, headers, credentials: "same-origin" });
  if (res.status === 401) clearSession();
  return res;
}
