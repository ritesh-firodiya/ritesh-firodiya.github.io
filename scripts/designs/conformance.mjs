/**
 * Does a design set follow the design-sets standard?
 *
 * This is the publish gate, and it is the same for every set, Babul's
 * included. The rules are Babul's current ones: babulhq/babul
 * standards/library/design-sets.md, as `babul check` runs them in
 * apps/cli/src/designs.ts. Each check here is that file's check, in plain JS,
 * so a set that passes `babul check` passes here and one that fails is held
 * back. Plus what decides whether a set works once it is on a public host: its
 * files are there, the shell's libraries are the pinned local copies, and the
 * size has a journey.
 *
 * A size that fails is not published and its reasons are recorded, so the
 * product page says what is missing instead of quietly dropping the section.
 *
 * The rest of the standard (routes, app-flow, copy) needs the app's source and
 * belongs to the product repo's own check, not to a website's build.
 */
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { exists, walk } from "./fs.mjs";

/** The size folders a set may have. */
export const SIZES = ["mobile", "tablet", "web", "email"];

/* Each a strict JSON file behind one assignment, and the folders beside them. */
const REQUIRED = ["design.js", "tokens.js", "assets"];

/* The shell's libraries, pinned and copied into its vendor/ (design-sets §3). */
const LIBS = [
  "tailwind-browser-4.3.5.js",
  "lucide-0.544.0.min.js",
  "react-18.3.1.min.js",
  "react-dom-18.3.1.min.js",
  "reactflow-11.11.4.js",
  "reactflow-11.11.4.css",
];

/* scan.mjs reads a private set. It runs in its own process with an empty
   environment, so it cannot read DESIGNS_TOKEN or a deploy key. */
const SCAN_TIMEOUT_MS = 30_000;

/** Run the shell's `scan.mjs <set> <size> --json`. */
export function scanSize(shellDir, designsDir, size) {
  try {
    const out = execFileSync(process.execPath, [join(shellDir, "scan.mjs"), designsDir, size, "--json"], {
      env: {},
      encoding: "utf8",
      timeout: SCAN_TIMEOUT_MS,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { model: JSON.parse(out) };
  } catch (e) {
    const why = String(e.stderr || e.message).split("\n").find((l) => /Error/.test(l)) ?? e.message;
    return { error: `scan.mjs ${size} did not run: ${why.trim()}` };
  }
}

/* ── Babul's checks (apps/cli/src/designs.ts) ─────────────────────────────── */

/** The palette names Babul's check bans as utilities; a set's own palette adds its names. */
const BABUL_PALETTE = ["slate", "teal", "blue", "amber", "red"];

/** A palette utility (`bg-slate-100`): screens paint with roles from tokens.js. */
export function paletteProblems(text, names) {
  const re = new RegExp(`[a-z]+(?:-[a-z]+)*-(?:${names.join("|")})-\\d{2,3}\\b`, "g");
  return [...new Set(text.match(re) ?? [])].map((u) => `paints with the palette: ${u} (use a role from tokens.js)`);
}

/** Known-wrong patterns from design-sets.md "The craft floor". */
const CRAFT = [
  [/\bbg-clip-text\b/, "gradient text"],
  [/\btransition-all\b/, "transition-all: animate only transform and opacity"],
  [/user-scalable=no|maximum-scale=1\b/, "a page that blocks zoom"],
  [/\bborder-l-(?:[2-9]|\[)[^"]*\bborder-(?:ok|info|warn|danger|brand)/, "a thick coloured border-left"],
  [/\p{Emoji_Presentation}/u, "an emoji: use a lucide icon"],
];
export const craftProblems = (text) => CRAFT.filter(([re]) => re.test(text)).map(([, why]) => why);

/** WCAG contrast of two `#rrggbb` colours. */
export function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* Text roles on the grounds they sit on; ink-5 is for disabled text, which WCAG exempts. */
const TEXT_ON = [
  ["ink", ["page", "surface", "muted"]],
  ["ink-2", ["page", "surface", "muted"]],
  ["ink-3", ["page", "surface", "muted"]],
  ["ink-4", ["page", "surface"]],
  ["ok", ["surface", "ok.bg"]],
  ["info", ["surface", "info.bg"]],
  ["warn", ["surface", "warn.bg"]],
  ["danger", ["surface", "danger.bg"]],
  ["on-brand", ["brand"]],
  ["on-brand-2", ["brand"]],
  ["on-brand-3", ["brand"]],
];

/** Text roles under 4.5:1 on their ground. A set without a role skips its pairs. */
export function contrastProblems(color) {
  const hex = (path) => {
    let node = path.split(".").reduce((n, k) => n?.[k], color);
    if (node && typeof node === "object" && "DEFAULT" in node) node = node.DEFAULT;
    const value = node?.$value;
    const ref = value && /^\{color\.(.+)\}$/.exec(value);
    return ref ? hex(ref[1]) : value;
  };
  const out = [];
  for (const [text, grounds] of TEXT_ON)
    for (const ground of grounds) {
      const [fg, bg] = [hex(text), hex(ground)];
      if (!fg || !bg) continue;
      const ratio = contrast(fg, bg);
      if (ratio < 4.5) out.push(`${text} on ${ground} is ${ratio.toFixed(2)}:1, under 4.5:1`);
    }
  return out;
}

/** Local `href` and `src` values in one file that point at nothing. */
export function linkProblems(html, exists) {
  const out = [];
  for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|#|\{)/.test(link) || link.includes("{")) continue;
    const path = link.split(/[?#]/)[0];
    if (path && !exists(path)) out.push(`links to ${link}, which does not exist`);
  }
  return out;
}

/** A loop in the forward graph (pages only, states folded onto their page), as page ids, or null. */
export function forwardLoop(links) {
  const page = (id) => id.split(".")[0];
  const next = new Map();
  for (const l of links) {
    if (l.back || l.side || l.tap === false) continue;
    const [a, b] = [page(l.from), page(l.to)];
    if (a !== b) next.set(a, (next.get(a) ?? new Set()).add(b));
  }
  const state = new Map();
  const path = [];
  const visit = (id) => {
    if (state.get(id) === "done") return null;
    if (state.get(id) === "open") return [...path.slice(path.indexOf(id)), id];
    state.set(id, "open");
    path.push(id);
    for (const n of next.get(id) ?? []) {
      const loop = visit(n);
      if (loop) return loop;
    }
    path.pop();
    state.set(id, "done");
    return null;
  };
  for (const id of next.keys()) {
    const loop = visit(id);
    if (loop) return loop;
  }
  return null;
}

/** The object a `(window.BABUL ||= {}).x = {...};` file holds. */
async function jsValue(path) {
  const text = await readFile(path, "utf8");
  return JSON.parse(text.replace(/^\(window\.BABUL \|\|= {}\)\.\w+ = /, "").replace(/;\s*$/, ""));
}

const trim = (a) => `${a.slice(0, 3).join("; ")}${a.length > 3 ? `; and ${a.length - 3} more` : ""}`;
const check = (id, problems, ok) => ({ id, ok: problems.length === 0, detail: problems.length ? trim(problems) : ok });

/**
 * Check one set. Returns one verdict per size folder, each with every check
 * passing or not (so a page can show the whole scorecard), and the scan model
 * of each size that passed.
 */
export async function checkSet(designsDir, shellDir) {
  const shared = [];

  const missing = [];
  for (const f of REQUIRED) if (!(await exists(join(designsDir, f)))) missing.push(f);
  shared.push(check("files", missing.map((f) => `missing ${f}`), "design.js, tokens.js, assets/"));

  const boot = await readFile(join(shellDir, "boot.js"), "utf8");
  const unpinned = LIBS.filter((l) => !boot.includes(`vendor/${l}`) || !existsSync(join(shellDir, "vendor", l)));
  shared.push(check("pinned-libs", unpinned.map((l) => `the shell does not load vendor/${l}`), "tailwind 4.3.5, lucide 0.544.0, react 18.3.1, reactflow 11.11.4, local copies"));

  const copied = await exists(join(designsDir, "_shell"));
  shared.push(check("shell", copied ? ["the set holds a copied _shell/"] : [], "no copied _shell/"));

  let palette = BABUL_PALETTE;
  if (missing.length === 0) {
    try {
      const tokens = await jsValue(join(designsDir, "tokens.js"));
      palette = [...new Set([...BABUL_PALETTE, ...Object.keys(tokens.color?.palette ?? {}).filter((k) => !k.startsWith("$"))])];
      shared.push(check("contrast", contrastProblems(tokens.color ?? {}), "every text role at least 4.5:1"));
    } catch (e) {
      shared.push(check("contrast", [`tokens.js is not one JSON assignment: ${e.message}`]));
    }
  }

  const sizes = {};
  const models = {};
  for (const size of SIZES) {
    if (!(await exists(join(designsDir, size)))) continue;
    const checks = [...shared];
    const hasIndex = await exists(join(designsDir, size, "index.html"));
    checks.push(check("journey", hasIndex ? [] : [`no ${size}/index.html`], `${size}/index.html`));

    /* Without its files or the shell's libraries a size cannot be scanned at all. */
    if (!shared.filter((c) => c.id === "files" || c.id === "pinned-libs").every((c) => c.ok)) {
      checks.push({ id: "scan", ok: false, detail: "not run: the checks above failed" });
      sizes[size] = { pass: false, checks };
      continue;
    }

    const r = scanSize(shellDir, designsDir, size);
    const errors = r.error ? [r.error] : (r.model.errors ?? []);
    checks.push(check("scan", errors, r.model ? `${r.model.pages.length} pages, ${r.model.components.length} components` : ""));

    const loop = r.model ? forwardLoop(r.model.links ?? []) : null;
    checks.push(check("acyclic", loop ? [`the forward graph loops: ${loop.join(" → ")}`] : [], "the forward graph has no loop"));

    const paint = [];
    const craft = [];
    const links = [];
    for await (const path of walk(join(designsDir, size))) {
      if (!/\.(html|js)$/.test(path)) continue;
      const name = relative(designsDir, path);
      const text = await readFile(path, "utf8");
      for (const p of paletteProblems(text, palette)) paint.push(`${name} ${p}`);
      if (!path.endsWith(".html")) continue;
      for (const p of craftProblems(text)) craft.push(`${name} has ${p}`);
      for (const p of linkProblems(text, (l) => existsSync(join(dirname(path), l)))) links.push(`${name} ${p}`);
    }
    checks.push(check("roles", paint, "paints with roles only"));
    checks.push(check("craft", craft, "nothing the craft floor bans"));
    checks.push(check("links", links, "every local link resolves"));

    const pass = checks.every((c) => c.ok);
    sizes[size] = { pass, checks };
    if (pass) models[size] = r.model;
  }
  return { sizes, models };
}
