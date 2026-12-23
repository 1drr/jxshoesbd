# Project State

**Last updated:** 2026-12-23 (e) — slug input removed from BOTH product forms (new-product page + editor modal): the API auto-generates the slug from the product name (`uniqueSlug`: same-name dedup -2/-3… instead of the old 409 error, `product-<stamp>` fallback for pure-Bengali names), PUT keeps a product's own slug on rename (URL stability), POST response carries the generated slug for the success banner; e2e **135/135**; PUSHED (`ebd0d83`) + DEPLOYED (`53e216ff`) + production verified via `scripts/prod-slug-probe.mjs` **8/8** (self-cleaning probes, catalog back to the client's 0). Sandbox note: the build sandbox was recycled between (d) and (e) — the repo was restored by re-cloning GitHub main (HEAD matched `eb98927` exactly, clean tree); production was never affected (it never depends on the sandbox).

## Done

- **2026-12-23 (e): slug input → auto-slug from the product name** (WORKLOG 2026-12-23 (e)): both product forms (new-product page + products-editor modal) no longer show a slug input and send no slug for NEW products (`buildPayload` omits it; edits/duplicates keep their existing slug); `uniqueSlug()` in `functions/api/products/_shared.js` — same-name dedup `-2`, `-3`… instead of the old 409, `product-<stamp>` fallback for non-ASCII-only (pure Bengali) names, `excludeId` so a PUT/rename never rewrites a live slug; POST response now includes the generated slug (success banner shows the real URL). e2e **135/135** (+a6 form check, +a6c ×4); production verified 8/8 via `scripts/prod-slug-probe.mjs` (self-cleaning).
- **2026-12-23 (d): audit + password system + hero fix + hero R2 cleanup + responsive deep-fix + dashboard data** (WORKLOG 2026-12-23 (d)): new tools `scripts/audit-secrets.sh` / `admin-responsive.mjs` / `overflow-probe.mjs`. Password: `functions/api/auth/change-password.js` (session+CSRF+rate-limit; min 6, ≥1 digit, ≠current) + D1 `adminHash` override in login + Settings "Admin password" card (eye toggles, live rule feedback, Intactic note) + Login "Forgot password?" → Intactic message. Hero: `heels-studio` product-only slide (wide edited from the approved tall so both crops show the same sandal), campaign-heels files deleted from the bundle; settings.js deletes unreferenced R2 hero images on save (product-usage guarded) — deleting a hero image in the panel makes it vanish instantly. Responsive: explicit `grid-cols-1` on 15 auto-track grids (implicit auto tracks sized to max-content → 392px cards at 320px) + fixed-column row templates moved sm→lg (tablet content area is only ~464px) — 0 overflow at 320/390/768/1280/1920 × 8 sections. Dashboard: Today / This week / All-time (AOV) KPIs + Top products 30 days (stats.js aggregates order items). Product form: drag-drop upload + autosize description. e2e 130/130 ×2 (new a16 ×10 password, a17 ×4 hero R2 cleanup, s3d ×3 hero slide).
- **2026-12-22 (c): category tiles + Babies + real contact + admin redesign** (WORKLOG 2026-12-22 (c)): home "Shop by Category" now renders one matched AI-generated icon family (sliced/cleaned by `scripts/slice-icons.py` — CC trace of two failed hand-drawn SVG drafts is in the worklog) on five tinted panels; Babies category added across data, admin (form tiles, filters, size charts, mega columns — incl. the `functions/api/settings.js` menu-group allowlist fix), storefront, sitemap; `DEFAULT_FOOTER` + header strip + mobile drawer now carry the real store contact; admin shell regrouped + login UX (show-password, case-sensitivity/lockout messages) + section polish; fixed "Boys's Shoes" H1 grammar bug; e2e **111/111 ×3** (added s3b/s3c/m-resp checks, icon-button selectors, "(Copy)" purge at suite start, footer restore in a11c).
- **2026-12-22 (b): header blink/jump fix + full production verification** (WORKLOG 2026-12-22 (b)): scroll-shrink header oscillated by itself (single 140px threshold + display:none cuts + scroll-anchoring feedback loop — the browser compensates scrollY by the header's ~96px height change); fixed with 150/30 hysteresis + grid-rows 1fr→0fr collapse animations + max-width pill collapse (logo glides). New tools: `measure-header-cls.mjs`, `prod-customer-journey.mjs` (full browser journey: guest + registered-customer checkout, every admin section, full cleanup — 29/29 local AND production, 0 console errors); `prod-verify.mjs` now empty-catalog-aware (35/35 with the client's password on jxshoesbd.com); 2 orphaned R2 jpgs pruned (bucket 0/0). e2e 107/107 ×2.
- **2026-12-22 (a): live D1 catalog is the single source of truth** (WORKLOG 2026-12-22 (a)): the client's deleted demo products kept showing because `lib/catalog.jsx` fell back to the bundled demo catalog on an (legitimately empty) live list and `_routes.json` served the 42 prerendered demo pages forever. Fixed: catalog trusts live-empty answers (no demo flash, honest empty states), `functions/product/[slug].js` is a D1 gatekeeper for every `/product/*` (deleted → instant 404; active prerendered shell serves + hydrates to live data; new slugs → 302 query page), `RelatedProducts` renders from the live catalog, `seed-local-demo.mjs` seeds local D1. e2e 107/107 ×2 (+5 regression checks). Production admin-cycle first proven via a throwaway Pages project sharing prod D1/R2 (deleted afterwards).
- Everything through 2026-12-09 (a) (size charts EU ranges, deployed `61b20dd2`, e2e 102/102 ×2).

## In progress / stopping point

- Nothing mid-change. GitHub `main` = deployed code on `jxshoesbd-com`. Production `jxshoesbd.com` catalog: **0 active products — the client's own deletions; the storefront shows honest empty states**; production settings now include the real footer contact, `menuSubcats` with babies, `categorySizes` with babies (written via admin API after the (c) deploy).
- The client adds real products via the admin panel — each appears on the site instantly (verified live in the (b) journey).
- Email in the footer (`care@jxshoes.com`) is still the old demo default — the client never provided one; editable in Storefront → Footer & contact info.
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
