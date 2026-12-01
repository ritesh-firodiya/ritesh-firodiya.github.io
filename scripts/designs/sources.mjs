/**
 * Where a design set comes from.
 *
 * The screens live in the private app repos, under `.context/designs/`. They
 * are NOT committed into this public repo — the whole point of pulling them at
 * build time is that the public repo never stores private work, and that a
 * design set cannot go stale because someone forgot to re-run a script.
 *
 * (It had. Before this existed the committed copy was short 31 aakalan screens,
 * 8 askcal, 4 tic-tac-toe and 1 imposter, and carried one charades screen that
 * had been deleted upstream. The site published a design set nobody had
 * approved, and nothing said so.)
 *
 * Two sources, in this order:
 *
 *   remote  `DESIGNS_TOKEN` is set → shallow, blobless, sparse clone of each
 *           repo at its default branch. This is what CI does. What ships is
 *           what is merged, never what happens to be on a laptop.
 *   local   otherwise → ~/git/[<org>/]<repo>/.context/designs, so `pnpm dev`
 *           works offline and a design can be previewed before it is pushed.
 *
 * Force either with DESIGNS_SOURCE=remote|local.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

/** slug → the private repo that owns the set. Keys match products.json. */
export const SETS = {
  imposter: { repo: "ritvi-apps/imposter" },
  charades: { repo: "ritvi-apps/charades" },
  askcal: { repo: "ritvi-apps/askcal" },
  "tic-tac-toe": { repo: "ritvi-apps/tic-tac-toe" },
  "seedha-ghar": { repo: "ritvi-apps/seedha-ghar" },
  "learning-platform": { repo: "ritvi-apps/learning-platform" },
  /* Public repo: any token, or none, can read it. */
  cooking: { repo: "ritvi-apps/cooking" },
  /* Babul is proprietary. Only its design set and the design shell every set
     opens in (design-shell/) are read: no wiki, store art, records or source.
     Archived repos are not products and are not read. */
  /* babulhq is another owner than DESIGNS_TOKEN's (a fine-grained PAT covers
     one owner), so when the token cannot read it, a read-only deploy key on
     babulhq/babul in DEPLOY_KEY_BABUL does. Neither working stops the build. */
  babul: { repo: "babulhq/babul", designsOnly: true, fallbackKey: "DEPLOY_KEY_BABUL" },
};

const SUBDIR = ".context/designs";
/** Everything the site reads from a product repo, and nothing else. The wiki
 *  and the store art come from the same clone as the designs, so there is one
 *  token, one fetch and one commit SHA per product. */
/** What a `designsOnly` set reads: its designs, and Babul's design shell. */
const DESIGNS_ONLY = [SUBDIR, "design-shell"];
const SPARSE = [
  SUBDIR,
  ".context/wiki",
  ".context/architecture",
  ".context/listing/ios/screenshots/en-US",
  ".context/listing/android/metadata/en-US/images",
  /* Read for the canon strip on each project page (modules and version); never published. */
  ".claude",
  /* Read for "How it ships" on each project page (record statuses, release state); never published. */
  ".context/features",
  ".context/ops",
  ".context/problems",
  ".context/ideas",
  ".context/experiments",
  ".context/plans",
  ".context/bugs",
  ".context/raw",
  ".context/marketing",
  ".context/videos",
  ".context/metrics",
];
const CACHE = join(process.cwd(), "node_modules", ".cache", "designs");
const LOCAL_ROOT = join(homedir(), "git");
/** Your own repos sit at ~/git/<repo>; org repos at ~/git/<org>/<repo>. */
const localDir = (repo) => join(LOCAL_ROOT, repo.replace(/^ritesh-firodiya\//, ""));

/* The empty extraheader clears any Authorization header a CI checkout left in
   the git config. With one set, git sends it instead of the token in the URL,
   and a token that cannot see the repo answers "Repository not found". */
const gitWith = (env, args, cwd) =>
  execFileSync("git", ["-c", "http.https://github.com/.extraheader=", ...args], {
    cwd,
    env: env ?? process.env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
/** Strip the token out of anything on its way to a log. CI logs are public. */
const redact = (text, token) =>
  text
    .split(token).join("***")
    .replace(/x-access-token:[^@]*@/g, "x-access-token:***@")
    .split("\n").map((l) => l.trim()).filter(Boolean).slice(-3).join(" | ") || "no detail from git";

/**
 * Clone just `.context/designs` at the tip of the default branch.
 *
 * --filter=blob:none + --sparse means git fetches the commit graph and only
 * the blobs inside the sparse path, so eight repos cost a few MB rather than
 * their full history. --depth 1 drops history entirely.
 *
 * The clone is cached by commit SHA under node_modules/.cache. A second run on
 * an unchanged repo does one `ls-remote` and stops.
 */
function cloneSparse(slug, repo, token, keyName, sparse = SPARSE) {
  const dir = join(CACHE, slug);
  const stamp = join(CACHE, `${slug}.sha`);
  let url = `https://x-access-token:${token}@github.com/${repo}.git`;
  let env;
  if (keyName) {
    /* ssh wants the key in a file only its owner can read. It is written
       under the cache and never logged. */
    mkdirSync(CACHE, { recursive: true });
    const keyFile = join(CACHE, `${slug}.key`);
    writeFileSync(keyFile, process.env[keyName].trimEnd() + "\n", { mode: 0o600 });
    url = `git@github.com:${repo}.git`;
    env = { ...process.env, GIT_SSH_COMMAND: `ssh -i ${keyFile} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new` };
    token = "\u0000"; // nothing to redact
  }
  const git = (args, cwd) => gitWith(env, args, cwd);
  let head;
  try {
    head = git(["ls-remote", url, "HEAD"]).split(/\s+/)[0];
  } catch (e) {
    /* Say what actually went wrong. An earlier version threw a generic
       "cannot reach repo" because execFileSync puts the whole command — token
       and all — into the error it raises, and dropping the message was the
       quick way to keep it out of a public CI log. That made the one failure
       this script can have undiagnosable from the log, which is worse. Redact
       instead of discard. */
    if (keyName) {
      throw new Error(`${repo}: cannot reach repo with ${keyName} — ${redact(String(e.stderr || e.message || ""), token)}
  Check that the secret holds the private half of a deploy key on ${repo}.`);
    }
    throw new Error(`${repo}: cannot reach repo — ${redact(String(e.stderr || e.message || ""), token)}
  Check, in this order:
    1. the PAT's resource owner is the ORG that owns ${repo.split("/")[0]}, not your user account
    2. an org owner has approved it — fine-grained PATs start pending
    3. ${repo} is in its selected repositories
    4. it grants Contents: read`);
  }

  /* The stamp names what was checked out as well as which commit. A clone
     cached before SPARSE gained a folder has the same SHA and none of that
     folder's files — every wiki would come back empty, silently. */
  const want = `${head} ${sparse.join(",")}`;
  if (existsSync(dir) && existsSync(stamp) && readFileSync(stamp, "utf8").trim() === want) {
    return { dir: join(dir, SUBDIR), root: dir, sha: head, cached: true };
  }

  rmSync(dir, { recursive: true, force: true });
  mkdirSync(CACHE, { recursive: true });
  try {
    git(["clone", "--depth", "1", "--filter=blob:none", "--sparse", "--quiet", url, dir]);
    git(["sparse-checkout", "set", ...sparse], dir);
  } catch (e) {
    throw new Error(`${repo}: sparse clone failed — ${redact(String(e.stderr || e.message || ""), token)}`);
  }
  writeFileSync(stamp, want + "\n");
  return { dir: join(dir, SUBDIR), root: dir, sha: head, cached: false };
}

/**
 * Resolve every set to a directory on disk.
 *
 * Throws on the first set it cannot resolve. A design set that silently
 * vanishes is the failure this file was written to end — the site would build
 * green and publish a product page with its screens quietly gone.
 */
export function resolveSources() {
  const token = process.env.DESIGNS_TOKEN;
  const forced = process.env.DESIGNS_SOURCE;
  const mode = forced || (token ? "remote" : "local");

  if (mode === "remote" && !token) {
    throw new Error("DESIGNS_SOURCE=remote needs DESIGNS_TOKEN (a fine-grained PAT, Contents: read)");
  }

  const out = {};
  const missing = [];

  for (const [slug, cfg] of Object.entries(SETS)) {
    if (mode === "remote") {
      if (cfg.key && !process.env[cfg.key]) {
        missing.push(`${slug} (${cfg.repo} needs the deploy key in ${cfg.key})`);
        continue;
      }
      const sparse = cfg.designsOnly ? DESIGNS_ONLY : SPARSE;
      let r;
      try {
        r = cloneSparse(slug, cfg.repo, token, cfg.key, sparse);
      } catch (e) {
        if (!cfg.fallbackKey) throw e;
        if (!process.env[cfg.fallbackKey]) {
          throw new Error(`${e.message.split("\n")[0]}
  ${cfg.repo} is under another owner than DESIGNS_TOKEN's. Add a read-only deploy key to ${cfg.repo}
  (https://github.com/${cfg.repo}/settings/keys/new) and put its private half in the ${cfg.fallbackKey} secret.`);
        }
        console.log(`${slug}: DESIGNS_TOKEN cannot read ${cfg.repo}; reading it with ${cfg.fallbackKey}`);
        r = cloneSparse(slug, cfg.repo, token, cfg.fallbackKey, sparse);
      }
      if (!existsSync(r.dir)) { missing.push(`${slug} (${cfg.repo} has no ${SUBDIR})`); continue; }
      out[slug] = { ...r, origin: cfg.repo, mode, designsOnly: Boolean(cfg.designsOnly) };
    } else {
      const dir = join(localDir(cfg.repo), SUBDIR);
      if (!existsSync(dir)) { missing.push(`${slug} (${dir})`); continue; }
      out[slug] = { dir, root: localDir(cfg.repo), sha: null, cached: false, origin: cfg.repo, mode, designsOnly: Boolean(cfg.designsOnly) };
    }
  }

  if (missing.length) {
    throw new Error(
      `design sets not found (mode=${mode}):\n  ${missing.join("\n  ")}\n` +
        (mode === "local"
          ? "Clone the app repos under ~/git, or set DESIGNS_TOKEN to pull them."
          : "Check the token's repository access."),
    );
  }
  return { mode, sets: out };
}

/* The design shell every set opens in is Babul's `design-shell/`, the current
   one of the design-sets standard (babulhq/babul standards/library/design-sets.md).
   It comes from the same clone, at the same commit, as Babul's own set. */
export const SHELL_FROM = "babul";

/** The design shell's folder, from the resolved Babul source. Throws when it is missing. */
export function resolveShell(sets) {
  const source = sets[SHELL_FROM];
  const dir = source && join(source.root, "design-shell");
  if (!dir || !existsSync(join(dir, "scan.mjs"))) {
    throw new Error(`no design shell at ${dir ?? `${SETS[SHELL_FROM].repo}/design-shell`}: every set opens in Babul's design-shell, so nothing can be checked or published`);
  }
  return dir;
}

/**
 * Every tracked path in a product repo, without fetching a single blob.
 *
 * The stage board asks "does this product have research, a feature list,
 * marketing?" — questions about which files exist, not what is in them. A
 * blobless clone already holds the whole tree, so `ls-tree` answers for free.
 * Locally `ls-files` gives the same list and skips node_modules.
 *
 * Throws when git cannot answer: an empty list would put the product on the
 * board as "not started", and a missing thing must be visibly missing.
 */
export function listTree(source) {
  const args = source.mode === "remote" ? ["ls-tree", "-r", "--name-only", "HEAD"] : ["ls-files"];
  return execFileSync("git", args, { cwd: source.root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\n")
    .filter(Boolean);
}
