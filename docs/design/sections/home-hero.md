# Section: Home Hero

**File:** `components/Hero.jsx` (+ responsive CSS block `.hero-stage` in `app/globals.css`, viewport export in `app/layout.jsx`, image variants in `public/hero/`)

## Purpose & user goal

First screen of the home page: present the season's key collections with real product photography and drive clicks into `/shop` category pages. Business goal: route traffic to sale/category listings immediately.

## Design

Bata/Apex-style full-width campaign carousel. 6 slides; each slide is a half-width studio photo + half-width copy column (photo left on even slides, right on odd ones), background gradient sampled from the photo (`photoBg` → `slideBg`). Copy: chip badge, 2-line uppercase headline (`\n` in `title`), subline, 1–2 pill CTAs. Controls: edge arrows (desktop, hover-reveal), dash indicators + play/pause pill (all devices, bottom-center), touch swipe. Below the track: trust strip (delivery/returns/COD/EMI).

## Responsive behavior

| Device class | Layout |
| --- | --- |
| Phones portrait (≤767px) | Stacked: photo `aspect-[4/3]` with `object-position: center 65%` (keeps shoes in frame), copy below; headline `clamp(27px, 7.4vw, 36px)` |
| Phones landscape (<768 landscape) | Photo `aspect-[16/9]` bottom-biased crop (`landscape:object-bottom`) |
| Tablets/desktop (≥768) | Two-column grid, fluid height `.hero-stage: clamp(460px, 46vw, 600px)`; headline `clamp(30px, 4.6vw, 62px)` |
| Short landscape (≥768 landscape, height ≤560px) | Compressed: stage `calc(100svh − 96px)` (clears sticky header), headline ≤34px, sub 13px, CTAs on one row (11px, `px-4`), so chip → CTAs all fit above the fold |

Supporting rules: safe-area-aware indicator pill (`bottom-[calc(1rem+env(safe-area-inset-bottom))]`), `srcset` 480w/864w with `sizes="(max-width:767px) 100vw, 50vw"`, first slide `eager` + `fetchPriority="high"`, `motion-reduce:transition-none` on the track, autoplay 6s paused on hover and when `prefers-reduced-motion`, keyboard ArrowLeft/Right on the section.

## Customization guide

1. **Slide copy/CTAs** — edit the `SLIDES` array in `components/Hero.jsx`. Each entry: `chip`, `title` (`\n` = line break), `sub`, `ctas[]`. Colors: `photoBg`/`slideBg` must match the photo's backdrop (sample the image), `dark: true` means light photo → dark text, `accent` = chip dot color.
2. **Add a slide** — drop a 864×1152 portrait photo in `public/hero/<id>.jpg`, add a `SLIDES` entry with a unique `id`, and generate its 480w variant (480×640, quality 80) named `<id>-480w.jpg`. Nothing else to register.
3. **Trust strip** — edit the `TRUST` array (labels + 24×24 stroke-path icons).
4. **Timing/heights** — autoplay interval in `Hero.jsx` (`setInterval(…, 6000)`); desktop stage height in `app/globals.css` `.hero-stage`; short-landscape overrides in the media query below it.
5. **Header height coupling** — the short-landscape rule assumes a ~96px sticky header. If the header changes height materially, adjust `calc(100svh - 96px)` in `globals.css`.

## Side effects / dependencies

- `landscape:` Tailwind variants require Tailwind 4 (present).
- `app/layout.jsx` `viewport` export (`viewportFit: "cover"`) is required for the pill's safe-area positioning — do not remove.
- Indicator pill overlays the copy block bottom on mobile: keep `pb-16` on the mobile copy container.

## How to test

Scripted: `node scripts/hero-shot.mjs <tag>` (from repo root; needs `playwright` and dev server on :3000) captures 10 viewports of the carousel section and reports per-viewport horizontal overflow. Manual: swipe on a real phone, keyboard arrows after tabbing to a dash indicator, `prefers-reduced-motion` in DevTools rendering emulation, 200% zoom at 1280.

## Limitations / next steps

- Arrows are `tabIndex={-1}` (decorative duplicates); keyboard users navigate via dash indicators + arrow keys.
- Mobile layout has no swipe guard over the trust strip (swiping there also changes slides — minor).
- `photoBg`/`slideBg` values are hand-sampled; new photos need new values.
