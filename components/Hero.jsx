"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { IconArrowRight } from "./Icons";

/*
 * Hero — Bata-style full-bleed campaign carousel (batabd.com idiom):
 * every slide is an edge-to-edge studio shot with the shoe in focus and the
 * campaign copy overlaid on a scrim. The hero fills the ENTIRE first screen
 * on every device: stage height = 100svh minus the real header chrome
 * (promo ticker + nav, measured in JS → --chrome), so ticker + header + hero
 * exactly cover the fold. Art direction via <picture> on ORIENTATION: tall
 * 768×1536 crop in portrait, wide 1536×768 crop in landscape.
 * Controls: one floating bottom-center pill — prev arrow, dash indicators,
 * pause, next arrow (safe-area aware). Swipe + keyboard arrows still work.
 * Slide images are generated studio shots (no baked-in text); copy is HTML.
 */

const SLIDES = [
  {
    id: "sneakers",
    alt: "White and red chunky retro sneakers floating over a warm terracotta studio backdrop",
    accent: "#ec1e24",
    chip: "New Season Drop",
    title: "EVERY STEP,\nA STATEMENT",
    sub: "Fresh street-ready sneakers for men & women — up to 40% off select styles.",
    ctas: [
      { label: "Shop Sneakers", href: "/shop", primary: true },
      { label: "Today's Deals", href: "/shop?sale=1" },
    ],
  },
  {
    id: "heels",
    alt: "Red suede stiletto party heels on a rich rosewood studio backdrop",
    accent: "#f472b6",
    chip: "Trending Now",
    title: "MADE TO\nTURN HEADS",
    sub: "Party heels and everyday flats, styled for every occasion.",
    ctas: [{ label: "Shop Women", href: "/shop/women", primary: true }],
  },
  {
    id: "formal",
    alt: "Polished dark brown leather oxford shoes on a deep teal studio backdrop",
    accent: "#38bdf8",
    chip: "Office Icons",
    title: "OWN THE\nBOARDROOM",
    sub: "Polished leather formals built for long days and big meetings.",
    ctas: [{ label: "Shop Men", href: "/shop/men", primary: true }],
  },
  {
    id: "kids",
    alt: "Small blue and yellow kids' sneakers on a fresh green studio backdrop",
    accent: "#fbbf24",
    chip: "Back to School",
    title: "BUILT FOR\nPLAYTIME",
    sub: "School and play shoes kids actually love to wear.",
    ctas: [{ label: "Shop Kids", href: "/shop/boys", primary: true }],
  },
  {
    id: "sandals",
    alt: "Beige women's strappy flat sandals on a dusty rose studio backdrop",
    accent: "#a855f7",
    chip: "Summer '26",
    title: "FEEL THE\nBREEZE",
    sub: "Easy, airy sandals for slow mornings and long evenings.",
    ctas: [{ label: "Shop Sandals", href: "/shop/women", primary: true }],
  },
  {
    id: "running",
    alt: "Grey and orange lightweight running shoes on a warm slate studio backdrop",
    accent: "#f97316",
    chip: "Performance",
    title: "RUN FURTHER,\nFASTER",
    sub: "Lightweight sports shoes with grip that keeps up with you.",
    ctas: [{ label: "Shop Sports", href: "/shop/men", primary: true }],
  },
];

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="m15 5-7 7 7 7" /> : <path d="m9 5 7 7-7 7" />}
    </svg>
  );
}

const FIRST = "sneakers"; /* eager + high priority: the LCP slide */

function Slide({ s, active }) {
  return (
    <div
      className={cx("hero-stage relative w-full shrink-0 overflow-hidden bg-neutral-200", active ? "" : "pointer-events-none")}
      role="group"
      aria-roledescription="slide"
      aria-label={`${s.chip}: ${s.title.replace("\n", " ")}`}
      aria-hidden={!active}
    >
      {/* art-directed photo by orientation: tall crop in portrait, wide in landscape */}
      <picture>
        <source media="(orientation: portrait)" srcSet={`/hero/${s.id}-tall.jpg`} width="768" height="1536" />
        <img
          src={`/hero/${s.id}-wide.jpg`}
          width="1536"
          height="768"
          alt={s.alt}
          loading={s.id === FIRST ? "eager" : "lazy"}
          fetchPriority={s.id === FIRST ? "high" : undefined}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>

      {/* legibility scrims: side fade where the copy sits + bottom vignette for the pill */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent max-md:bg-gradient-to-t max-md:from-black/75 max-md:via-black/40" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 to-transparent max-md:h-20" aria-hidden="true" />

      {/* copy overlay — left-centered on desktop, bottom-anchored above the pill on phones */}
      <div className="absolute inset-y-0 left-0 flex items-center md:w-[46%] lg:w-[42%]">
        <div className="w-full px-5 pb-[calc(4.25rem+env(safe-area-inset-bottom))] max-md:pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:px-10 md:pb-10 lg:pl-16">
          <div key={s.id} className="animate-fade-up flex flex-col items-start">
            <p className="hero-chip inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-sm md:px-3.5 md:py-1.5 md:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.accent }} />
              {s.chip}
            </p>
            <h2 className="hero-title mt-3 whitespace-pre-line font-extrabold uppercase leading-[1.04] tracking-tight text-white md:mt-5">
              {s.title}
            </h2>
            <p className="hero-sub mt-2.5 max-w-md font-semibold leading-relaxed text-white/90 md:mt-4">
              {s.sub}
            </p>
            <div className="hero-ctas mt-4 flex flex-wrap items-center gap-2.5 md:mt-7 md:gap-3">
              {s.ctas.map((cta) => (
                <Link
                  key={cta.label}
                  href={cta.href}
                  tabIndex={active ? 0 : -1}
                  className={
                    cta.primary
                      ? "group/cta inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-neutral-950 shadow-lg transition hover:bg-red-700 hover:text-white md:px-6 md:py-3 md:text-[13px]"
                      : "group/cta inline-flex items-center gap-2 rounded-full border border-white/60 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-white/10 md:px-6 md:py-3 md:text-[13px]"
                  }
                >
                  {cta.label}
                  <IconArrowRight className="h-3.5 w-3.5 transition group-hover/cta:translate-x-0.5 md:h-4 md:w-4" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [chrome, setChrome] = useState(104); /* SSR guess: ticker (~40) + nav (64) */
  const touchX = useRef(null);
  const reduced = useRef(false);

  const go = useCallback((n) => setIdx((i) => (n + SLIDES.length) % SLIDES.length), []);
  const next = useCallback(() => go(idx + 1), [idx, go]);
  const prev = useCallback(() => go(idx - 1), [idx, go]);

  useEffect(() => {
    try { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* ignore */ }
    if (reduced.current) setPaused(true);
  }, []);

  /* full-screen fit: measure the real sticky-header chrome (ticker + nav) so
     header + hero exactly fill the first screen; re-measure on resize only
     (the header compacts on scroll, which must not resize the hero) */
  useEffect(() => {
    const measure = () => {
      const h = document.querySelector("header");
      if (h) setChrome(Math.round(h.getBoundingClientRect().height));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <section
      className="relative overflow-hidden bg-neutral-200"
      style={{ "--chrome": `${chrome}px` }}
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
        if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      }}
      onMouseEnter={() => { if (!reduced.current) setPaused(true); }}
      onMouseLeave={() => { if (!reduced.current) setPaused(false); }}
      onTouchStart={(e) => { touchX.current = e.touches?.[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = (e.changedTouches?.[0]?.clientX ?? 0) - touchX.current;
        if (Math.abs(dx) > 42) (dx < 0 ? next() : prev());
        touchX.current = null;
      }}
    >
      <div className="relative">
        {/* track */}
        <div
          className="flex transition-transform duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {SLIDES.map((s, i) => (
            <Slide key={s.id} s={s} active={i === idx} />
          ))}
        </div>

        {/* Bata-style floating pill: prev · dashes · pause · next (safe-area aware) */}
        <div className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-neutral-950/55 px-2 py-1.5 text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.55)] backdrop-blur-md sm:gap-2 sm:px-2.5">
          <button
            onClick={prev}
            aria-label="Previous slide"
            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/15"
          >
            <Chevron dir="left" />
          </button>
          <div className="flex items-center gap-1.5 px-0.5" role="tablist" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1} — ${s.chip}`}
                aria-current={i === idx}
                className={cx(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === idx ? "w-7 bg-white" : "w-3.5 bg-white/40 hover:bg-white/70"
                )}
              />
            ))}
          </div>
          <button
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play carousel" : "Pause carousel"}
            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/15"
          >
            {paused ? (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
            )}
          </button>
          <button
            onClick={next}
            aria-label="Next slide"
            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-white/15"
          >
            <Chevron dir="right" />
          </button>
        </div>
      </div>
    </section>
  );
}
