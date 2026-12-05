import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import Database from "better-sqlite3";
import bcrypt from "bcrypt";
import { get, head, put } from "@vercel/blob";
import { runMigrations } from "./migrate.js";

/*
 * The admin database is one plain SQLite file.
 *
 * - On your computer (pnpm dev / pnpm start) it lives in server/data/db.sqlite.
 * - On Vercel the project folder is read-only, so the same SQLite file is kept
 *   in a PRIVATE Vercel Blob store (connected in the Vercel dashboard, which
 *   sets BLOB_READ_WRITE_TOKEN automatically). The server loads it into memory,
 *   runs queries exactly as before, and saves the file back after each change.
 */

export const dataDir = path.resolve(process.cwd(), "server/data");
const BLOB_PATH = "samu/db.sqlite";
export const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;

// Live binding: modules that import { sqlite } always see the current database.
export let sqlite: Database.Database;

function prepare(db: Database.Database) {
  runMigrations(db);
  seedDefaultAdmin(db);
  return db;
}

function seedDefaultAdmin(db: Database.Database) {
  const DEFAULT_ADMIN = process.env.DEFAULT_ADMIN || "teamtabasamu";
  const DEFAULT_PASS =
    process.env.DEFAULT_ADMIN_PASS || "teamtabasamu908Q@2025";
  try {
    const row = db
      .prepare("SELECT id FROM admins WHERE username = ?")
      .get(DEFAULT_ADMIN);
    if (!row) {
      db.prepare(
        "INSERT INTO admins (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)",
      ).run(
        randomUUID(),
        DEFAULT_ADMIN,
        bcrypt.hashSync(DEFAULT_PASS, 10),
        Date.now(),
      );
      console.log("Seeded default admin user", DEFAULT_ADMIN);
    }
  } catch (err) {
    console.error("Failed to seed admin", err);
  }
}

if (!useBlob) {
  if (process.env.VERCEL) {
    console.warn(
      "No Vercel Blob store connected: admin data is temporary and will be lost. " +
        "Connect one in Vercel → Storage → Blob.",
    );
    sqlite = prepare(new Database(":memory:"));
  } else {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    sqlite = prepare(new Database(path.join(dataDir, "db.sqlite")));
  }
}

// ---- Vercel Blob storage -------------------------------------------------

let blobEtag: string | null = null;
let lastCheck = 0;
let loading: Promise<void> | null = null;
const CHECK_EVERY_MS = 5000;

async function loadFromBlob() {
  lastCheck = Date.now();
  if (sqlite) {
    // Only download again if another server instance saved a newer copy.
    const meta = await head(BLOB_PATH).catch(() => null);
    if (!meta || meta.etag === blobEtag) return;
  }
  const res = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!res || res.statusCode !== 200) {
    if (sqlite) return;
    // First run: create a fresh database and store it.
    sqlite = prepare(new Database(":memory:"));
    await saveDb();
    return;
  }
  const buf = Buffer.from(await new Response(res.stream).arrayBuffer());
  const next = prepare(new Database(buf));
  sqlite?.close();
  sqlite = next;
  blobEtag = res.blob.etag;
}

/** Make sure the latest database is loaded. No-op when running locally. */
export async function ensureDb() {
  if (!useBlob) return;
  if (sqlite && Date.now() - lastCheck < CHECK_EVERY_MS) return;
  loading ??= loadFromBlob().finally(() => (loading = null));
  await loading;
}

/** Save the database after a change. No-op when running locally. */
export async function saveDb() {
  if (!useBlob || !sqlite) return;
  const result = await put(BLOB_PATH, sqlite.serialize(), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/x-sqlite3",
  });
  blobEtag = result.etag;
  lastCheck = Date.now();
}

/** Store a dated copy of the database. Returns the backup file name. */
export async function backupDb() {
  const file = `db-${Date.now()}.sqlite`;
  if (useBlob) {
    await put(`samu/backups/${file}`, sqlite.serialize(), {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/x-sqlite3",
    });
  } else {
    const backupsDir = path.join(dataDir, "backups");
    if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
    fs.writeFileSync(path.join(backupsDir, file), sqlite.serialize());
  }
  return file;
}
