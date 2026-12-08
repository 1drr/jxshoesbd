"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { useSite } from "@/lib/site";
import { IconArrowRight } from "./Icons";

/*
 * Hero — Bata-style full-bleed campaign carousel (batabd.com idiom):
 * every slide is an edge-to-edge studio shot with the shoe in focus and the
 * campaign copy overlaid on a scrim. The hero fills the ENTIRE first screen
 * on every device: stage height = 100svh minus the real header chrome
 * (promo ticker + nav, measured in JS → --chrome), so ticker + header + hero
 * exactly cover the fold. Art direction via <picture> on ORIENTATION: tall
 * crop in portrait, wide crop in landscape.
 * Controls: one floating bottom-center pill — prev arrow, dash indicators,
 * pause, next arrow (safe-area aware). Swipe + keyboard arrows still work.
 * Slide content is admin-controlled (audit G-4): SiteProvider serves the
 * slides saved in D1 settings (image, copy, CTAs, order); the bundled
 * /hero/<id>-{wide,tall}.jpg files are the static fallback. Admin slides
 * carry one image URL applied to both orientations (object-fit covers).
 */

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="m15 5-7 7 7 7" /> : <path d="m9 5 7 7-7 7" />}
    </svg>
  );
}

const FIRST = 0; /* eager + high priority: the LCP slide is always index 0 */

/* bundled art-directed crops for the static fallback slides */
const isLocalHero = (id) => /^[a-z0-9-]+$/.test(id) && !id.includes("/");

function Slide({ s, active }) {
  /* admin-uploaded image URL wins; fallback slides use orientation crops */
  const img = s.image || `/hero/${s.id}-wide.jpg`;
  const tall = isLocalHero(s.id) && !s.image ? `/hero/${s.id}-tall.jpg` : img;
  return (
    <div
      className={cx("hero-stage relative w-full shrink-0 overflow-hidden bg-neutral-200", active ? "" : "pointer-events-none")}
      role="group"
      aria-roledescription="slide"
      aria-label={`${s.chip}: ${String(s.title).replace("\n", " ")}`}
      aria-hidden={!active}
    >
      {/* art-directed photo by orientation: tall crop in portrait, wide in landscape */}
      <picture>
        <source media="(orientation: portrait)" srcSet={tall} width="768" height="1536" />
        <img
          src={img}
          width="1536"
          height="768"
          alt={s.alt || s.title}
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
  const { heroSlides } = useSite();
  const slides = heroSlides?.length ? heroSlides : [];
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [chrome, setChrome] = useState(104); /* SSR guess: ticker (~40) + nav (64) */
  const touchX = useRef(null);
  const reduced = useRef(false);

  const go = useCallback((n) => setIdx((i) => (slides.length ? (n + slides.length) % slides.length : 0)), [slides.length]);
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
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [paused, slides.length]);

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
          {slides.map((s, i) => (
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
            {slides.map((s, i) => (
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
