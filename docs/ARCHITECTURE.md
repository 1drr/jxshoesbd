# Architecture

## Stack (verified from manifests, 2026-12)

- Next.js 15.5.29, App Router, plain JSX (no TypeScript), React 19.3.1, Tailwind CSS 4 (`@tailwindcss/postcss`), custom `@theme` brand tokens in `app/globals.css`.
- Deploy target: **Cloudflare Pages** (`wrangler.toml`: `pages_build_output_dir = "out"`, D1 binding `DB` → `jxshoes-db`, R2 binding `IMAGES` → `jxshoes-assets`).
- No other runtime dependencies — everything else is hand-rolled.

## Folder map

```
app/                 # Next.js App Router pages (server components unless "use client")
  layout.jsx         # root: fonts, Cart/Catalog/Auth providers, Header/Footer, viewport export
  page.jsx           # home: Hero + category tiles + voucher promo + carousels
  globals.css        # Tailwind import, brand tokens, shared keyframes, .hero-stage responsive rules
components/          # all UI shells (client)
  Hero.jsx           # home hero carousel (see docs/design/sections/home-hero.md)
  Header.jsx         # sticky header, mega menu, mobile drawer
  ProductCard.jsx    # shared card (price/badges/quick-add)
  admin/*            # admin dashboard panels
lib/                 # context providers + helpers (cart, catalog, auth, format)
data/products.js     # static fallback catalog (used when D1 API is absent)
functions/api/       # Cloudflare Pages Functions (D1 + R2); NOT run by `next dev`
functions/product/   # SSR-ish product route for Pages
public/hero/         # hero photos, 864×1152 portrait + generated 480w variants
scripts/gen-routes.mjs  # generates public/_routes.json (function vs static routing)
```

## Data flow

1. Client pages call `/api/products` etc. On Cloudflare Pages, `functions/api/*` answers from D1.
2. `lib/catalog.jsx` fetches `/api/products`; on failure keeps `data/products.js` static catalog (`live: false`).
3. Admin API (`functions/api/*`, guarded by session cookie + CSRF) writes D1; uploads go to R2, served via `/api/img/[key]`.
4. Local `next dev` has no functions → whole storefront renders on the static fallback; admin panels need `wrangler pages dev` or deployment.

## Deploy

`npm run build` → static export in `out/` + `public/_routes.json` routes `/api/*` and `/product/*` to Pages Functions. D1 migrations live outside this repo snapshot (database `a4c6f4db-1977…` id in wrangler.toml). Full deploy runbook: TODO — record it in `docs/deployment.md` when access to the Cloudflare project is available.

## Known constraints / gotchas

- `next dev` ≠ production parity for API behavior; test API changes with wrangler before deploy.
- Tailwind `red-*` scale is brand-overridden globally — never assume default Tailwind reds.
- `public/_routes.json` is generated (`scripts/gen-routes.mjs`) — regenerate after adding routes; missing `/api/*` entries broke functions before (commit aa408f6).
