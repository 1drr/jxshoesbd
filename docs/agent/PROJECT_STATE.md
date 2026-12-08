# Project State

**Last updated:** 2026-12-08 (d) — full takeover audit complete: clone + preview + 88-check E2E + 9 fixes, committed locally on `main`

## Done

- Everything through 2026-12-08 (c) (hero v3, 11 slides, deployed as `73ea17c4`).
- **2026-12-08 (d): full takeover audit** (WORKLOG 2026-12-08 (d)): every file read (126/126), local full-stack preview running (`wrangler pages dev` + local D1/R2, seeded from production), **E2E 88/88 PASS** incl. every admin section, 9 fixes shipped, audit tooling + `docs/deployment.md` committed.

## In progress / stopping point

- Nothing mid-change. All fixes are **committed locally on `main`** — push to GitHub and production deploy await client approval (charter §16). Deploy runbook: `docs/deployment.md`.

## Coverage ledger (§3.4)

- 2026-12-08 (d): 126/126 files accounted — 102 project-authored files read line-by-line this session, 24 binaries inventoried, package-lock versions verified, LICENSE AGPL-3.0. New files this session (scripts + docs + 58 product images + 10 font files) reviewed as written.

## Open items (client decisions)

- Push + deploy the fix batch (see `docs/deployment.md`; needs `wrangler d1 migrations` only if schema changes — none in this batch).
- Low-priority placeholders: product "Size Guide" link + footer social icons are `href="#"`; footer column links reuse existing pages. Needs real content/URLs.
- Consider regenerating the admin session secret + rotating the chat-shared credentials (standing Ops note from 2026-12-08).

## Next

1. Client approves push + production deploy (fixes touch `functions/`, `data/products.js`, checkout/cart/admin bundles, fonts, images).
2. After deploy: run the post-deploy verification list in `docs/deployment.md`.
3. Optional hardening: per-order email/SMS notifications, admin_log viewer UI, customer export.

## Warnings

- `wrangler` is now a devDependency (`npx wrangler` always matches the repo).
- Local preview credentials live in `.dev.vars` (git-ignored). The client's local admin password was shared in chat only.
- Never run `npm run build` while `next dev` runs; for full functionality use `npx wrangler pages dev out --port 3000` after a build (see `docs/deployment.md`).
- `scripts/e2e-jx.mjs` resets transactional tables when re-run against a seeded local DB — it is written for the LOCAL preview, never point it at production.
