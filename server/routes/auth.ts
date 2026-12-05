import { Router } from "express";
import jwt from "jsonwebtoken";
import { createHash, timingSafeEqual } from "crypto";
import { ADMIN_PASSWORD, ADMIN_USERNAME, JWT_SECRET } from "../admin-auth.js";

const router = Router();

function sameText(a: string, b: string) {
  // Compare hashes so the check takes the same time whatever was typed.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

router.post("/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: "username and password required" });
  if (!ADMIN_PASSWORD) {
    console.error(
      "ADMIN_PASSWORD is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.",
    );
    return res.status(503).json({ error: "admin login is not configured" });
  }
  const ok =
    sameText(String(username), ADMIN_USERNAME) &&
    sameText(String(password), ADMIN_PASSWORD);
  if (!ok) return res.status(401).json({ error: "invalid credentials" });
  const token = jwt.sign({ sub: ADMIN_USERNAME, username: ADMIN_USERNAME }, JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({ token });
});

export function requireAuth(req: any, res: any, next: any) {
  const auth = req.headers["authorization"] as string | undefined;
  let token: string | undefined;
  if (auth && auth.startsWith("Bearer ")) token = auth.slice(7);
  if (!token) token = req.query?.token;
  if (!token) return res.status(401).json({ error: "unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "invalid token" });
  }
}

export default router;
