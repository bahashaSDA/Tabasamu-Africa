import { Router } from "express";
import multer from "multer";
import { randomUUID } from "crypto";
import { sqlite } from "../db.js";
import { requireAuth } from "./auth.js";
import type { SiteEdit } from "../../shared/site-content.js";
import { isRealImage } from "../security.js";

/*
 * Website editing ("Edit website" mode in /samu).
 *
 *   GET    /api/content            public: every edit, applied by the site
 *   PUT    /api/content            admin: save one edit
 *   DELETE /api/content            admin: undo one edit (back to original)
 *   POST   /api/content/media      admin: upload an image, returns its URL
 *   GET    /api/content/media/:id  public: serve an uploaded image
 */

const router = Router();
const KINDS = new Set(["text", "img", "href"]);
const MAX_LEN = 20_000;

function validEdit(body: any): SiteEdit | string {
  const { scope, kind, original, value } = body || {};
  if (typeof scope !== "string" || !(scope === "global" || scope.startsWith("/")))
    return "invalid scope";
  if (!KINDS.has(kind)) return "invalid kind";
  if (typeof original !== "string" || !original.trim()) return "invalid original";
  if (typeof value !== "string") return "invalid value";
  if (original.length > MAX_LEN || value.length > MAX_LEN) return "too long";
  if (kind !== "text") {
    const v = value.trim();
    // only site paths, web links, email and phone links; never javascript:
    const ok =
      v.startsWith("/") ||
      v.startsWith("#") ||
      /^https?:\/\//i.test(v) ||
      (kind === "href" && /^(mailto|tel):/i.test(v));
    if (!ok) return "links and images must start with /, https://, mailto: or tel:";
  }
  return { scope, kind, original, value };
}

router.get("/", (_req, res) => {
  const edits = sqlite
    .prepare("SELECT scope, kind, original, value, updated_at FROM site_content")
    .all();
  // Visitors may get a copy up to 10s old; editors bypass with ?fresh=1.
  res.set(
    "Cache-Control",
    _req.query.fresh ? "no-store" : "public, max-age=0, s-maxage=10, stale-while-revalidate=60",
  );
  res.json({ edits });
});

router.put("/", requireAuth, (req, res) => {
  const edit = validEdit(req.body);
  if (typeof edit === "string") return res.status(400).json({ error: edit });
  sqlite
    .prepare(
      `INSERT INTO site_content (scope, kind, original, value, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(scope, kind, original) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .run(edit.scope, edit.kind, edit.original, edit.value, Date.now());
  res.json({ ok: true });
});

router.delete("/", requireAuth, (req, res) => {
  const { scope, kind, original } = req.body || {};
  sqlite
    .prepare("DELETE FROM site_content WHERE scope = ? AND kind = ? AND original = ?")
    .run(scope, kind, original);
  res.json({ ok: true });
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

router.post("/media", requireAuth, upload.single("file"), (req, res) => {
  const file = (req as typeof req & {
    file?: { buffer: Buffer; mimetype: string };
  }).file;
  if (!file) return res.status(400).json({ error: "no file" });
  // check the file's real bytes, not just the type the browser claims
  if (!isRealImage(file.buffer, file.mimetype))
    return res.status(400).json({ error: "only JPEG, PNG, WebP or GIF images" });
  const id = randomUUID();
  sqlite
    .prepare("INSERT INTO site_media (id, mime, data, created_at) VALUES (?, ?, ?, ?)")
    .run(id, file.mimetype, file.buffer, Date.now());
  res.json({ ok: true, url: `/api/content/media/${id}` });
});

router.get("/media/:id", (req, res) => {
  const row = sqlite
    .prepare("SELECT mime, data FROM site_media WHERE id = ?")
    .get(req.params.id) as { mime: string; data: Buffer } | undefined;
  if (!row) return res.status(404).end();
  res.set("Content-Type", row.mime);
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Content-Security-Policy", "default-src 'none'; sandbox");
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.send(row.data);
});

export default router;
