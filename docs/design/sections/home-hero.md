# Section: Home Hero

**File:** `components/Hero.jsx` (+ responsive CSS block `.hero-stage` / `.hero-title` / `.hero-sub` in `app/globals.css`, viewport export in `app/layout.jsx`, images in `public/hero/`)

> **Redesigned 2026-12-07** (client request: "more modern, batabd.com-style"): the old
> split layout (half photo, half copy column) was replaced by a **full-bleed campaign
> carousel** in the batabd.com idiom — edge-to-edge studio shot, copy overlaid on a
> scrim, one floating bottom-center control pill. Slide photos are **AI-generated
> studio shots** (shoe in focus, no baked-in text) produced with the z-ai image API
> at 1536×768 (desktop) and 768×1536 (mobile).

## Purpose & user goal

First screen of the home page: present the season's key collections with bold
shoe-focused imagery and drive clicks into `/shop` category pages immediately.

## Design

Each slide: a full-bleed generated studio photo (single pair of shoes on a brand-tinted
gradient backdrop) + a gradient scrim where the copy sits (left-side fade on md+,
bottom-up fade on phones) + overlay copy: chip badge, 2-line uppercase headline
(`\n` in `title`), subline, 1–2 pill CTAs (white primary / outline secondary).
Controls — one floating dark pill, bottom-center: prev arrow · dash indicators ·
pause · next arrow. Touch swipe + keyboard ArrowLeft/Right + dash buttons are equal
navigation paths. Below the track: trust strip (delivery/returns/COD/EMI).

## Responsive behavior

| Device class | Layout |
| --- | --- |
| Phones portrait (≤767px) | Tall art direction (`<picture>` serves `<id>-tall.jpg`, 768×1536); stage `clamp(480px, 74svh, 660px)`; copy bottom-anchored above the pill; headline `clamp(27px, 7.4vw, 36px)` |
| Phones landscape (<768 landscape) | Stage `clamp(320px, 70svh, 440px)` so the pitch clears the fold |
| Tablets/desktop (≥768) | Wide art direction (`<id>-wide.jpg`, 1536×768); stage `clamp(460px, 46vw, 600px)`; copy vertically centered in the left ~46% (where the images have clean negative space); headline `clamp(30px, 4.6vw, 62px)` |
| Short landscape (≥768 landscape, height ≤560px) | Stage `calc(100svh − 96px)` (clears sticky header), headline ≤34px, sub 13px, CTA row compressed — all class-based (`.hero-title`, `.hero-sub`, `.hero-ctas`) |

Supporting rules: safe-area-aware control pill (`bottom-[calc(1rem+env(safe-area-inset-bottom))]`),
first slide `eager` + `fetchPriority="high"` (LCP), `motion-reduce:transition-none` on
the track, autoplay 6s paused on hover and when `prefers-reduced-motion`, keyboard
arrows on the section, `aria-hidden` + `tabIndex` management on inactive slides.

## Assets — regenerating slide images

Images live in `public/hero/<id>-wide.jpg` (1536×768) and `<id>-tall.jpg` (768×1536),
JPEG q82. To regenerate or add slides use `scripts/gen-hero-sdk.mjs` (z-ai image API;
**sizes must be multiples of 32 within 512–2880px and ≤2²² pixels** — the CLI's
documented size list is outdated, `1440x720` is rejected by the backend). Then convert
with `scripts/convert-hero-images.py`. Keep prompts text-free (copy is HTML overlay)
and keep the shoe composition: shoe on the right, clean left space (wide) / shoe in
upper half, dark bottom fade (tall).

## Customization guide

1. **Slide copy/CTAs** — edit the `SLIDES` array in `components/Hero.jsx` (`chip`,
   `title` with `\n` line break, `sub`, `ctas[]`, `accent` = chip dot color). `alt`
   must describe the generated photo.
2. **Add a slide** — generate `public/hero/<id>-wide.jpg` + `<id>-tall.jpg`, add a
   `SLIDES` entry with a unique `id`. Nothing else to register.
3. **Trust strip** — edit the `TRUST` array (labels + 24×24 stroke-path icons).
4. **Timing/heights** — autoplay interval in `Hero.jsx` (`setInterval(…, 6000)`);
   stage heights in `app/globals.css` `.hero-stage` blocks.
5. **Header height coupling** — the short-landscape rule assumes a ~96px sticky
   header; adjust `calc(100svh - 96px)` if the header changes materially.

## Side effects / dependencies

- `app/layout.jsx` `viewport` export (`viewportFit: "cover"`) is required for the
  pill's safe-area positioning — do not remove.
- `.hero-title` / `.hero-sub` classes carry the fluid type scale used by the
  short-landscape compression rules — keep the class names on the markup.

## How to test

Scripted: Playwright screenshots + per-viewport horizontal-overflow probe at
320/390 portrait, 844×390 landscape, 768/1280 (see `/home/z/my-project/scripts/preview-shot.py`
pattern). Manual: swipe on a real phone, keyboard arrows after tabbing into the
pill, `prefers-reduced-motion` in DevTools rendering emulation, 200% zoom at 1280.

## Limitations / next steps

- Generated imagery: verify each batch visually before deploy (AI artifacts happen);
  regenerate individual slides with the SDK script if a shoe renders oddly.
- Swiping over the trust strip still changes slides (unchanged from previous design).
- Desktop text contrast depends on the scrim; if a future slide image is very dark
  on its left half, lighten the generated backdrop rather than the scrim.
