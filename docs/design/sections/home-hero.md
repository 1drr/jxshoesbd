# Section: Home Hero

**File:** `components/Hero.jsx` (+ responsive CSS block `.hero-stage` / `.hero-title` / `.hero-sub` in `app/globals.css`, viewport export in `app/layout.jsx`, images in `public/hero/`)

> **Redesigned 2026-12-07** (client request: "more modern, batabd.com-style"): the old
> split layout (half photo, half copy column) was replaced by a **full-bleed campaign
> carousel** in the batabd.com idiom — edge-to-edge studio shot, copy overlaid on a
> scrim, one floating bottom-center control pill. Slide photos are **AI-generated
> studio shots** (shoe in focus, no baked-in text) produced with the z-ai image API
> at 1536×768 (landscape) and 768×1536 (portrait).
>
> **Update, same day** (client request: hero must fill the ENTIRE first screen on
> every device; trust strip "not needed"): the stage is now `100svh − real header
> chrome`, so promo ticker + nav + hero exactly cover the fold on any device, and
> the trust strip was removed from the hero.

## Purpose & user goal

First screen of the home page: present the season's key collections with bold
shoe-focused imagery and drive clicks into `/shop` category pages immediately.
On load, the visitor sees the header chrome and nothing but the hero — no next
section peeking below the fold, on any device.

## Design

Each slide: a full-bleed generated studio photo (single pair of shoes on a brand-tinted
gradient backdrop) + a gradient scrim where the copy sits (left-side fade in landscape,
bottom-up fade in portrait) + overlay copy: chip badge, 2-line uppercase headline
(`\n` in `title`), subline, 1–2 pill CTAs (white primary / outline secondary).
Controls — one floating dark pill, bottom-center: prev arrow · dash indicators ·
pause · next arrow. Touch swipe + keyboard ArrowLeft/Right + dash buttons are equal
navigation paths. (The former trust strip under the track was removed by client
request; delivery/returns/COD/EMI copy now lives nowhere in the hero.)

## Full-screen fit (the `--chrome` mechanism)

The stage height is `calc(100svh - var(--chrome, 104px))`. `Hero` measures the real
sticky header (`document.querySelector("header").getBoundingClientRect().height` —
promo ticker + nav bar + category row ≈ 65px phones / 153px desktop, whatever it
actually is) on mount and on `resize` only, and sets `--chrome` on the section.
It deliberately does NOT re-measure on scroll (the header compacts `lg:h-14` when
scrolled, which must not resize the hero). This is why the fit stays exact even if
the header gains or loses a row — no hardcoded heights to drift out of sync.

## Responsive behavior

| Device class | Layout |
| --- | --- |
| Portrait (any width) | Tall art direction (`<picture>` `media="(orientation: portrait)"` → `<id>-tall.jpg`, 768×1536); copy bottom-anchored above the pill; headline `clamp(27px, 7.4vw, 36px)` |
| Landscape (any width) | Wide art direction (`<id>-wide.jpg`, 1536×768); copy vertically centered in the left ~46% (clean negative space in the images); headline `clamp(30px, 4.6vw, 62px)` |
| Short landscape (height ≤560px) | Same full-screen height; headline ≤34px, sub 13px, CTA row compressed — class-based (`.hero-title`, `.hero-sub`, `.hero-ctas`) |
| All | Stage = `100svh − chrome`; hero bottom == viewport bottom at scroll 0 (probed in verification) |

Art direction switched on **orientation**, not width, because the full-screen stage
is tall on portrait tablets too — a 2:1 wide image would crop ~60% of its width
there. Supporting rules: safe-area-aware control pill
(`bottom-[calc(1rem+env(safe-area-inset-bottom))]`), first slide `eager` +
`fetchPriority="high"` (LCP), `motion-reduce:transition-none` on the track,
autoplay 6s paused on hover and when `prefers-reduced-motion`, keyboard arrows on
the section, `aria-hidden` + `tabIndex` management on inactive slides.

## Assets — regenerating slide images

Images live in `public/hero/<id>-wide.jpg` (1536×768) and `<id>-tall.jpg` (768×1536),
JPEG q82. To regenerate or add slides use `scripts/gen-hero-sdk.mjs` (z-ai image API;
**sizes must be multiples of 32 within 512–2880px and ≤2²² pixels** — the CLI's
documented size list is outdated, `1440x720` is rejected by the backend). Then convert
with `scripts/convert-hero-images.py`. Keep prompts text-free (copy is HTML overlay)
and keep the shoe composition: shoe on the right, clean left space (wide) / shoe in
upper half, dark bottom fade (tall). Prompt lessons learned: "negative space for
headline text" *invites* baked-in typography; always include an explicit no-text /
no-logo / no-collage clause and visually QA every batch on a contact sheet.

## Customization guide

1. **Slide copy/CTAs** — edit the `SLIDES` array in `components/Hero.jsx` (`chip`,
   `title` with `\n` line break, `sub`, `ctas[]`, `accent` = chip dot color). `alt`
   must describe the generated photo.
2. **Add a slide** — generate `public/hero/<id>-wide.jpg` + `<id>-tall.jpg`, add a
   `SLIDES` entry with a unique `id`. Nothing else to register.
3. **Timing** — autoplay interval in `Hero.jsx` (`setInterval(…, 6000)`); stage
   height math in `app/globals.css` `.hero-stage`.
4. **Header coupling** — nothing to maintain: the chrome height is measured, not
   assumed. If the header ever stops being the first `<header>` element in the DOM,
   update the selector in `Hero.jsx`.

## Side effects / dependencies

- `app/layout.jsx` `viewport` export (`viewportFit: "cover"`) is required for the
  pill's safe-area positioning and the `svh` fit — do not remove.
- `.hero-title` / `.hero-sub` classes carry the fluid type scale used by the
  short-landscape compression rules — keep the class names on the markup.
- The hero measures `header` on mount; if the page ever renders without a `<header>`,
  the SSR fallback `--chrome: 104px` applies.

## How to test

Scripted: Playwright probes at 320/390 portrait, 844×390 landscape, 768/1280 —
horizontal overflow == 0 and hero `getBoundingClientRect().bottom == innerHeight ± 2`
(fold-fit) with "EMI AVAILABLE" absent from the body (see
`/home/z/my-project/scripts/verify-hero.py`). Manual: swipe on a real phone,
keyboard arrows after tabbing into the pill, `prefers-reduced-motion` in DevTools
rendering emulation, 200% zoom at 1280.

## Limitations / next steps

- Generated imagery: verify each batch visually before deploy (AI artifacts happen);
  regenerate individual slides with the SDK script if a shoe renders oddly.
- On large portrait tablets (e.g. iPad Pro 1024×1366) the 768px-wide tall image is
  upscaled ~1.3× — slightly soft. If it bothers, generate a 1024×2048 tall variant
  (multiple of 32 ✓, 2²⁰ px ✓) and extend the `<picture>` sources.
- On 1280×900 desktop the slide-1 headline slightly overlaps the shoe (scrim +
  text-shadow keep it readable); regenerate that image with the shoe further right
  if it ever looks crowded.
