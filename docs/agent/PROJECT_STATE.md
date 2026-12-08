# Project State

**Last updated:** 2026-12-08 (f) — admin-editable content committed (e) + zero-GitHub audit + prod-verify tooling (f); push & deploy blocked pending client credentials

## Done

- Everything through 2026-12-08 (c) (hero v3, 11 slides, deployed as `73ea17c4`).
- **2026-12-08 (d): full takeover audit** (WORKLOG 2026-12-08 (d)): every file read (126/126), local full-stack preview running (`wrangler pages dev` + local D1/R2, seeded from production), E2E 88/88 PASS incl. every admin section, 9 fixes shipped, audit tooling + `docs/deployment.md` committed.
- **2026-12-08 (e): the last code-level content is now admin-editable** (WORKLOG 2026-12-08 (e)): About/Privacy/Terms page copy (new "Pages & Menu" section), header navigation + mega-menu column lists, footer link columns (Storefront section). New public `/api/pages/[slug]`; validated settings keys; storefront renders D1 overrides with bundled-default fallbacks. E2E extended to **102 checks, 102/102 PASS, 0 console errors**; visual check clean.
- **2026-12-08 (f): zero-GitHub-dependency audit + prod verification tooling** (WORKLOG 2026-12-08 (f)): runtime is 100% Cloudflare (no external hosts in source or new build; fonts/images self-hosted; deploys are direct wrangler uploads). Live baseline documented — production still runs the pre-audit build (hotlinked z-cdn hero images + Google Fonts), so the pending deploy is what makes the live site fully self-contained. `scripts/prod-verify.mjs` committed (public + full admin/product-upload cycle, all mutations restored).

## In progress / stopping point

- **Push + deploy BLOCKED on credentials** (client-held, per-session): GitHub PAT for `git push origin main` and `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` for `npx wrangler pages deploy out --project-name jxshoesbd --branch main`. Code, build and tooling are ready; no migration needed. After deploy: `PROD_ADMIN_PW=… node scripts/prod-verify.mjs` for the full production verification.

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
