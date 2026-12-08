# Project State

**Last updated:** 2026-12-08 (after hero v3: head-cut fix, women's + kids slides — 11 slides)

## Done

- Storefront fully functional on static fallback catalog; dev server runs clean (`next dev`, port 3000).
- Hero responsive overhaul complete and verified (WORKLOG 2026-12-07): zero overflow, landscape handled.
- Hero **redesigned to Bata-style full-bleed campaign carousel** (WORKLOG 2026-12-07): studio images, scrim + HTML overlay copy. Verified: build passes, zero overflow.
- Hero now **fills the entire first screen on every device** (`100svh − measured header chrome`) and the **trust strip was removed** per client request (WORKLOG 2026-12-07).
- **2026-12-08 (a): 3 model-led campaign slides added** (`campaign-street`/`campaign-heels`/`campaign-formal`, 9 slides total) with mobile (768×1536) / PC (1536×768) art direction; **fixed the orientation art-direction bug** (tall crop never applied to bundled slides) and the LCP eager bug; short-landscape crop bias added.
- **2026-12-08 (b): hero v2** — the 3 model slides regenerated in **cinematic dark-studio art direction** and **premium campaign motion** added (Ken Burns slow-zoom on the active slide, staggered chip→title→sub→CTA reveal, 800ms track easing; all `prefers-reduced-motion`-safe).
- **2026-12-08 (c): hero v3** — client-reported **head cut on short phones fixed**: safe-zone composition (all 10 campaign images regenerated: figure ≤~65% of frame, margins above head/below feet), extreme-landscape stages now `object-fit: contain` on a dark stage (nothing ever cropped), Ken Burns 1.06 @ origin 50% 35%. **+2 campaign slides: women's sneakers + kids (11 total).** Verified: build ✓, 7-viewport probes ALL-OK incl. the client's exact 360×640 case, 3-round image QA + in-browser visual QA (WORKLOG 2026-12-08 a/b/c).
- Docs baseline exists and is current through 2026-12-08 (c) (`docs/design/sections/home-hero.md`, this file, WORKLOG).

## In progress / stopping point

- Nothing mid-change. **All commits through `d47d64b` (hero v3) are pushed to GitHub `origin/main` (2026-12-08, client approved: "পুশ কর") — in sync, nothing ahead.**
- **Deploy pending:** Cloudflare Pages still serves the OLD build (`https://jxshoesbd.pages.dev` probed 200 with **6 slides**, 2026-12-08). No GitHub→Pages auto-build exists (all deploys are direct `wrangler pages deploy out --project-name jxshoesbd --branch main` uploads), and **no Cloudflare API token was available in this session** (never stored in repo/.env — client holds it). Deploy steps: stop `next dev` → `npm run build` → `CLOUDFLARE_API_TOKEN=<token> npx wrangler pages deploy out --project-name jxshoesbd --branch main` → restart dev. Production hero serves bundled defaults (`heroSlides: null` probed 2026-12-08), so all 11 slides go live with the static deploy — no D1 change needed.
- Open client decision: delivery/returns/COD/EMI promises were only surfaced in the removed trust strip — client confirmed removal; consider moving them to product pages or footer later if missed.

## Coverage ledger (§3.4)

- **Full repo audit complete** (2026-12-07, this session): 110/110 files accounted — 91 project-authored files read line-by-line, 17 binaries inventoried, `package-lock.json` versions extracted, LICENSE identified (AGPL-3.0). Ledger in the 2026-12-07 Start Report.
- All 22 admin-audit fixes verified present in code during the audit; production headers + endpoints probed live (all green).

## Findings from the full audit (open items, client to prioritize)

- **Medium:** fallback catalog `data/products.js` still hotlinks `z-cdn.chatglm.cn` images (works, but third-party dependency); client shipping estimate hardcoded 80/2000 while server reads D1 settings (can misquote if fees change); `scripts/gen-routes.mjs` hardcodes absolute paths.
- **Low:** About-page invented stats lack a demo disclaimer; dead `href="#"` links (login/register/footer/ProductDetail); string-interpolated (allowlisted) status filter in `functions/api/orders/index.js`; `_headers` uses C-style comments in a splat-based format (works, fragile).
- **Ops:** client credentials (GitHub PAT, Cloudflare token, R2 keys) were shared in chat — recorded nowhere in the repo; rotation recommended.

## Next

1. (If approved) push `main` with the hero redesign; deploy `npm run build` output to Cloudflare Pages (worklog has the command).
2. The audit fix batch (3 Medium + Low sweep) — client decides order.
3. Real-device pass of the new hero (iPhone Safari + Android Chrome): swipe feel, safe-area pill, `svh` behavior with dynamic toolbars.
4. Write `docs/deployment.md` (needs Cloudflare project access; API token held by client, never committed).

## Warnings

- `public/_routes.json` is generated; regenerate via `scripts/gen-routes.mjs` after route changes (note its absolute-path assumption).
- Never run `npm run build` while `next dev` is live — both write `.next/` and the dev server corrupts (MODULE_NOT_FOUND). Stop dev first; killing `npm run dev`'s PID orphans the `next dev` child that still holds port 3000 — `pkill -f "next dev"` then restart.
- Hero images are AI-generated: visually re-QA any regenerated batch before deploy (2026-12-08: 3/6 first drafts had baked-in text/logos — see `docs/design/sections/home-hero.md` for the regeneration workflow, the image-size rule and the QA checklist).
