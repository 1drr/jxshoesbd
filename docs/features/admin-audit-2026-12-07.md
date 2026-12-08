# Admin Panel Audit — 2026-12-07

Full audit of every admin-related file (23 files, ~2,400 lines): `components/admin/*`, `app/admin/*`, `lib/admin-api.js`, all of `functions/api/*`. Production probes run against `https://jxshoesbd.pages.dev`. Scope: security, auth, data integrity, bugs, UX, ops. Findings ranked Critical / High / Medium / Low. **No code was changed by this audit.**

> **UPDATE 2026-12-08 (d) — second audit (takeover session):** the whole system was re-verified end-to-end with a fresh clone, a full local stack (`wrangler pages dev` + seeded local D1/R2) and an automated **88-check E2E suite** (`scripts/e2e-jx.mjs`, all passing) that exercises every admin section plus auth/CSRF/upload/rate-limit guards. Nine new findings were found and fixed the same day — most notably: the hero-slide cap (10) made "Save hero" impossible with the 11 bundled slides; checkout's demo-mode fallback mishandled non-JSON responses; product deletion could delete R2 images still shared by other products (content-hash dedupe); the order status filter was string-interpolated SQL; the static catalog + fonts still depended on third-party CDNs (now fully self-hosted in `public/img/` and `public/fonts/`). Details in `docs/agent/WORKLOG.md` (2026-12-08 (d)).

## What is already solid (verified live)

- Every protected endpoint returns 401 unauthenticated (probed: `/api/stats`, `/api/customers`, `/api/orders`, `/api/products?all=1`, `/api/auth/me`).
- PBKDF2-SHA256 password hashing with constant-time compare; HMAC-SHA256 signed sessions with expiry; `HttpOnly + Secure + SameSite=Strict` cookie.
- Per-IP login rate limiting (5 failures / 15 min, D1-backed).
- Server-side price re-validation at checkout (client totals never trusted).
- Uploads: MIME allowlist + 5 MB cap + 12-file cap, R2 keys regex-validated on delivery.
- Prepared statements everywhere (no SQL injection), React-escaped rendering (no XSS), `robots: noindex` on admin pages.

## High

1. <!-- fixed --> **`GET /api/settings` is public** (`functions/api/settings.js` — `onRequestGet` never calls `requireAdmin`). Confirmed live: returns `categorySizes` + `shipping` config. Storefront does not need it (checkout reads settings from D1 server-side; category sizes travel via `/api/products`). Fix: require admin, or split a minimal public config endpoint if one is ever needed.
2. <!-- fixed --> **Session expiry mid-use has no recovery** — after 8 h (or logout in another tab) every admin panel just `alert(e.message)` on failed saves. Draft autosave keeps writing locally, so the admin can lose track of what actually saved. Fix: in `lib/admin-api.js`, on 401 dispatch an event; `AdminApp` shows the Login view while preserving section state.
3. <!-- fixed --> **PUT `/api/products/[id]` validates far less than POST** — no category/subcategory allowlist check, no slug regex, no size requirement. A bad edit can produce products that appear in no category page. Slug collision on PUT also returns raw `Update failed: UNIQUE constraint failed…` (500). Fix: share one `validate()` for POST/PUT; return 409 on slug conflict.
4. <!-- fixed --> **D1 schema/migrations are not in the repo** (no `migrations/`, no SQL files). The production DB is the only source of schema truth — unrecoverable if the DB is lost; charter §13 requires versioned migrations. Fix: export schema + seed as `migrations/0001_init.sql` and adopt `wrangler d1 migrations`.

## Medium

5. <!-- fixed --> **CSRF "guard" is a constant header** (`X-Admin-CSRF: 1`, `csrfOK()` in `_lib.js`) — provides no real defense; actual protection is the `SameSite=Strict` cookie. Fix: check `Origin`/`Referer` server-side or issue a real per-session token.
6. <!-- fixed --> **No transactions for multi-statement writes** — checkout inserts order then upserts customer as two separate statements (`functions/api/orders/index.js`); partial failure leaves inconsistent data. D1 supports `batch()`.
7. <!-- fixed --> **Product cover edge case** — product-level `images` is always variant 1's images; if variant 1 has none, storefront cards render a broken/empty image. Server accepts it (validate only requires each variant to have images); the Add-Product checklist checks it but the ProductsAdmin editor has no such check. Fix: server-side — `images` = first variant *with* images; validate cover presence.
8. <!-- fixed --> **R2 orphans** — deleting a product never deletes its R2 images; duplicates accumulate with every re-upload. Fix: cleanup on delete (or a GC pass) + content-hash dedupe on upload.
9. <!-- fixed --> **`/api/img` hardening** — upload `Content-Type` is client-controlled and stored verbatim; responses lack `X-Content-Type-Options: nosniff`. Add magic-byte sniffing on upload + `nosniff` on delivery.
10. <!-- fixed --> **No admin audit log** — order status changes, product/customer deletes are permanent with no trail. Single-admin today, but an `admin_log` table (action, target, ts, ip) is cheap insurance.
11. <!-- fixed --> **No rate limit on public `POST /api/orders`** — spam orders pollute D1 and the dashboard. Add per-IP throttle or a Turnstile check.
12. <!-- fixed --> **Shipping config edge case** — `freeOver: 0` makes every order free (server: `subtotal >= cfg.freeOver`). No range validation server-side. Fix: require `freeOver >= 1` and sane bounds.
13. <!-- fixed --> **AdminApp URL/Back handling** — `pushState` without a `popstate` listener: browser Back exits the panel; deep-links work only for `/admin/new-product`.

## Low

14. <!-- fixed --> `confirm()`/`alert()` everywhere instead of the styled toast/modal system the storefront already has.
15. <!-- fixed --> Editor modal + orders drawer: no focus trap, no Escape-to-close, no background scroll lock (a11y, charter §7.3).
16. <!-- fixed --> Order number uses `Math.random()` 4 chars without collision retry/UNIQUE handling → rare 500 on insert.
17. <!-- fixed --> Dashboard: 7-day chart omits zero-order days (misleading gaps); "Revenue" card has no period label.
18. <!-- fixed --> Slug auto-overwrites while typing the product name — an admin who fixes the slug then continues typing loses the edit.
19. <!-- fixed --> Upload UI does no client-side size/type pre-check (round-trip errors only).
20. <!-- fixed --> "Live store data" header pill is hardcoded emerald — should reflect actual API health.
21. <!-- fixed --> PBKDF2 iterations = 100,000 (OWASP 2023 recommends 600,000 for PBKDF2-SHA256); also no option to move to Argon2id via Workers later.
22. <!-- fixed --> Customers list hard-capped at 500, no pagination/export; `descTouched` not reset after publish; draft restore banner doesn't mention stale size charts.

## Recommended order of work (for the admin panel sprint)

1. H1 settings auth + H3 unified validation + H2 401-recovery (small, high value).
2. H4 migrations baseline (one-time export) before any schema changes.
3. M6 batch() on checkout, M7 cover fix, M9 img hardening, M12 shipping validation.
4. UX batch (L14, L15, L20) + M10 audit log when adding new admin features.
