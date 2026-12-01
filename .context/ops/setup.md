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
- No repo is read with a deploy key since 2026-12-01: Babul is private and none of its designs are published, and scrvio and dwarseva are archived. The `DEPLOY_KEY_*` secrets are unused and can be deleted.
- The design shell comes from a pinned public commit of `ritesh-firodiya/canon-band` (`SHELL` in `scripts/designs/sources.mjs`); no secret.

What happens when one fails: `.context/ops/runbooks/deploy.md`.
