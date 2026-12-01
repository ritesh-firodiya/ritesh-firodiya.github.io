# Setup

One-time setup: repo **Settings → Pages → Source = GitHub Actions**.

## Build secrets

GitHub repo secrets, all read-only on product repos. Copies are in
`~/git/local/secrets/ritesh-firodiya.github.io/`.

| Secret | Reads | Kind |
|---|---|---|
| `DESIGNS_TOKEN` | the `ritvi-apps` repos in `scripts/designs/sources.mjs` with no `key:` | fine-grained PAT, Contents: read. **Expires 2027-10-05.** Its resource owner must be the org: a token owned by the user account cannot see org repos, which is what the first token got wrong |

- `DESIGNS_TOKEN` is the PAT named "portfolio-context-ritvi-apps", created 2026-10-04. It is scoped to named repos, so a new product read with it means adding its repo to this token. The older "portfolio-designs" token is unused.
- A fine-grained PAT covers one owner, so a product under another owner gets a deploy key and a `key:` entry in `scripts/designs/sources.mjs`.
- `babulhq/babul` is under another owner than `DESIGNS_TOKEN`'s. It is read for its design set and `design-shell/` only, with the token if it can, else with the read-only deploy key in `DEPLOY_KEY_BABUL` (`fallbackKey` in `scripts/designs/sources.mjs`). If neither works the deploy stops. Scrvio and dwarseva are archived; `DEPLOY_KEY_SCRVIO`, `DEPLOY_KEY_DWARSEVA` and `DEPLOY_KEY_CANON` are unused.
- The design shell every set opens in is Babul's `design-shell/`, from the same clone and commit as Babul's set.

What happens when one fails: `.context/ops/runbooks/deploy.md`.
