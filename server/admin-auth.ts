import { createHash } from "crypto";

/*
 * Admin login settings for /samu.
 *
 * The password is NOT stored in the code (this repository is public).
 * On Vercel it comes from the ADMIN_PASSWORD environment variable:
 *   Vercel → project → Settings → Environment Variables → ADMIN_PASSWORD
 * Change it there and redeploy to change the admin password.
 *
 * Optional two-step login: set ADMIN_TOTP_SECRET (a base32 key added to an
 * authenticator app). Then login also asks for the app's 6-digit code.
 */

export const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "teamtabasamu";

const LOCAL_DEV_PASSWORD = "localadmin";
const MIN_PASSWORD_LENGTH = 12;

const configured =
  process.env.ADMIN_PASSWORD || process.env.DEFAULT_ADMIN_PASS || null;

/** The admin password, or null when it is missing / too weak on Vercel. */
export const ADMIN_PASSWORD: string | null = process.env.VERCEL
  ? configured && configured.length >= MIN_PASSWORD_LENGTH
    ? configured
    : null
  : configured || LOCAL_DEV_PASSWORD;

export const ADMIN_PASSWORD_PROBLEM: string | null = !process.env.VERCEL
  ? null
  : !configured
    ? "ADMIN_PASSWORD is not set. Add it in Vercel → Settings → Environment Variables, then redeploy."
    : configured.length < MIN_PASSWORD_LENGTH
      ? `ADMIN_PASSWORD is too short (needs at least ${MIN_PASSWORD_LENGTH} characters).`
      : null;

if (!process.env.VERCEL && ADMIN_PASSWORD === LOCAL_DEV_PASSWORD) {
  console.log(
    `Local admin login: ${ADMIN_USERNAME} / ${LOCAL_DEV_PASSWORD} (set ADMIN_PASSWORD to change)`,
  );
}

/** Authenticator-app secret for two-step login, if enabled. */
export const ADMIN_TOTP_SECRET = (process.env.ADMIN_TOTP_SECRET || "").trim() || null;

/*
 * Secret used to sign login sessions. Derived from secrets that only exist
 * in the Vercel settings, so nobody can forge a session from the public
 * code. Changing the password also ends every existing session.
 */
export const JWT_SECRET =
  process.env.JWT_SECRET ||
  createHash("sha256")
    .update(
      `samu-login:${ADMIN_PASSWORD ?? ""}:${process.env.BLOB_READ_WRITE_TOKEN ?? ""}:${ADMIN_TOTP_SECRET ?? ""}`,
    )
    .digest("hex");

export const JWT_ISSUER = "tabasamu-africa";
export const JWT_AUDIENCE = "samu-admin";
export const SESSION_HOURS = 12;
