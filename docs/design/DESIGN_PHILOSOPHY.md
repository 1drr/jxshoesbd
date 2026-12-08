# Design Philosophy

*(Inferred from the shipped code, marked as such; to be confirmed with the client.)*

## Brand personality

Mass-market Bangladeshi footwear retailer: confident, energetic, trustworthy. Voice is direct and offer-led ("EVERY STEP, A STATEMENT"), never hype-y. Reference brands: Bata BD (layout patterns, dash indicators, voucher banners), Apex (bold uppercase campaign copy).

## Visual direction

- **Type:** Montserrat for everything (weights 400–900); headings extrabold/black, uppercase, tight tracking. Inter as UI fallback.
- **Color:** ink `neutral-950`, white surfaces, brand red `#ec1e24` (global Tailwind `red` override). Product photography supplies the secondary palette — hero slide backgrounds are sampled from each photo's own studio backdrop (`photoBg`/`slideBg` per slide) so banner and photo blend seamlessly.
- **Composition:** full-bleed campaign banners; sharp commercial grid (category tiles with gradient-over-image + name); rounded-full pills for CTAs and controls.
- **Motion:** subtle and purposeful — fade-up on slide copy, 700ms cubic-bezier track slide, hover-only reveals. All decorative animation is disabled under `prefers-reduced-motion`.
- **Avoid:** glassmorphism blankets, purple-blue gradients, emoji icons, fake urgency, invented stats.

## Responsive & mobile rules (binding)

- Mobile-first; target zero horizontal overflow at 320–1920+ including landscape phones (verified by scripted Chromium screenshots at 320/390/430 portrait, 844×390 landscape, 768/820 tablet, 1024/1280/1440/1920).
- Fluid sizes via `clamp()` (hero headlines, stage heights); never fixed heights that can clip content; short-landscape screens get a dedicated compressed layout, not shrunken desktop.
- `viewport-fit=cover` + `env(safe-area-inset-bottom)` on floating controls (hero indicator pill).
- Touch targets ≥ 40px; swipe + keyboard (ArrowLeft/Right) + dash indicators as equal navigation paths for the carousel.
- Images: responsive `srcset` with generated width variants; `sizes` matching layout; eager+high priority for the first hero image only.
