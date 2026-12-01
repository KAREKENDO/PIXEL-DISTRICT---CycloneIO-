import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  server: {
    port: 5180,
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
    proxy: {
      "/api": { target: "http://localhost:3060", changeOrigin: true },
      "/ws": { target: "ws://localhost:3060", ws: true },
    },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
