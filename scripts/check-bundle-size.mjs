#!/usr/bin/env node
// Fails when what a visitor downloads at startup outgrows its budget.
// Run after `vite build`: npm run size
//
// Two startup paths are measured, gzipped, the way nginx serves them:
//   entry: index.html's script and stylesheet plus everything they import statically
//   map:   entry plus the map app chunk (App-*.js), which /map loads straight away
// Chunks loaded later through import() (district panel, help, charts, data request
// form, public site) are not counted; no single chunk may exceed MAX_CHUNK_KB.
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const ASSETS = join(DIST, "assets");

// Budgets in kB gzipped. Raise them only on purpose, with the reason in the commit.
const BUDGET_KB = { entry: 100, map: 230 };
const MAX_CHUNK_KB = 110;

const gzipKb = (file) => gzipSync(readFileSync(join(ASSETS, file)), { level: 9 }).length / 1024;
const files = readdirSync(ASSETS);

const staticImports = (file) => {
  const code = readFileSync(join(ASSETS, file), "utf8");
  const found = new Set();
  // `import"./x.js"` and `from"./x.js"`, but not `import("./x.js")`
  for (const match of code.matchAll(/(?:\bimport|\bfrom)\s*["']\.\/([\w.-]+\.js)["']/g)) found.add(match[1]);
  return found;
};

const closure = (roots) => {
  const seen = new Set();
  const queue = [...roots];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (file.endsWith(".js")) queue.push(...staticImports(file));
  }
  return seen;
};

const html = readFileSync(join(DIST, "index.html"), "utf8");
const entryRoots = [...html.matchAll(/(?:src|href)="\/assets\/([\w.-]+\.(?:js|css))"/g)].map((m) => m[1]);
const appChunk = files.find((file) => /^App-[\w-]+\.js$/.test(file));
const appCss = files.filter((file) => /^App-[\w-]+\.css$/.test(file));
if (!entryRoots.length || !appChunk) {
  console.error("check-bundle-size: run `vite build` first (no entry or App chunk in dist/).");
  process.exit(2);
}

const sets = {
  entry: closure(entryRoots),
  map: closure([...entryRoots, appChunk, ...appCss]),
};

let failed = false;
for (const [name, set] of Object.entries(sets)) {
  const total = [...set].reduce((sum, file) => sum + gzipKb(file), 0);
  const ok = total <= BUDGET_KB[name];
  failed ||= !ok;
  console.log(`${ok ? "ok  " : "FAIL"} ${name.padEnd(5)} ${total.toFixed(1).padStart(6)} kB gzip (budget ${BUDGET_KB[name]} kB, ${set.size} files)`);
}

for (const file of files.filter((f) => /\.(js|css)$/.test(f))) {
  const size = gzipKb(file);
  if (size > MAX_CHUNK_KB) {
    failed = true;
    console.log(`FAIL chunk ${file}: ${size.toFixed(1)} kB gzip (max ${MAX_CHUNK_KB} kB)`);
  }
}

process.exit(failed ? 1 : 0);
