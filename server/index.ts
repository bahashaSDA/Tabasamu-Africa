import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo.js";
import { adminRouter } from "./routes/samu-admin.js";
import authRouter, { requireAuth } from "./routes/auth.js";
import { ensureDb, saveDb } from "./db.js";
import siteContentRouter from "./routes/site-content.js";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Database: load the latest copy before admin requests and save it after
  // any change. (Only does work on Vercel; locally SQLite writes to disk.)
  app.use(["/api/auth", "/api/admin", "/api/content"], async (req, res, next) => {
    try {
      await ensureDb();
    } catch (err) {
      console.error("Failed to load database", err);
      return res.status(503).json({ error: "database unavailable" });
    }
    const changesData =
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.originalUrl !== "/api/auth/login";
    if (changesData) {
      // Hold the response until the database is saved, so a success message
      // means the change is really stored.
      const end = res.end.bind(res) as (...a: unknown[]) => typeof res;
      res.end = ((...args: unknown[]) => {
        const save = res.statusCode < 400 ? saveDb() : Promise.resolve();
        save
          .catch((err) => console.error("Failed to save database", err))
          .finally(() => end(...args));
        return res;
      }) as typeof res.end;
    }
    next();
  });

  // Auth
  app.use("/api/auth", authRouter);

  // Website edits ("Edit website" mode): reading is public, changes need login
  app.use("/api/content", siteContentRouter);

  // Admin tracking API (protected)
  app.use("/api/admin", requireAuth, adminRouter);

  return app;
}
