# Project State

**Last updated:** 2026-12-07 (after full-screen hero + trust-strip removal)

## Done

- Storefront fully functional on static fallback catalog; dev server runs clean (`next dev`, port 3000).
- Hero responsive overhaul complete and verified (WORKLOG 2026-12-07): zero overflow, landscape handled.
- Hero **redesigned to Bata-style full-bleed campaign carousel** (WORKLOG 2026-12-07): 12 AI-generated studio images (6 slides × wide 1536×768 / tall 768×1536), scrim + HTML overlay copy, floating control pill. Verified: build passes, zero overflow, contact-sheet QA of all images.
- Hero now **fills the entire first screen on every device** (`100svh − measured header chrome` via `--chrome`; orientation-based tall/wide art direction) and the **trust strip was removed** per client request (WORKLOG "full-screen fit + trust strip removed"). Verified: fold-fit probe (hero bottom == viewport bottom ±2px) at 320/390/844×390/768/1280, overflow 0 everywhere.
- Docs baseline exists and was updated for the redesign (`docs/design/sections/home-hero.md`, this file, WORKLOG).

## In progress / stopping point

- Nothing mid-change. Last commit: full-screen hero + trust-strip removal (local on `main`; **not pushed** — push awaits client approval per charter §16).
- Earlier session's "not pushed" note was stale: commits up to `8a92cea` are already on GitHub `main` (verified by cloning).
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
- Never run `npm run build` while `next dev` is live — both write `.next/` and the dev server corrupts (MODULE_NOT_FOUND). Stop dev first.
- Hero images are AI-generated: visually re-QA any regenerated batch before deploy (see `docs/design/sections/home-hero.md` for the regeneration workflow and the image-size rule).
