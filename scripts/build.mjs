import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const tmpEsm = path.join(root, ".tmp-esm");
const tmpCjs = path.join(root, ".tmp-cjs");
const tscBin = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "tsc.cmd" : "tsc");

// 0. Generate typed forms-data.ts from data/forms.json
execFileSync(process.execPath, [path.join(root, "scripts", "gen-forms.mjs")], { stdio: "inherit" });

rmSync(distDir, { recursive: true, force: true });
rmSync(tmpEsm, { recursive: true, force: true });
rmSync(tmpCjs, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

// 1. Emit ESM + .d.ts
execFileSync(
  tscBin,
  [
    "--project",
    path.join(root, "tsconfig.json"),
    "--module",
    "ES2022",
    "--moduleResolution",
    "Bundler",
    "--declaration",
    "true",
    "--outDir",
    tmpEsm,
  ],
  { stdio: "inherit" }
);

// 2. Emit CJS + .d.ts
execFileSync(
  tscBin,
  [
    "--project",
    path.join(root, "tsconfig.json"),
    "--module",
    "CommonJS",
    "--moduleResolution",
    "Node",
    "--declaration",
    "true",
    "--outDir",
    tmpCjs,
  ],
  { stdio: "inherit" }
);

// Rewrite internal relative imports to .mjs / .cjs so Node ESM & CJS both resolve cleanly
for (const file of readdirSync(tmpEsm)) {
  const srcPath = path.join(tmpEsm, file);
  if (file.endsWith(".js")) {
    const outName = file.replace(/\.js$/, ".mjs");
    const rewritten = readFileSync(srcPath, "utf8").replace(
      /(from\s+["']\.\/[^"']+)\.js(["'])/g,
      "$1.mjs$2"
    );
    writeFileSync(path.join(distDir, outName), rewritten, "utf8");
  } else if (file.endsWith(".d.ts")) {
    cpSync(srcPath, path.join(distDir, file));
  }
}

for (const file of readdirSync(tmpCjs)) {
  const srcPath = path.join(tmpCjs, file);
  if (file.endsWith(".js")) {
    const outName = file.replace(/\.js$/, ".cjs");
    const rewritten = readFileSync(srcPath, "utf8").replace(
      /(require\(["']\.\/[^"']+)\.js(["']\))/g,
      "$1.cjs$2"
    );
    writeFileSync(path.join(distDir, outName), rewritten, "utf8");
  } else if (file.endsWith(".d.ts")) {
    const outName = file.replace(/\.d\.ts$/, ".d.cts");
    cpSync(srcPath, path.join(distDir, outName));
  }
}

rmSync(tmpEsm, { recursive: true, force: true });
rmSync(tmpCjs, { recursive: true, force: true });

console.log("Built dist/*.mjs, dist/*.cjs, dist/*.d.ts, dist/*.d.cts");
