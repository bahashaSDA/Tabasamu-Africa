import "dotenv/config";
import express from "express";
import { handleDemo } from "./routes/demo.js";
import { adminRouter } from "./routes/samu-admin.js";
import authRouter, { requireAuth } from "./routes/auth.js";
import { ensureDb, saveDb } from "./db.js";
import siteContentRouter from "./routes/site-content.js";
import { csrfGuard, noStore, securityHeaders } from "./security.js";

export function createServer() {
  const app = express();

  // ---- Security ----------------------------------------------------------
  app.disable("x-powered-by"); // don't advertise the server software
  app.set("trust proxy", process.env.VERCEL ? 1 : false);
  app.use(securityHeaders); // CSP, HSTS, no framing, nosniff, ...
  // No CORS: only this site's own pages may call the API.
  app.use(express.json({ limit: "200kb" }));
  app.use(express.urlencoded({ extended: false, limit: "200kb" }));
  app.use("/api", csrfGuard); // changes must come from our own pages
  app.use(["/api/auth", "/api/admin"], noStore);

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

  // Unknown API routes
  app.use("/api", (_req, res) => res.status(404).json({ error: "not found" }));

  // Never leak error details (stack traces) to visitors
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      if (res.headersSent) return;
      const status =
        (err as { status?: number; statusCode?: number })?.status ??
        (err as { statusCode?: number })?.statusCode ??
        500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: status === 413 ? "request too large" : "something went wrong",
      });
    },
  );

  return app;
}
