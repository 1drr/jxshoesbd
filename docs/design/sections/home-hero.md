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
>
> **Update 2026-12-08** (client request: professional model photography like shoe
> brand ads, ≥3 images, separate mobile/PC sizing): 3 model-led campaign slides
> (`campaign-street`, `campaign-heels`, `campaign-formal`) were added at the TOP of
> the carousel (9 slides total), generated with the z-ai image API at 1536×768
> (wide/PC) and 768×1536 (tall/mobile). This exposed and fixed an art-direction
> bug: the tall crop never applied to bundled slides (see Assets).
>
> **Update 2026-12-08 (b)** (client: "আরো প্রফেশনাল আরো দারুণ"): the 3 model slides
> were regenerated in a **cinematic dark-studio art direction** (charcoal/plum/ink
> backdrops, rim + gel lighting, haze, reflective floor) and the carousel gained
> **premium campaign motion** — Ken Burns slow-zoom on the active slide
> (`animate-kenburns`), staggered copy reveal (`.hero-copy > *` with per-child
> delays), 800ms silky track easing. All motion honors `prefers-reduced-motion`.
>
> **Update 2026-12-08 (c)** (client: "উপরে মাথা কেটে যাচ্ছে… আরো দুইটা ছবি… মেয়ের
> ছবিও থাকতে হবে"): head-cut on short phones fixed via **safe-zone composition**
> (all 10 campaign images regenerated: figure ≤~65% of frame height, ≥12% empty
> above the head, ≥15% floor below the feet) and **`object-fit: contain` on dark
> stages at extreme landscape** (`landscape + max-height: 560px`) so nothing is
> ever cropped; Ken Burns 1.06 @ origin 50% 35%. **Two slides added:**
> `campaign-women` (women's sneakers, pink rim light) and `campaign-kids` (jumping
> kid, amber rim light) → **11 slides**. Verify script now covers the client's
> exact 360×640 viewport and retries poisoned chromium instances.

## Purpose & user goal

First screen of the home page: present the season's key collections with bold
shoe-focused imagery and drive clicks into `/shop` category pages immediately.
On load, the visitor sees the header chrome and nothing but the hero — no next
section peeking below the fold, on any device.

## Design

Each slide: a full-bleed generated photo + a gradient scrim where the copy sits
(left-side fade in landscape, bottom-up fade in portrait) + overlay copy: chip
badge, 2-line uppercase headline (`\n` in `title`), subline, 1–2 pill CTAs (white
primary / outline secondary). Since 2026-12-08 the carousel leads with three
**model-led campaign photos** in cinematic dark-studio art direction (street
sneakers with red rim light, women's heels under a spotlight, leather formals in
a spotlight cone — South Asian models, unbranded shoes, no baked-in text),
followed by the six bright studio product shots (campaign front, catalog back).
The active slide's photo gets a Ken Burns slow-zoom and the copy cascades in
staggered (chip → title → sub → CTAs). Controls — one
floating dark pill, bottom-center: prev arrow · dash indicators · pause · next
arrow. Touch swipe + keyboard ArrowLeft/Right + dash buttons are equal navigation
paths. (The former trust strip under the track was removed by client request;
delivery/returns/COD/EMI copy now lives nowhere in the hero.)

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
JPEG q82. To regenerate or add slides use `scripts/gen-hero-models.mjs` (z-ai image
API via the SDK; supports `--only <id[,id]>` / `--orient wide,tall` filters;
**sizes must be multiples of 32 within 512–2880px and ≤2²² pixels** — the CLI's
documented size list is outdated, `1440x720` is rejected by the backend). The
script needs `z-ai-web-dev-sdk` resolvable from its own directory (sandbox copy:
`/home/z/my-project/scripts/node_modules`). Convert PNG → JPEG with
`scripts/convert-hero-images.py` (Pillow, q82).

Keep prompts text-free (copy is HTML overlay) and keep the composition:
wide → model on the RIGHT third walking leftward, clean empty LEFT half for the
scrim/copy (mirror the image with Pillow if the model lands center/left);
tall → full-length model in the upper two thirds, plain darker bottom third for
the bottom-anchored copy. Prompt lessons learned: "negative space for headline
text" *invites* baked-in typography, and even without it posters/signage/brand
lookalikes (Nike logo, fake brand words like "SHOELY"/"PURCINO") leak into
frames — always include the full no-text/no-signage/no-posters/no-logo clause,
require "blank logo-free panels" on shoes, require headroom ("entire body from
head to feet inside the frame"), and visually QA every batch on a contact sheet.
Model photos in 2026-12-08: 3 of 6 first-draft images had text/logos, 1 regen had
the head cropped — three QA rounds were needed; budget for that.

## Customization guide

1. **Slide copy/CTAs** — edit the `DEFAULT_HERO_SLIDES` array in `lib/site.jsx`
   (`chip`, `title` with `\n` line break, `sub`, `ctas[]`, `accent` = chip dot
   color). `alt` must describe the generated photo. (Production saves admin
   slides to D1 via `/admin` → Storefront; D1 slides override these defaults —
   production currently has none saved, so the bundled defaults render.)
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

Scripted: `node scripts/verify-hero.mjs <out-dir> [--slides N]` (needs Playwright;
sandbox uses `NODE_PATH=$(npm root -g)`) — probes horizontal overflow == 0 and hero
`getBoundingClientRect().bottom == innerHeight ± 2` (fold-fit) at 320/390 portrait,
844×390 landscape, 768/1280/1440, screenshots each viewport, and (with `--slides N`)
advances N−1 slides with ArrowRight — **focus a slide CTA first** (the section
handles keydown but is not itself focusable) and park the mouse over the hero to
pause autoplay so steps are deterministic (transform must end at `−(N−1)00%`).
Manual: swipe on a real phone, `prefers-reduced-motion` in DevTools rendering
emulation, 200% zoom at 1280.

## Limitations / next steps

- Generated imagery: verify each batch visually before deploy (AI artifacts happen);
  regenerate individual slides with `scripts/gen-hero-models.mjs --only <id> --orient <wide|tall>`
  if a shoe renders oddly.
- On large portrait tablets (e.g. iPad Pro 1024×1366) the 768px-wide tall image is
  upscaled ~1.3× — slightly soft. If it bothers, generate a 1024×2048 tall variant
  (multiple of 32 ✓, 2²⁰ px ✓) and extend the `<picture>` sources.
- Short-landscape phones (e.g. 844×390): the 2:1 wide photo cover-cropped into the
  ~290px stage cannot show both the model's hair top and the shoes —
  `object-position: center 40%` (`.hero-stage img` inside the short-landscape media
  query in `app/globals.css`) keeps the face; the shoe detail lives in the tall crop
  and other views. Regenerate a wider-framed wide photo if this ever looks cramped.
- On 1280×900 desktop the slide-1 headline slightly overlaps the shoe (scrim +
  text-shadow keep it readable); regenerate that image with the shoe further right
  if it ever looks crowded.
