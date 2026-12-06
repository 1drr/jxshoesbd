# Worklog

## 2026-12-07 — Push, production deploy + verification, admin panel audit

**Task (client, Bangla):** push; verify Cloudflare deployment; audit the whole admin panel and list all problems.

**Work done**
- Pushed `main` (`058db61..0ab802d`) to GitHub using a one-off credential URL; scrubbed the remote URL afterwards so no token is stored in `.git/config`.
- No GitHub→Pages auto-build (all prior deploys were direct uploads) → built (`npm run build`, static export `out/`) and deployed with `wrangler pages deploy out --project-name jxshoesbd --branch main` (API token via env, not stored).
- Verified production: `/`, `/shop`, `/shop/men`, product, `/admin`, `/api/products`, `/api/settings` all 200; new hero code present in prod HTML; `/api/products` returns `live: true` (D1 connected).
- Admin audit: read every admin file completely (`components/admin/*` ×8, `app/admin/*` ×2, `lib/admin-api.js`, `functions/api/*` ×14 — 23 files, ~2,400 lines). Ran unauthenticated probes against prod APIs. Findings + fixes + work order recorded in `docs/features/admin-audit-2026-12-07.md`. No code changed in this step (audit only, client decides the fix order).

**Verification:** deploy preview URL 0403b6e2 + production domain checks above; 401s confirmed on all protected endpoints; login responds `Incorrect password` (401) → SESSION_SECRET/ADMIN_HASH configured.

**Decisions:** audit-only (no fixes) — client wants to review findings before the admin sprint.

**Unfinished / next:** admin fix sprint in the audit's recommended order (H1/H2/H3 first, then H4 migration baseline). Real-device checks still pending from hero task.

## 2026-12-07 — Hero responsiveness overhaul (all device classes)

**Task:** "Improve and make responsive the hero section for every device view, very professional" (charter provided).

**Work done**
- Baseline capture of the hero at 10 viewports (320→1920 + 844×390 landscape) via scripted Chromium screenshots; found: 3-line headline widow at 768px, 23px page overflow at 320px (root cause: `ProductCarousel` header row, not the hero), landscape-phone hero filling the viewport with trust strip below the fold, 4:3 mobile crop cutting the shoes, ragged trust-strip wrap on phones, no `viewport-fit=cover`, stepped title scale, no reduced-motion handling, no srcset, no keyboard nav.
- `components/Hero.jsx`: fluid `clamp()` headline sizes (desktop + mobile), fluid stage height, shoe-biased mobile crop + 16:9 landscape crop, safe-area indicator pill, 2-col trust grid on phones / spread row on desktop, keyboard arrow navigation, `motion-reduce` transitions, `srcset`/`sizes` + draggable false, width-variant helper.
- `app/globals.css`: `.hero-stage` fluid height; short-landscape media query (stage fits between sticky header and fold, compressed type, single-row CTAs); `prefers-reduced-motion` disables `.animate-fade-up`.
- `app/layout.jsx`: `viewport` export (`viewportFit: cover`, theme color).
- `components/ProductCarousel.jsx`: header row `flex-wrap` + smaller mobile tab type — fixes the 320px horizontal overflow.
- `public/hero/*-480w.jpg`: generated 480×640 variants for `srcset`.
- Docs baseline created (this tree); `docs/agent/MASTER_PROMPT.md` saved verbatim from the client's charter.

**Verification**
- `node scripts/hero-shot.mjs final` → 0px horizontal overflow at all 10 viewports; screenshots reviewed (320, 390, 430, 844×390, 768, 1024, 1280, 1440, 1920).
- 844×390 initial view: primary CTA bottom = 319px < 390 viewport, both CTAs on one row, pill clear.
- DOM probe: copy opacity 1, animations `finished`, copy fits stage.
- `npm run build` → passes, static export OK.
- `preview-check` → `ready`.

**Decisions**
- Kept the existing design language; no redesign (charter §3.7/7.3).
- Fixed the `ProductCarousel` overflow (outside hero) as a documented, in-scope defect — it is a page-level layout break at 320px.
- Ghosting seen in one landscape screenshot was diagnosed as a Playwright beyond-viewport capture artifact (backdrop-blur + expanded viewport); verified real state via DOM probes and viewport-only captures.

**Unfinished / next**
- Full §3.4 every-file code audit not yet done (partial coverage declared in PROJECT_STATE).
- Real-device checklist (iPhone/Android) not yet run — emulation only.
- `docs/deployment.md` runbook pending Cloudflare access confirmation.
