# Deployment Runbook — J.XSHOES (Cloudflare Pages)

> Written 2026-12-08 from a verified full local run (`wrangler pages dev` with local D1 + R2,
> 88/88 E2E checks). Production project: `jxshoesbd` on Cloudflare Pages; production domain
> `jxshoesbd.pages.dev`, custom domain `jx.mishu.dev`. Secrets are NEVER stored in the repo.

## Stack

- Next.js 15.5 **static export** (`npm run build` → `out/`) + Cloudflare **Pages Functions** (`functions/api/*`)
- Bindings (`wrangler.toml`): D1 `DB` → database `jxshoes-db` (id `a4c6f4db-1917-43f5-bab5-b0cc3d910807`), R2 `IMAGES` → bucket `jxshoes-assets`
- Required environment variables (Pages project settings, **not** in the repo):
  - `SESSION_SECRET` — random 32+ byte hex (signs admin + customer session cookies)
  - `ADMIN_HASH` — admin password hash, format `pbkdf2:<iterations>:<salt b64url>:<hash b64url>`
    (PBKDF2-SHA256; production workerd caps iterations at 100,000 — `_lib.js` reads the count
    from each stored hash, so older hashes keep verifying)

## Standard deploy (no schema change)

```bash
# stop any local dev server first (build and dev share .next/)
npm ci
npm run build                # static export → out/ (~55 pages)
npx wrangler pages deploy out --project-name jxshoesbd --branch main
```

Credentials via env only, never stored: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

## Deploy with schema changes

D1 migrations are versioned in `migrations/`. Apply remotely **before/with** the deploy:

```bash
npx wrangler d1 migrations apply jxshoes-db --remote
```

Current migrations: `0001_init.sql` (baseline), `0002_admin_ops.sql` (admin_log, order rate limit),
`0003_customer_accounts.sql` (user_accounts + orders.user_id).

## Post-deploy verification (do all)

1. `https://jxshoesbd.pages.dev` → 200, hero renders 11 slides (bundled defaults; D1 `heroSlides`
   overrides if saved in /admin → Storefront).
2. `/api/products` → 200, `live: true`, 32 products, images served from `/api/img/<key>` (R2).
3. `/api/config` → `heroSlides: null` when no admin slides are saved (bundled defaults serve).
4. `/admin` → wrong password 401; correct password → dashboard; header pill shows "Live store data".
5. Place one test order on the storefront → appears in `/admin` → Orders; delete it after.
6. `/sitemap.xml` → contains all active product slugs. Unknown route → 404 page.

### One-shot verification (preferred)

`scripts/prod-verify.mjs` automates the list above (minus the test order) and adds the
self-containedness scan (every absolute `src`/`href` on `/`, `/terms`, `/about` must be
same-host — proves zero GitHub / third-party-CDN runtime dependencies). With
`PROD_ADMIN_PW` set it also runs the admin cycle end-to-end on production: static-page
override → `/api/pages/terms` → rendered page, header-nav / mega-menu / footer-column
saves → `/api/config`, and a full **upload → publish → live-in-catalog → product page →
delete → R2 image removed** product cycle. Every mutation is restored; credentials are
env-only, never stored.

```bash
node scripts/prod-verify.mjs                                  # public checks (no credentials needed)
PROD_ADMIN_PW='…' node scripts/prod-verify.mjs                # + admin & product-upload cycle
PROD_BASE=https://jx.mishu.dev PROD_ADMIN_PW='…' node scripts/prod-verify.mjs   # custom domain
```

New-build markers: `/api/pages/terms` 200 and `/api/config` containing `navItems` — both
404/absent on builds older than 2026-12-08 (e).

## Local preview with FULL functionality (recommended for audits)

Plain `next dev` serves the storefront only — Pages Functions do NOT run under Next.js, so
`/admin` and orders cannot work. Use wrangler with the static export:

```bash
npm run build
npx wrangler d1 migrations apply jxshoes-db --local        # local D1 in .wrangler/state
printf 'SESSION_SECRET=%s\n' "$(openssl rand -hex 32)" > .dev.vars
printf 'ADMIN_HASH=%s\n' "$(node -e '...pbkdf2 hash of your test password...')" >> .dev.vars
npx wrangler pages dev out --port 3000 --ip 0.0.0.0
```

Seed local data (catalog from the production API + local R2 via the app's own upload path):

```bash
node scripts/seed-prep.mjs                                 # downloads prod images, writes /tmp/d1-seed.sql
npx wrangler d1 execute jxshoes-db --local --file /tmp/d1-seed.sql
LOCAL_ADMIN_PW=<test pw> node scripts/seed-r2.mjs          # logs in as local admin, uploads images
```

Full functional audit (storefront + every admin section + guards + rate limits):

```bash
NODE_PATH=$(npm root -g) LOCAL_ADMIN_PW=<test pw> node scripts/e2e-jx.mjs   # 88 checks
```

## Rollback

`wrangler pages deployments list` → `wrangler pages deployment rollback <deployment-id>`.
D1 rollbacks: restore from a manual export (`wrangler d1 export jxshoes-db --remote --output backup.sql`)
taken before schema changes; migrations are additive (`CREATE TABLE IF NOT EXISTS`), so re-running
them on an intact DB is a no-op.

## Known operational notes

- Never run `npm run build` while `next dev` is running (shared `.next/`); kill `pkill -f "next dev"` first.
- `public/_routes.json` is generated — run `node scripts/gen-routes.mjs` after changing slugs.
- Product images and hero campaign art are **self-hosted** (`public/img/products/`, `public/hero/`,
  fonts in `public/fonts/`) — no third-party CDN dependency at runtime.
