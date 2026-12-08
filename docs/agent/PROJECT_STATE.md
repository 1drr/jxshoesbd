# Project State

**Last updated:** 2026-12-09 (a) — size charts set to the client's EU ranges (men 36–44, women 35–44, boys 15–40, girls 15–36) + From→To range setter in admin Settings; storefront chart-shape bug fixed; PUSHED (`60592f9..4d97895`) + DEPLOYED (`61b20dd2`); production D1 categorySizes updated remotely; prod-verify 12/12

## Done

- Everything through 2026-12-08 (i) (SEO brand pass, deployed `ef15192b`, prod-verify 12/12).
- **2026-12-09 (a): category size charts to the client's ranges** (WORKLOG 2026-12-09 (a), branch `agent/sizes-20261209`): admin Settings got From/To + "Set range" per category (plus chips + half-size add); D1 `settings.categorySizes` = men `[36…44]`, women `[35…44]`, boys `[15…40]`, girls `[15…36]` (local + production via `wrangler d1 execute --remote`); fixed the latent shape bug where admin-saved arrays never reached the shop filter / mega menu (`lib/catalog.jsx` normalization + `ShopClient`/`Header` consumers); size labels UK → EU; e2e drift fixes (Oxford product removed from prod by client → tests moved to `stepmax-air-runner`, counts data-driven, throttles reset per run). E2E **102/102 ×2**, 0 console errors.
- **2026-12-08 (h): full migration to the new Cloudflare account + jxshoesbd.com** (WORKLOG 2026-12-08 (h)): Pages project **`jxshoesbd-com`** (env `SESSION_SECRET` + `ADMIN_HASH` from client password — hash-only, D1 `6636e25b` + R2 `jxshoes-assets` bound); data migrated 1:1 (32 products with ids preserved, 2 orders, categorySizes+shipping); **deployed `98b027ae`**; DNS apex+www proxied to `jxshoesbd-com.pages.dev`, custom domains active, **both hostnames 200**; R2 seeded 58/58 (boto3, immutable cache headers); `prod-verify.mjs` **34/34 on https://jxshoesbd.com incl. the FULL admin cycle with the client's password** (page override browser-rendered, nav/mega/footer save→restore, upload→product→live-in-browser→delete→R2 origin cleanup); guest order `JX-20261208-Q4JICW` PASS + cleanup verified; bucket pristine (58, 0 orphans). New tooling: `setup-pages-project.mjs`, `migrate-d1-old-to-new.mjs`, `seed-r2-remote.py`, `prod-order-test.mjs`, `r2-prune.py`.
- **2026-12-08 (i): brand + SEO pass** (WORKLOG 2026-12-08 (i), branch `agent/discovery-20261208`, rebased onto the (h) migration): root metadata (title "JX Shoes" + template, OG/Twitter, metadataBase `https://jxshoesbd.com`, icons, manifest), favicon set from the separated runner mark (ico/pngs/apple-touch/PWA icons), OG image 1200×630 (`public/og/jxshoes-og.jpg`), per-page metadata incl. `generateMetadata` for product + category pages, indexing policy (noindex for login/cart/checkout/wishlist/search/account, admin stays noindex), `robots.txt`, footer "Store Admin Panel" link removed, sitemap/prod-verify base switched to `jxshoesbd.com`. No migration, schema, or admin-panel logic changes.

## In progress / stopping point

- Nothing mid-change. GitHub `main` = deployed code on project `jxshoesbd-com`. Production `jxshoesbd.com` catalog: 31 active products (client removed the Oxford), 2+ orders, R2 = 58 objects. `settings.categorySizes` = client's EU ranges (2026-12-09 (a)).
- Credentials shared in chat (GitHub PAT, Cloudflare tokens, R2 keys) were used inline only and never stored — rotate them now that work is done.

## Coverage ledger (§3.4)

- 2026-12-08 (d): 126/126 files accounted (see WORKLOG (d)).
- 2026-12-08 (h): see WORKLOG (h).
- 2026-12-09 (a): 9 files changed (8 code/tooling + PROJECT_STATE), all read before/after edit; e2e changes limited to the test file (no product/save validation weakened); production D1 changed only in the `settings.categorySizes` row.

## Open items (client decisions)

- Existing products keep their own per-product size sets (e.g. older men's items still carry UK-style 6–11) — the category chart drives the editor options + shop filters; the client can re-save each product with the new EU sizes, or ask for a bulk data pass.
- Low-priority placeholders: product "Size Guide" link + footer social icons are `href="#"`.
- Rotate the chat-shared GitHub PAT + Cloudflare credentials after this push/deploy cycle (standing Ops note).

## Next

1. Nothing queued.

## Warnings

- Canonical/OG/sitemap domain is `https://jxshoesbd.com` — keep `app/layout.jsx` metadataBase, `functions/sitemap.xml.js` BASE and `public/robots.txt` in sync; the old `jx.mishu.dev` / `jxshoesbd.pages.dev` belong to the old account.
- Noindex/no-follow policy is now enforced per route via layout metadata — when adding new client-side pages, remember metadata must live in a server `layout.jsx` (client files cannot export it).
- `app/product/(live)/` route group: the query-page `/product` is deliberately `noindex,follow`; prerendered `/product/[slug]` pages are indexable. Keep it that way.
- `wrangler` is a devDependency; `next dev` has no Pages Functions; never run `npm run build` while `next dev` runs; `scripts/e2e-jx.mjs` is for the LOCAL preview only, never production.
