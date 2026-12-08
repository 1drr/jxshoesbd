# Project State

**Last updated:** 2026-12-08 (h) — LIVE on the NEW Cloudflare account at **https://jxshoesbd.com** (deployment `98b027ae`); data migrated (32 products/2 orders); admin panel **34/34 verified on production** with the client's password; order flow proven + cleaned; R2 58/58

## Done

- Everything through 2026-12-08 (g) (old-account deployment `933af65c`, push `0cae1b4..e316670`, prod-verify tooling).
- **2026-12-08 (h): full migration to the new Cloudflare account + jxshoesbd.com** (WORKLOG 2026-12-08 (h)): Pages project **`jxshoesbd-com`** (env `SESSION_SECRET` + `ADMIN_HASH` from client password — hash-only, D1 `6636e25b` + R2 `jxshoes-assets` bound); data migrated 1:1 (32 products with ids preserved, 2 orders, categorySizes+shipping); **deployed `98b027ae`**; DNS apex+www proxied to `jxshoesbd-com.pages.dev`, custom domains active, **both hostnames 200**; R2 seeded 58/58 (boto3, immutable cache headers); `prod-verify.mjs` **34/34 on https://jxshoesbd.com incl. the FULL admin cycle with the client's password** (page override browser-rendered, nav/mega/footer save→restore, upload→product→live-in-browser→delete→R2 origin cleanup); guest order `JX-20261208-Q4JICW` PASS + cleanup verified; bucket pristine (58, 0 orphans). New tooling: `setup-pages-project.mjs`, `migrate-d1-old-to-new.mjs`, `seed-r2-remote.py`, `prod-order-test.mjs`, `r2-prune.py`.

## In progress / stopping point

- Nothing mid-change. Production = `jxshoesbd.com` on the new account (deployment `98b027ae`), data clean (32 products, 2 seeded orders, settings untouched), R2 = exactly 58 objects.
- **Old account still running** (`jxshoesbd.pages.dev` + `jx.mishu.dev`, deployment `933af65c`) — decommission there whenever the client decides; it is fully independent.
- Credentials shared in chat (GitHub PAT, old + new Cloudflare tokens, R2 keys) were used inline only and never stored — rotate them now that work is done.
- Commit `83e0995` is the last pushed commit; the (h) work (wrangler.toml retarget + 6 scripts + docs) is committed and pushed as part of this session's closing step.

## Coverage ledger (§3.4)

- 2026-12-08 (d): 126/126 files accounted — 102 project-authored files read line-by-line this session, 24 binaries inventoried, package-lock versions verified, LICENSE AGPL-3.0. New files this session (scripts + docs + 58 product images + 10 font files) reviewed as written.
- 2026-12-08 (e): all touched files re-read before editing (settings.js, config.js, site.jsx, Header, Footer, AdminApp, StorefrontAdmin, static pages); new files written and reviewed as authored: `functions/api/pages/[slug].js`, `components/StaticPage.jsx`, `components/admin/PagesAdmin.jsx`, `lib/page-content.js`, `scripts/shoot-new-pages.mjs`.

## Open items (client decisions)

- Push + deploy the fix batch (see `docs/deployment.md`; needs `wrangler d1 migrations` only if schema changes — none in this batch).
- Low-priority placeholders: product "Size Guide" link + footer social icons are `href="#"`. Needs real URLs (footer columns themselves are now admin-editable).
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
