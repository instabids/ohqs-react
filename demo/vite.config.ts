import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const demoDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(demoDir, "..");

export default defineConfig({
  root: demoDir,
  base: process.env.BASE_PATH || "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@instabids/ohqs-react": path.join(rootDir, "dist", "index.mjs"),
    },
  },
  build: {
    outDir: path.join(rootDir, "_site"),
    emptyOutDir: true,
  },
});
