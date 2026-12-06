# Project State

**Last updated:** 2026-12-07

## Done

- Storefront fully functional on static fallback catalog; dev server runs clean (`next dev`, port 3000).
- Hero responsive overhaul complete and verified (see WORKLOG 2026-12-07): all 10 target viewports zero-overflow, landscape phones handled, build passes.
- Docs baseline exists (this tree).

## In progress / stopping point

- Nothing mid-change. Last commit point: hero responsive overhaul (local commit on this branch; **not pushed** — push awaits client approval per charter §16).

## Coverage ledger (§3.4) — honest state

- `read` (full): `components/Hero.jsx`, `app/page.jsx`, `app/globals.css`, `app/layout.jsx`, `components/ProductCard.jsx`, `components/ProductCarousel.jsx` (target lines), `package.json`, `wrangler.toml`, `.gitignore`, header top section.
- `read` (partial): `components/Header.jsx` (positioning/heights only), `components/ProductCarousel.jsx` (header row + tab markup).
- `inventoried only`: remaining ~60 project files (names + purpose from tree and imports; not yet read line-by-line).
- **Claim: no full understanding of the whole repo yet.** A §3.4 complete audit is the prerequisite for any structural refactor; not needed for component-scoped work like the hero.

## Next

1. (If approved) push branch / merge to `main` and deploy.
2. Complete §3.4 repo audit and finish `docs/deployment.md` (needs Cloudflare project access — D1 id + R2 bucket are in `wrangler.toml`; API token held by client, never commit it).
3. Real-device test pass (iPhone Safari + Android Chrome): notch/safe-area check of the indicator pill, swipe feel, `svh` behavior with dynamic toolbars.
4. Optional: mobile drawer hero-adjacent polish, `next/image` evaluation for product cards (would add sharp/optimizer cost on CF Pages — evaluate before adopting).

## Blockers / open questions

- Client approval required for: push to GitHub, any Cloudflare deploy (§16).
- Client confirmation that docs/design inferences (DESIGN_PHILOSOPHY.md) match their intent.

## Warnings

- Credentials visible in the conversation (GitHub PAT, Cloudflare token, R2 keys) — they are recorded nowhere in the repo; recommend rotation since they were shared in chat.
- `public/_routes.json` is generated; regenerate via `scripts/gen-routes.mjs` after route changes.
