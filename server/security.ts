import type { NextFunction, Request, Response } from "express";

/*
 * Security headers and request checks shared by the whole server.
 * The same headers are also set for the static site in vercel.json.
 */

/** Which sites the browser may load things from (Content Security Policy). */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https://cdn.builder.io",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src https://www.google.com https://calendly.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  if (req.path.startsWith("/api/")) {
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
  }
  next();
}

/** The visitor's IP address (Vercel puts the real one first in x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
  return first || req.socket.remoteAddress || "unknown";
}

/** Header the site's own pages send with every change. */
export const CSRF_HEADER = "x-requested-with";
export const CSRF_VALUE = "tabasamu";

/**
 * Blocks cross-site request forgery: any request that changes something
 * must come from this site's own pages. Browsers never let another website
 * add our custom header, and they always send the true Origin.
 */
export function csrfGuard(req: Request, res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.get(CSRF_HEADER) !== CSRF_VALUE) {
    return res.status(403).json({ error: "forbidden" });
  }
  const origin = req.get("origin");
  if (origin) {
    const host = req.get("x-forwarded-host") || req.get("host");
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* invalid origin */
    }
    if (!host || originHost !== host) {
      return res.status(403).json({ error: "forbidden" });
    }
  }
  next();
}

/** Admin and login responses must never be cached anywhere. */
export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "no-store");
  next();
}

/** Checks the first bytes of an upload really are an image of an allowed type. */
export function isRealImage(buf: Buffer, mime: string): boolean {
  const b = buf;
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const gif = b.subarray(0, 4).toString("ascii") === "GIF8";
  const webp =
    b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP";
  return (
    (mime === "image/jpeg" && jpeg) ||
    (mime === "image/png" && png) ||
    (mime === "image/gif" && gif) ||
    (mime === "image/webp" && webp)
  );
}
