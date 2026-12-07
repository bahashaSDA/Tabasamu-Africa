// vite.config.ts
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react(), expressPlugin()],
  server: {
    port: 8080,
    fs: {
      allow: [
        // Allow serving files from the project root
        "..",
        // Explicitly allow node_modules from the project root
        path.resolve(__dirname, "../node_modules"),
      ],
      // never serve secrets or server code to the browser
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "server/**"],
    },
  },
  build: {
    outDir: "dist/spa",
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client"), // <-- Updated to point to /client
      "@shared": path.resolve(__dirname, "shared"), // <-- Add shared alias
    },
  },
});

/** In development, run the Express API (/api/*) inside the Vite dev server. */
function expressPlugin(): Plugin {
  return {
    name: "express-plugin",
    apply: "serve",
    async configureServer(server) {
      const { createServer } = await import("./server/index");
      server.middlewares.use(createServer());
    },
  };
}
