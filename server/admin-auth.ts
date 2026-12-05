import { createHash } from "crypto";

/*
 * Admin login settings for /samu.
 *
 * The password is NOT stored in the code (this repository is public).
 * On Vercel it comes from the ADMIN_PASSWORD environment variable:
 *   Vercel → project → Settings → Environment Variables → ADMIN_PASSWORD
 * Change it there and redeploy to change the admin password.
 */

export const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "teamtabasamu";

const LOCAL_DEV_PASSWORD = "localadmin";

/** The admin password, or null when it has not been set on Vercel. */
export const ADMIN_PASSWORD: string | null =
  process.env.ADMIN_PASSWORD ||
  process.env.DEFAULT_ADMIN_PASS ||
  (process.env.VERCEL ? null : LOCAL_DEV_PASSWORD);

if (!process.env.VERCEL && ADMIN_PASSWORD === LOCAL_DEV_PASSWORD) {
  console.log(
    `Local admin login: ${ADMIN_USERNAME} / ${LOCAL_DEV_PASSWORD} (set ADMIN_PASSWORD to change)`,
  );
}

/*
 * Secret used to sign login tokens. Derived from secrets that only exist in
 * the Vercel settings, so nobody can forge a token from the public code.
 * Changing the password also logs out every existing session.
 */
export const JWT_SECRET =
  process.env.JWT_SECRET ||
  createHash("sha256")
    .update(
      `samu-login:${ADMIN_PASSWORD ?? ""}:${process.env.BLOB_READ_WRITE_TOKEN ?? ""}`,
    )
    .digest("hex");
