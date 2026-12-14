import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const distDir = path.resolve(process.argv[2] ?? "dist");

for (const entry of readdirSync(distDir, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || !entry.name.endsWith(".svelte.d.ts")) continue;
  const file = path.join(entry.parentPath, entry.name);
  const src = readFileSync(file, "utf8");
  const next = src.replace(/^import\s+["'][^"']+\.css["'];\r?\n/gm, "");
  if (next !== src) writeFileSync(file, next);
}
