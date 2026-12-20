#!/usr/bin/env node
/* The set described from its HTML, for canon check: the same crawl the shell
 * does in the browser (describe.js), over the files on disk.
 *
 *     node scan.mjs .context/designs mobile          the problems, one per line; exit 1 on any
 *     node scan.mjs .context/designs mobile --json   the described set, as JSON
 *
 * The size is a folder beside design.js; with none, the first of design.js sizes.
 *
 * A page or board the crawl cannot reach from design.js's start is a problem:
 * the browser would never show it.                                          */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const SHELL = dirname(fileURLToPath(import.meta.url));
const [dir, size] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!dir) { console.error("usage: node scan.mjs <designs dir> [size] [--json]"); process.exit(2); }
const ROOT = resolve(dir);
vm.runInThisContext(readFileSync(join(SHELL, "describe.js"), "utf8"));
const { parse, Collector, startOf, definitionIn } = globalThis.BABUL_DESCRIBE;
const data = (name, key = name) => JSON.parse(readFileSync(join(ROOT, `${name}.js`), "utf8").replace(`(window.BABUL ||= {}).${key} = `, "").replace(/;\s*$/, ""));
const product = data("design", "product"), tokens = data("tokens");
const SIZE = size ?? product.sizes[0];
const DIR = join(ROOT, SIZE);
const read = (path) => readFileSync(join(DIR, path), "utf8");
const lucide = /lucide[@-]([\d.]+)/.exec(readFileSync(join(SHELL, "boot.js"), "utf8"))?.[1];

const c = Collector(product, tokens, lucide, SIZE);
const seen = new Set();
const queue = [["page", startOf(product, SIZE)]];
while (queue.length) {
  const [kind, id] = queue.shift();
  if (seen.has(kind + id)) continue;
  seen.add(kind + id);
  const file = kind === "page" ? `${id}.html` : `components/${id}.html`;
  if (!existsSync(join(DIR, file))) { c.errors.push(`${file} is linked or used, and does not exist`); continue; }
  const found = kind === "page" ? c.addPage(id, parse(read(file))) : kind === "board" ? c.addBoard(id, parse(read(file))) : c.addDef(id, definitionIn(read(file)));
  for (const p of found.pages) queue.push(["page", p]);
  for (const x of found.components) queue.push(["def", x], ["board", x]);
}
for (const d of readdirSync(DIR, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === "styles") continue;
  for (const f of readdirSync(join(DIR, d.name))) {
    const [kind, id] = d.name === "components" ? ["board", f.replace(/\.\w+$/, "")] : ["page", `${d.name}/${f.replace(/\.html$/, "")}`];
    if (f.endsWith(".html") && !seen.has(kind + id)) c.errors.push(`${d.name}/${f} is reached from no page — link it, or use the component on one`);
  }
}
const model = c.finish();
const named = [...model.assets.logos, ...model.assets.images].map((a) => a.file);
for (const f of existsSync(join(ROOT, "assets")) ? readdirSync(join(ROOT, "assets")) : []) if (!named.includes(`assets/${f}`)) model.errors.push(`assets/${f} is drawn by no page and not named in design.js (logo or art)`);
for (const f of named) if (!existsSync(join(ROOT, f))) model.errors.push(`${f} is drawn or named, and does not exist`);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(model, null, 2));
} else {
  for (const e of model.errors) console.log(e);
  process.exit(model.errors.length ? 1 : 0);
}
