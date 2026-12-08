# AGENTS.md

**Project:** J.XSHOES (`jxshoes-shop`) — demo e-commerce storefront for footwear (men, women, kids), Bangladesh market (Tk, COD, Dhaka delivery).

**Entry rule:** read `docs/agent/MASTER_PROMPT.md` (the binding charter) and run its §3 Startup Protocol before any change. Then read, in order:

1. `docs/README.md` — index
2. `docs/agent/PROJECT_STATE.md` — current state, coverage ledger, open items
3. `docs/PROJECT_OVERVIEW.md` — goals, users, features
4. `docs/ARCHITECTURE.md` — stack, structure, data flow, Cloudflare bindings

## Key rules for this repo

- Stack is fixed: Next.js 15.5 (App Router, JSX, no TS) + React 19 + Tailwind 4, deployed to Cloudflare Pages with D1 (data) + R2 (images). Do not introduce new frameworks without an approved ADR.
- Pages under `app/` are server components; interactive shells live in `components/`. API runs as Cloudflare Pages Functions under `functions/api/` (not Next API routes) — locally they are absent and the UI falls back to the static catalog in `data/products.js`.
- Design language: Bata/Apex-style commercial footwear — bold uppercase Montserrat headings, brand red `#ec1e24` (Tailwind `red` scale is overridden site-wide in `app/globals.css @theme`), neutral-950 ink, white surfaces. Respect it; upgrades need approval.
- Hero lives in `components/Hero.jsx`; its responsive rules in `app/globals.css` (`.hero-stage` block). See `docs/design/sections/home-hero.md` before touching it.
- Never commit secrets; D1/R2 credentials belong in `.dev.vars` / wrangler secrets, never in code.
