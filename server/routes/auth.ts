import { Router, type Request, type Response, type NextFunction } from "express";
import jwt from "jsonwebtoken";
import { createHash, randomUUID, timingSafeEqual } from "crypto";
import {
  ADMIN_PASSWORD,
  ADMIN_PASSWORD_PROBLEM,
  ADMIN_TOTP_SECRET,
  ADMIN_USERNAME,
  JWT_AUDIENCE,
  JWT_ISSUER,
  JWT_SECRET,
  SESSION_HOURS,
} from "../admin-auth.js";
import { sqlite, saveDb } from "../db.js";
import { clientIp } from "../security.js";
import { verifyTotp } from "../totp.js";

/*
 * Admin login for /samu.
 *
 * - The session lives in an HttpOnly, Secure, SameSite=Strict cookie, so
 *   page scripts (and any injected script) can never read it, and other
 *   websites can't send it.
 * - Wrong passwords are slowed down and locked out: 5 failures from one IP
 *   in 15 minutes locks that IP (15 min, doubling each time, up to 24 h);
 *   30 failures overall in an hour locks the login for 15 minutes.
 * - Logging out ends every session (the "session epoch" changes), and
 *   changing ADMIN_PASSWORD does too.
 * - Every login attempt is recorded in Recent Activity.
 */

export const SESSION_COOKIE = "__Host-samu";

const IP_LIMIT = { max: 5, windowMs: 15 * 60_000, baseLockMs: 15 * 60_000 };
const ACCOUNT_LIMIT = { max: 30, windowMs: 60 * 60_000, baseLockMs: 15 * 60_000 };
const MAX_LOCK_MS = 24 * 60 * 60_000;

const router = Router();

// ---- helpers --------------------------------------------------------------

function sameText(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function getSetting(key: string): string | null {
  const row = sqlite.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row ? row.value : null;
}

function setSetting(key: string, value: string) {
  sqlite
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}

const sessionEpoch = () => getSetting("session_epoch") ?? "1";

function audit(type: string, req: Request, extra: Record<string, unknown> = {}) {
  try {
    sqlite
      .prepare("INSERT INTO events (id, type, payload, ts) VALUES (?, ?, ?, ?)")
      .run(
        randomUUID(),
        type,
        JSON.stringify({
          ip: clientIp(req),
          userAgent: String(req.get("user-agent") || "").slice(0, 200),
          ...extra,
        }),
        Date.now(),
      );
  } catch (err) {
    console.error("audit failed", err);
  }
}

type Attempt = { fails: number; window_start: number; locked_until: number; lock_count: number };

function getAttempt(key: string): Attempt | undefined {
  return sqlite
    .prepare("SELECT fails, window_start, locked_until, lock_count FROM login_attempts WHERE key = ?")
    .get(key) as Attempt | undefined;
}

function lockedFor(key: string, now: number): number {
  const a = getAttempt(key);
  return a && a.locked_until > now ? a.locked_until - now : 0;
}

/** Records a failure; returns true if this failure triggered a lock. */
function recordFailure(key: string, limit: typeof IP_LIMIT, now: number): boolean {
  const a = getAttempt(key);
  let fails = 1;
  let windowStart = now;
  let lockCount = a?.lock_count ?? 0;
  if (a && now - a.window_start < limit.windowMs) {
    fails = a.fails + 1;
    windowStart = a.window_start;
  }
  let lockedUntil = a?.locked_until ?? 0;
  let locked = false;
  if (fails >= limit.max) {
    lockedUntil = now + Math.min(limit.baseLockMs * 2 ** lockCount, MAX_LOCK_MS);
    lockCount += 1;
    fails = 0;
    windowStart = now;
    locked = true;
  }
  sqlite
    .prepare(
      `INSERT INTO login_attempts (key, fails, window_start, locked_until, lock_count)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET fails = excluded.fails, window_start = excluded.window_start,
         locked_until = excluded.locked_until, lock_count = excluded.lock_count`,
    )
    .run(key, fails, windowStart, lockedUntil, lockCount);
  return locked;
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

function setSessionCookie(res: Response, token: string, maxAgeSec: number) {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSec}`,
  );
}

// ---- routes ---------------------------------------------------------------

/** What the login form needs to show (is the 6-digit code required?). */
router.get("/config", (_req, res) => {
  res.json({ twoFactor: !!ADMIN_TOTP_SECRET });
});

router.post("/login", async (req, res) => {
  const now = Date.now();
  const ip = clientIp(req);
  const ipKey = `ip:${ip}`;

  if (ADMIN_PASSWORD_PROBLEM || !ADMIN_PASSWORD) {
    console.error(ADMIN_PASSWORD_PROBLEM);
    return res.status(503).json({ error: ADMIN_PASSWORD_PROBLEM || "admin login is not configured" });
  }

  const wait = Math.max(lockedFor(ipKey, now), lockedFor("account", now));
  if (wait > 0) {
    res.setHeader("Retry-After", String(Math.ceil(wait / 1000)));
    return res.status(429).json({
      error: `Too many failed attempts. Try again in ${Math.ceil(wait / 60_000)} minute(s).`,
    });
  }

  const { username, password, code } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string" || !username || !password)
    return res.status(400).json({ error: "username and password required" });
  if (username.length > 200 || password.length > 500)
    return res.status(400).json({ error: "invalid credentials" });

  let ok = sameText(username, ADMIN_USERNAME) && sameText(password, ADMIN_PASSWORD);

  if (ok && ADMIN_TOTP_SECRET) {
    const step = verifyTotp(ADMIN_TOTP_SECRET, String(code ?? "").replace(/\s/g, ""), now);
    const last = Number(getSetting("totp_last_step") ?? "0");
    if (step === null || step <= last) ok = false; // wrong or replayed code
    else setSetting("totp_last_step", String(step));
  }

  if (!ok) {
    const ipLocked = recordFailure(ipKey, IP_LIMIT, now);
    const accountLocked = recordFailure("account", ACCOUNT_LIMIT, now);
    audit(ipLocked || accountLocked ? "admin_login_locked" : "admin_login_failed", req, {
      username: username.slice(0, 60),
    });
    await saveDb().catch((err) => console.error("save failed", err));
    await sleep(400 + Math.floor(Math.random() * 400)); // slow down guessing
    return res.status(401).json({ error: "invalid credentials" });
  }

  sqlite.prepare("DELETE FROM login_attempts WHERE key = ?").run(ipKey);
  const token = jwt.sign({ sub: ADMIN_USERNAME, epoch: sessionEpoch() }, JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: `${SESSION_HOURS}h`,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  audit("admin_login_success", req);
  await saveDb().catch((err) => console.error("save failed", err));
  setSessionCookie(res, token, SESSION_HOURS * 3600);
  res.json({ ok: true, expiresAt: now + SESSION_HOURS * 3600_000 });
});

/** Logging out ends this session and every other open admin session. */
router.post("/logout", (req, res) => {
  setSetting("session_epoch", String(Number(sessionEpoch()) + 1));
  audit("admin_logout", req);
  setSessionCookie(res, "", 0);
  res.json({ ok: true });
});

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return res.status(401).json({ error: "unauthorized" });
  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as jwt.JwtPayload;
    if (payload.epoch !== sessionEpoch()) throw new Error("session ended");
    (req as Request & { user?: unknown }).user = payload;
    res.setHeader("Cache-Control", "no-store");
    next();
  } catch {
    setSessionCookie(res, "", 0);
    return res.status(401).json({ error: "unauthorized" });
  }
}

/** Lets the site check whether the admin is still logged in. */
router.get("/session", requireAuth, (req, res) => {
  const p = (req as Request & { user?: jwt.JwtPayload }).user;
  res.json({ ok: true, expiresAt: (p?.exp ?? 0) * 1000 });
});

export default router;
