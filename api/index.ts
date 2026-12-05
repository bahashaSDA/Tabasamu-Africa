// Vercel serverless function: serves every /api/* request with the Express app.
import { createServer } from "../server/index.js";

const app = createServer();

export default app;
