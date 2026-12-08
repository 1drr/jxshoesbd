# Project State

**Last updated:** 2026-12-08 (i) — PUSHED to GitHub (`efdbc1e`) + DEPLOYED to production (`ef15192b`, jxshoesbd-com); prod-verify 12/12 on https://jxshoesbd.com; SEO features live-verified (title, canonical, OG, favicon set, robots, sitemap); footer admin link gone from live HTML

## Done

- Everything through 2026-12-08 (g) (old-account deployment `933af65c`, push `0cae1b4..e316670`, prod-verify tooling).
- **2026-12-08 (h): full migration to the new Cloudflare account + jxshoesbd.com** (WORKLOG 2026-12-08 (h)): Pages project **`jxshoesbd-com`** (env `SESSION_SECRET` + `ADMIN_HASH` from client password — hash-only, D1 `6636e25b` + R2 `jxshoes-assets` bound); data migrated 1:1 (32 products with ids preserved, 2 orders, categorySizes+shipping); **deployed `98b027ae`**; DNS apex+www proxied to `jxshoesbd-com.pages.dev`, custom domains active, **both hostnames 200**; R2 seeded 58/58 (boto3, immutable cache headers); `prod-verify.mjs` **34/34 on https://jxshoesbd.com incl. the FULL admin cycle with the client's password** (page override browser-rendered, nav/mega/footer save→restore, upload→product→live-in-browser→delete→R2 origin cleanup); guest order `JX-20261208-Q4JICW` PASS + cleanup verified; bucket pristine (58, 0 orphans). New tooling: `setup-pages-project.mjs`, `migrate-d1-old-to-new.mjs`, `seed-r2-remote.py`, `prod-order-test.mjs`, `r2-prune.py`.
- **2026-12-08 (i): brand + SEO pass** (WORKLOG 2026-12-08 (i), branch `agent/discovery-20261208`, rebased onto the (h) migration): root metadata (title "JX Shoes" + template, OG/Twitter, metadataBase `https://jxshoesbd.com`, icons, manifest), favicon set from the separated runner mark (ico/pngs/apple-touch/PWA icons), OG image 1200×630 (`public/og/jxshoes-og.jpg`), per-page metadata incl. `generateMetadata` for product + category pages, indexing policy (noindex for login/cart/checkout/wishlist/search/account, admin stays noindex), `robots.txt`, footer "Store Admin Panel" link removed, sitemap/prod-verify base switched to `jxshoesbd.com`. No migration, schema, or admin-panel logic changes.

## In progress / stopping point

- Nothing mid-change. GitHub `main` = `efdbc1e` = deployed code (`ef15192b`). Production `jxshoesbd.com` data clean (32 products, 2 orders), R2 = 58 objects. Note: local `wrangler.toml` now targets the new-account D1 id, so the local preview needs migrations + seed re-applied once after rebasing onto the migration commit.
- Client approved push to `main` + deploy conditional on the full local test suite being green (E2E 102/102 ×3 runs, hero ALL-OK, clean builds).
- Credentials shared in chat (GitHub PAT, Cloudflare tokens, R2 keys) were used inline only and never stored — rotate them now that work is done.

## Coverage ledger (§3.4)

- 2026-12-08 (d): 126/126 files accounted (see WORKLOG (d)).
- 2026-12-08 (h): see WORKLOG (h).
- 2026-12-08 (i): all touched files read before/after edit; two parallel sub-agents edited disjoint file sets (static-page metadata / dynamic-page metadata), output reviewed and 5 issues fixed (noindex cascade, possessives, profile title, admin titles, home canonical). `AccountShell.jsx` verified byte-identical to the old client layout via diff against HEAD. Remote `2208db3` (migration) discovered mid-flow → rebased, canonical domain switched from the old `jx.mishu.dev` to the live `jxshoesbd.com`, full test suite re-run.

## Open items (client decisions)

- ~~Push + deploy of (i)~~ DONE 2026-12-08: pushed `2208db3..efdbc1e`, deployed `ef15192b`, prod-verify 12/12 + live SEO checks green.
- Low-priority placeholders: product "Size Guide" link + footer social icons are `href="#"`.
- Rotate the chat-shared GitHub PAT + Cloudflare credentials after this push/deploy cycle (standing Ops note).

## Next

1. Push `main` (merge of `agent/discovery-20261208`), then `CLOUDFLARE_ACCOUNT_ID=… CLOUDFLARE_API_TOKEN=… npx wrangler pages deploy out --project-name jxshoesbd-com --branch main --commit-dirty=true` (no schema changes — no D1 migration needed).
2. Run `scripts/prod-verify.mjs` (now defaulting to https://jxshoesbd.com) after deploy.

## Warnings

- Canonical/OG/sitemap domain is `https://jxshoesbd.com` — keep `app/layout.jsx` metadataBase, `functions/sitemap.xml.js` BASE and `public/robots.txt` in sync; the old `jx.mishu.dev` / `jxshoesbd.pages.dev` belong to the old account.
- Noindex/no-follow policy is now enforced per route via layout metadata — when adding new client-side pages, remember metadata must live in a server `layout.jsx` (client files cannot export it).
- `app/product/(live)/` route group: the query-page `/product` is deliberately `noindex,follow`; prerendered `/product/[slug]` pages are indexable. Keep it that way.
- `wrangler` is a devDependency; `next dev` has no Pages Functions; never run `npm run build` while `next dev` runs; `scripts/e2e-jx.mjs` is for the LOCAL preview only, never production.
