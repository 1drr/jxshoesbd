"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { IconArrowRight } from "./Icons";

/*
 * Hero — full-width campaign banner carousel in the style of batabd.com & apex4u.com.
 * Each slide: real studio photo of a model's feet wearing a shoe type, and the slide
 * background is sampled from that photo's own studio backdrop so photo & banner blend
 * seamlessly (Bata-style), with bold uppercase campaign copy (Apex-style).
 * Controls: dash indicators + play/pause pill (Bata), edge arrows (hover), touch swipe.
 */

const SLIDES = [
  {
    id: "sneakers",
    img: "/hero/sneakers.jpg",
    alt: "Model's feet in white and red chunky sneakers on a terracotta backdrop",
    photoBg: "#b9825f",
    slideBg: "#dfbaa7",
    dark: true,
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
    img: "/hero/heels.jpg",
    alt: "Model's feet in elegant party heels on a rosewood backdrop",
    photoBg: "#76483f",
    slideBg: "#53322c",
    dark: false,
    accent: "#f472b6",
    chip: "Trending Now",
    title: "MADE TO\nTURN HEADS",
    sub: "Party heels and everyday flats, styled for every occasion.",
    ctas: [{ label: "Shop Women", href: "/shop/women", primary: true }],
  },
  {
    id: "formal",
    img: "/hero/formal.jpg",
    alt: "Model's feet in polished leather formal shoes on a teal backdrop",
    photoBg: "#4092ab",
    slideBg: "#2d6678",
    dark: false,
    accent: "#38bdf8",
    chip: "Office Icons",
    title: "OWN THE\nBOARDROOM",
    sub: "Polished leather formals built for long days and big meetings.",
    ctas: [{ label: "Shop Men", href: "/shop/men", primary: true }],
  },
  {
    id: "kids",
    img: "/hero/kids.jpg",
    alt: "Kid's feet wearing colourful sneakers on a green backdrop",
    photoBg: "#45937f",
    slideBg: "#316759",
    dark: false,
    accent: "#fbbf24",
    chip: "Back to School",
    title: "BUILT FOR\nPLAYTIME",
    sub: "School and play shoes kids actually love to wear.",
    ctas: [{ label: "Shop Kids", href: "/shop/boys", primary: true }],
  },
  {
    id: "sandals",
    img: "/hero/sandals.jpg",
    alt: "Model's feet in strappy summer sandals on a dusty rose backdrop",
    photoBg: "#ab777a",
    slideBg: "#d1b4b6",
    dark: true,
    accent: "#a855f7",
    chip: "Summer '26",
    title: "FEEL THE\nBREEZE",
    sub: "Easy, airy sandals for slow mornings and long evenings.",
    ctas: [{ label: "Shop Sandals", href: "/shop/women", primary: true }],
  },
  {
    id: "running",
    img: "/hero/running.jpg",
    alt: "Runner's feet in lightweight sports shoes on a warm taupe backdrop",
    photoBg: "#9d8d76",
    slideBg: "#c7c0b4",
    dark: true,
    accent: "#f97316",
    chip: "Performance",
    title: "RUN FURTHER,\nFASTER",
    sub: "Lightweight sports shoes with grip that keeps up with you.",
    ctas: [{ label: "Shop Sports", href: "/shop/men", primary: true }],
  },
];

const TRUST = [
  { label: "Free delivery in Dhaka over Tk 2,000", icon: "M3 7h11v8H3zM14 10h4l3 3v2h-7zM7.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm9 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" },
  { label: "7-day easy returns", icon: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5" },
  { label: "Cash on delivery nationwide", icon: "M3 7h18v10H3zM3 11h18M7 15h4" },
  { label: "EMI available · Min. Tk 5,000", icon: "M4 5h16v14H4zM4 9h16M7 13h5v4H7z" },
];

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === "left" ? <path d="m15 5-7 7 7 7" /> : <path d="m9 5 7 7-7 7" />}
    </svg>
  );
}

/* responsive hero photo: 480w variant for phones, 864w for tablets/desktop */
function imgSrcSet(s) {
  return `/hero/${s.id}-480w.jpg 480w, ${s.img} 864w`;
}
const IMG_SIZES = "(max-width: 767px) 100vw, 50vw";

function ctaClasses(s, { mobile = false } = {}) {
  const size = mobile ? "px-5 py-2.5 text-xs" : "px-6 py-3 text-[13px]";
  const base = `group/cta inline-flex items-center gap-2 rounded-full ${size} font-bold uppercase tracking-[0.08em] transition`;
  if (s.dark) {
    return { primary: `${base} bg-neutral-950 text-white hover:bg-red-700`, secondary: `${base} border border-neutral-950/40 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white` };
  }
  return { primary: `${base} bg-white text-neutral-950 shadow-lg hover:bg-neutral-100`, secondary: `${base} border border-white/60 text-white hover:bg-white/10` };
}

function Slide({ s, active }) {
  const photoLeft = SLIDES.indexOf(s) % 2 === 0; /* even slides: photo left, text right */
  const bg = `linear-gradient(to ${photoLeft ? "right" : "left"}, ${s.photoBg} 0%, ${s.slideBg} 78%)`;
  const c = ctaClasses(s);

  return (
    <div
      className={cx("relative w-full shrink-0", active ? "" : "pointer-events-none")}
      style={{ background: bg }}
      role="group"
      aria-roledescription="slide"
      aria-label={`${s.chip}: ${s.title.replace("\n", " ")}`}
      aria-hidden={!active}
    >
      {/* ── desktop layout ── */}
      <div className="hero-stage mx-auto hidden max-w-[1500px] md:grid md:grid-cols-2">
        {/* photo */}
        <div className={cx("relative overflow-hidden", photoLeft ? "order-1" : "order-2")}>
          <img
            src={s.img}
            srcSet={imgSrcSet(s)}
            sizes={IMG_SIZES}
            alt={s.alt}
            loading={s.id === "sneakers" ? "eager" : "lazy"}
            fetchPriority={s.id === "sneakers" ? "high" : undefined}
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        {/* copy */}
        <div className={cx("hidden flex-col justify-center md:flex", photoLeft ? "order-2 pl-10 pr-8 lg:pl-20 lg:pr-16" : "order-1 pl-8 pr-10 lg:pl-16 lg:pr-20")}>
          <div key={`${s.id}-d`} className="animate-fade-up flex flex-col items-start">
            <p
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] backdrop-blur-sm"
              style={{ backgroundColor: "rgba(255,255,255,0.16)", color: s.dark ? "#1c1208" : "#fff" }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.accent }} />
              {s.chip}
            </p>
            <h2
              className={cx(
                "mt-5 whitespace-pre-line text-[clamp(30px,4.6vw,62px)] font-extrabold uppercase leading-[1.02] tracking-tight",
                s.dark ? "text-neutral-950" : "text-white"
              )}
              style={s.dark ? undefined : { textShadow: "0 2px 18px rgba(0,0,0,0.22)" }}
            >
              {s.title}
            </h2>
            <p className={cx("mt-4 max-w-md text-[15px] font-semibold leading-relaxed", s.dark ? "text-neutral-950/75" : "text-white/90")}>
              {s.sub}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {s.ctas.map((cta) => (
                <Link key={cta.label} href={cta.href} className={cta.primary ? c.primary : c.secondary} tabIndex={active ? 0 : -1}>
                  {cta.label}
                  <IconArrowRight className="h-4 w-4 transition group-hover/cta:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── mobile layout ── */}
      <div className="md:hidden">
        {/* portrait photos keep the shoes in frame: 4:3 crop on phones with a
            slight downward bias, shorter 16:9 bottom-biased crop in landscape */}
        <div className="relative aspect-[4/3] w-full overflow-hidden landscape:aspect-[16/9]">
          <img
            src={s.img}
            srcSet={imgSrcSet(s)}
            sizes={IMG_SIZES}
            alt={s.alt}
            loading={s.id === "sneakers" ? "eager" : "lazy"}
            fetchPriority={s.id === "sneakers" ? "high" : undefined}
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover object-[center_65%] landscape:object-bottom"
          />
        </div>
        <div className="px-5 pb-16 pt-7 sm:px-8">
          <div key={`${s.id}-m`} className="animate-fade-up flex flex-col items-start">
            <p
              className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
              style={{ backgroundColor: "rgba(255,255,255,0.22)", color: s.dark ? "#1c1208" : "#fff" }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.accent }} />
              {s.chip}
            </p>
            <h2 className={cx("mt-3 whitespace-pre-line text-[clamp(27px,7.4vw,36px)] font-extrabold uppercase leading-[1.05] tracking-tight", s.dark ? "text-neutral-950" : "text-white")}>
              {s.title}
            </h2>
            <p className={cx("mt-2.5 text-[13px] font-semibold leading-relaxed", s.dark ? "text-neutral-950/70" : "text-white/90")}>
              {s.sub}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {s.ctas.map((cta) => {
                const cm = ctaClasses(s, { mobile: true });
                return (
                  <Link key={cta.label} href={cta.href} className={cta.primary ? cm.primary : cm.secondary} tabIndex={active ? 0 : -1}>
                    {cta.label}
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                );
              })}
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
  const touchX = useRef(null);
  const reduced = useRef(false);

  const go = useCallback((n) => setIdx((i) => (n + SLIDES.length) % SLIDES.length), []);
  const next = useCallback(() => go(idx + 1), [idx, go]);
  const prev = useCallback(() => go(idx - 1), [idx, go]);

  useEffect(() => {
    try { reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* ignore */ }
    if (reduced.current) setPaused(true);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <section
      className="relative overflow-hidden bg-neutral-100"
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
      <div className="group relative">
        {/* track */}
        <div
          className="flex transition-transform duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {SLIDES.map((s, i) => (
            <Slide key={s.id} s={s} active={i === idx} />
          ))}
        </div>

        {/* edge arrows (desktop, on hover) */}
        <button
          onClick={prev} aria-label="Previous slide" tabIndex={-1}
          className="absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-neutral-950 opacity-0 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] backdrop-blur transition hover:bg-white focus-visible:opacity-100 md:flex [.group:hover_&]:opacity-100"
        >
          <Chevron dir="left" />
        </button>
        <button
          onClick={next} aria-label="Next slide" tabIndex={-1}
          className="absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-neutral-950 opacity-0 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] backdrop-blur transition hover:bg-white focus-visible:opacity-100 md:flex [.group:hover_&]:opacity-100"
        >
          <Chevron dir="right" />
        </button>

        {/* dash indicators + pause — Bata-style pill (safe-area aware) */}
        <div className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-white/75 px-3.5 py-2 shadow-[0_10px_26px_-10px_rgba(0,0,0,0.4)] backdrop-blur sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1} — ${s.chip}`}
              aria-current={i === idx}
              className={cx(
                "h-1.5 rounded-full transition-all duration-300",
                i === idx ? "w-7 bg-neutral-950" : "w-4 bg-neutral-950/30 hover:bg-neutral-950/60"
              )}
            />
          ))}
          <span className="mx-0.5 h-3.5 w-px bg-neutral-950/15" aria-hidden="true" />
          <button
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play carousel" : "Pause carousel"}
            className="flex h-5 w-5 items-center justify-center text-neutral-950 transition hover:scale-110"
          >
            {paused ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
            )}
          </button>
        </div>
      </div>

      {/* trust strip — tidy 1-col list on phones, 2-col grid on tablets, spread row on desktop */}
      <div className="border-t border-neutral-950/10 bg-white/90 backdrop-blur">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 justify-items-start gap-x-6 gap-y-2.5 px-5 py-4 sm:grid-cols-2 sm:px-6 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-7 lg:gap-y-2 lg:px-10 lg:py-3.5">
          {TRUST.map((t) => (
            <span key={t.label} className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-600">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-red-700" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              {t.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
