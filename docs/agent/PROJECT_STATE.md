# Project State

**Last updated:** 2026-12-22 (b) — header blink/jump fixed (measured CLS 2.79→0.009 local, 3.64→0.000004 prod); 2026-12-22 (a) made the live D1 catalog the single source of truth (admin deletions reflect instantly, deleted product pages 404 via the D1 gatekeeper); production fully verified with the client's password: prod-verify 35/35, customer journey 29/29 (guest + account order + every admin section + cleanup); R2 bucket 0 objects / 0 orphans; PUSHED (`0cd4132..0b74322`) + DEPLOYED (`dd4be0d9`, then `f35dbf5d`)

## Done

- **2026-12-22 (b): header blink/jump fix + full production verification** (WORKLOG 2026-12-22 (b)): scroll-shrink header oscillated by itself (single 140px threshold + display:none cuts + scroll-anchoring feedback loop — the browser compensates scrollY by the header's ~96px height change); fixed with 150/30 hysteresis + grid-rows 1fr→0fr collapse animations + max-width pill collapse (logo glides). New tools: `measure-header-cls.mjs`, `prod-customer-journey.mjs` (full browser journey: guest + registered-customer checkout, every admin section, full cleanup — 29/29 local AND production, 0 console errors); `prod-verify.mjs` now empty-catalog-aware (35/35 with the client's password on jxshoesbd.com); 2 orphaned R2 jpgs pruned (bucket 0/0). e2e 107/107 ×2.
- **2026-12-22 (a): live D1 catalog is the single source of truth** (WORKLOG 2026-12-22 (a)): the client's deleted demo products kept showing because `lib/catalog.jsx` fell back to the bundled demo catalog on an (legitimately empty) live list and `_routes.json` served the 42 prerendered demo pages forever. Fixed: catalog trusts live-empty answers (no demo flash, honest empty states), `functions/product/[slug].js` is a D1 gatekeeper for every `/product/*` (deleted → instant 404; active prerendered shell serves + hydrates to live data; new slugs → 302 query page), `RelatedProducts` renders from the live catalog, `seed-local-demo.mjs` seeds local D1. e2e 107/107 ×2 (+5 regression checks). Production admin-cycle first proven via a throwaway Pages project sharing prod D1/R2 (deleted afterwards).
- Everything through 2026-12-09 (a) (size charts EU ranges, deployed `61b20dd2`, e2e 102/102 ×2).

## In progress / stopping point

- Nothing mid-change. GitHub `main` (`0b74322`) = deployed code on `jxshoesbd-com` (`f35dbf5d`). Production `jxshoesbd.com` catalog: **0 active products — the client's own deletions; the storefront shows honest empty states** ("New collection coming soon"); D1 has 0 orders / 0 customers; R2 bucket 0 objects (all product images were cleaned by the delete flow, 2 pre-deletion orphans pruned); `settings` = client baseline (categorySizes EU ranges, shipping 60/120/2000, default nav/menu/footer/pages).
- The client adds real products via the admin panel — each appears on the site instantly (verified live in the (b) journey).
- Credentials shared in chat (GitHub PAT, Cloudflare token + account id, R2 S3 keys, admin password) were used inline only and never stored in the repo — **rotate them now**.

## Coverage ledger (§3.4)

- 2026-12-08 (d): 126/126 files accounted (see WORKLOG (d)).
- 2026-12-08 (h): see WORKLOG (h).
- 2026-12-22 (a)+(b): all touched files read before/after edit (Header.jsx, lib/catalog.jsx, functions/product/[slug].js, gen-routes.mjs, _routes.json, ProductDetail.jsx, RelatedProducts.jsx (new), HomeSections.jsx, ShopClient.jsx, ProductCarousel.jsx, data/products.js, e2e-jx.mjs, prod-verify.mjs, prod-admin-cycle.mjs (new), prod-customer-journey.mjs (new), measure-header-cls.mjs (new), seed-local-demo.mjs (new)); production D1 mutated only via the real admin API (test rows created + deleted, admin_log kept) and verified back to its pre-test state.

## Open items (client decisions)

- **Rotate the chat-shared credentials** (GitHub PAT, Cloudflare API token, R2 access keys, admin password) — standing Ops note, now more urgent since the password was shared in chat.
- Catalog is empty by the client's own deletions — the next client step is adding real products via the admin panel (verified to appear instantly).
- Low-priority placeholders: product "Size Guide" link + footer social icons are `href="#"`.
- Known cosmetic note: load-phase CLS 0.011 comes from the hero caption area settling after images load (inside "good" < 0.1, below-header, untouched — see docs/design/sections/home-hero.md before changing it).

## Next

1. Nothing queued.

## Warnings

- Canonical/OG/sitemap domain is `https://jxshoesbd.com` — keep `app/layout.jsx` metadataBase, `functions/sitemap.xml.js` BASE and `public/robots.txt` in sync; the old `jx.mishu.dev` / `jxshoesbd.pages.dev` belong to the old account.
- Noindex/no-follow policy is now enforced per route via layout metadata — when adding new client-side pages, remember metadata must live in a server `layout.jsx` (client files cannot export it).
- `app/product/(live)/` route group: the query-page `/product` is deliberately `noindex,follow`; prerendered `/product/[slug]` pages are indexable **but only while their slug is active in D1** (the `functions/product/[slug].js` gatekeeper 404s deleted ones — keep that behavior).
- `wrangler` is a devDependency; `next dev` has no Pages Functions; never run `npm run build` while `next dev` runs; `scripts/e2e-jx.mjs` is for the LOCAL preview only; `prod-verify.mjs` / `prod-customer-journey.mjs` are for production (they clean up after themselves).
- Custom-domain propagation after `wrangler pages deploy` can take ~2 minutes — re-check before calling a deploy broken (hit the deployment URL to compare bundles).
- Tailwind class conflicts: never put a base utility and its scrolled-state override in the same className pair (e.g. two `lg:grid-rows-*` values) — stylesheet order silently decides; keep both values in the conditional branch (2026-12-22 (b) lesson).
