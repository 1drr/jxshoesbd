"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { IconArrowRight } from "./Icons";
import { SneakerSVG, OxfordSVG, PumpSVG } from "./hero-shoes";

const SLIDES = [
  {
    kicker: "Eid Collection 2026",
    title: "Make Your\nEvery Step Count",
    sub: "Fresh drops for men, women & kids — up to 40% off on select styles",
    cta: "Shop New Arrivals",
    href: "/shop",
    bg: "#f6f1ea",
    blob: "#ea580c",
    ring: "#ea580c",
    tag: "UP TO 40% OFF",
    Shoe: SneakerSVG,
    chips: [
      { k: "FROM", v: "Tk 2,999", pos: "left-[-4%] top-[16%]", delay: "0.4s" },
      { k: "THIS EID", v: "-40% OFF", pos: "right-[0%] top-[6%]", delay: "1.1s", accent: true },
      { k: "RATED", v: "★ 4.8 / 5", pos: "right-[-2%] bottom-[24%]", delay: "1.8s", hideOnMobile: true },
    ],
  },
  {
    kicker: "School Season",
    title: "Built To Survive\nThe Whole Year",
    sub: "RegalStep school classics with full-year sole warranty from Tk 1,099",
    cta: "Shop School Shoes",
    href: "/shop/boys",
    bg: "#edf0f3",
    blob: "#1d4ed8",
    ring: "#1d4ed8",
    tag: "FROM TK 1,099",
    Shoe: OxfordSVG,
    chips: [
      { k: "FROM", v: "Tk 1,099", pos: "left-[-4%] top-[16%]", delay: "0.4s" },
      { k: "WARRANTY", v: "1 Full Year", pos: "right-[0%] top-[6%]", delay: "1.1s", accent: true },
      { k: "RATED", v: "★ 4.7 / 5", pos: "right-[-2%] bottom-[24%]", delay: "1.8s", hideOnMobile: true },
    ],
  },
  {
    kicker: "For Her",
    title: "Elegance In\nEvery Step",
    sub: "Velora heels, flats & sandals — comfort-first designs she'll love",
    cta: "Shop Women",
    href: "/shop/women",
    bg: "#f7eef0",
    blob: "#e11d48",
    ring: "#e11d48",
    tag: "NEW SEASON",
    Shoe: PumpSVG,
    chips: [
      { k: "VELORA", v: "New Season", pos: "left-[-4%] top-[16%]", delay: "0.4s" },
      { k: "LAUNCH", v: "-25% Today", pos: "right-[0%] top-[6%]", delay: "1.1s", accent: true },
      { k: "RATED", v: "★ 4.9 / 5", pos: "right-[-2%] bottom-[24%]", delay: "1.8s", hideOnMobile: true },
    ],
  },
];

export default function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    if (paused) return;
    timer.current = setInterval(() => setI((v) => (v + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer.current);
  }, [paused]);

  const s = SLIDES[i];
  const Shoe = s.Shoe;

  return (
    <section className="relative overflow-hidden transition-colors duration-700" style={{ background: s.bg }}>
      <div key={i} className="animate-fade-in">
        <div className="mx-auto grid max-w-[1400px] items-center gap-0 md:grid-cols-[1.02fr_1fr]">
          {/* copy */}
          <div className="animate-fade-up order-2 flex flex-col items-start gap-4 px-6 pb-12 pt-2 sm:px-10 md:order-1 md:gap-5 md:py-16 lg:px-16">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700 sm:text-xs">{s.kicker}</p>
            <h1 className="whitespace-pre-line text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-neutral-950 sm:text-5xl lg:text-[56px]">
              {s.title}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-neutral-600 sm:text-[15px]">{s.sub}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <Link
                href={s.href}
                className="group flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-red-700"
              >
                {s.cta}
                <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/shop?sale=1"
                className="rounded-full border border-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-neutral-950 transition hover:bg-neutral-950 hover:text-white"
              >
                Today's Deals
              </Link>
            </div>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-neutral-950/10 bg-white/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-red-700 shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
              {s.tag}
            </p>
          </div>

          {/* illustrated stage — top on mobile, right on desktop */}
          <div className="order-1 px-4 pb-2 pt-5 sm:px-10 md:order-2 md:py-12 md:pl-0 md:pr-8 lg:pr-14">
            <div className="relative mx-auto flex h-60 w-full max-w-[560px] items-center justify-center sm:h-72 md:h-[430px] lg:h-[460px]">
              {/* soft accent blob */}
              <div
                className="absolute left-1/2 top-1/2 h-[62%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.16] blur-3xl transition-colors duration-700"
                style={{ background: s.blob }}
              />
              {/* dotted arc */}
              <svg viewBox="0 0 200 200" className="absolute left-1/2 top-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 opacity-40" aria-hidden="true">
                <circle cx="100" cy="100" r="94" fill="none" stroke={s.ring} strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="1.5 7" strokeLinecap="round" />
              </svg>
              {/* slowly rotating dashed ring */}
              <svg viewBox="0 0 200 200" className="animate-spin-slow absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
                <circle cx="100" cy="100" r="92" fill="none" stroke={s.ring} strokeOpacity="0.3" strokeWidth="1.6" strokeDasharray="14 12" strokeLinecap="round" />
                <circle cx="100" cy="8" r="4" fill={s.ring} fillOpacity="0.55" />
              </svg>
              {/* sparkle accents */}
              <svg viewBox="0 0 24 24" className="absolute left-[13%] top-[14%] h-5 w-5" style={{ color: s.ring }} aria-hidden="true">
                <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" opacity="0.5" />
              </svg>
              <svg viewBox="0 0 24 24" className="absolute right-[12%] top-[30%] h-3.5 w-3.5" style={{ color: s.ring }} aria-hidden="true">
                <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" opacity="0.4" />
              </svg>
              <svg viewBox="0 0 24 24" className="absolute bottom-[30%] left-[8%] h-3 w-3" style={{ color: s.ring }} aria-hidden="true">
                <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" opacity="0.35" />
              </svg>

              {/* floating shoe illustration (transparent SVG) */}
              <div className="animate-float relative z-10 w-[86%] sm:w-[80%]">
                <Shoe className="h-auto w-full" />
              </div>

              {/* ground shadow */}
              <div className="animate-shadow-pulse absolute bottom-[7%] left-1/2 z-0 h-5 w-[52%] -translate-x-1/2 rounded-[100%] bg-neutral-950/25 blur-lg" />

              {/* floating info chips */}
              {s.chips.map((c) => (
                <div
                  key={c.k}
                  className={cx(
                    "animate-float absolute z-20 flex items-center gap-2 rounded-2xl border border-neutral-950/5 bg-white/90 px-3 py-2 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.28)] backdrop-blur sm:px-4 sm:py-2.5",
                    c.pos,
                    c.hideOnMobile && "hidden sm:flex"
                  )}
                  style={{ animationDelay: c.delay }}
                >
                  <span className="text-[9px] font-bold uppercase leading-none tracking-[0.16em] text-neutral-400 sm:text-[10px]">{c.k}</span>
                  <span className={cx("text-xs font-extrabold leading-none sm:text-sm", c.accent ? "text-red-700" : "text-neutral-950")}>{c.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* dash pagination + pause — Bata style */}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 md:bottom-7 md:left-16 md:translate-x-0">
        {SLIDES.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={cx(
              "h-[3px] rounded-full transition-all duration-300",
              idx === i ? "w-10 bg-neutral-950" : "w-5 bg-neutral-950/25 hover:bg-neutral-950/50"
            )}
          />
        ))}
        <button
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? "Play" : "Pause"}
          className="ml-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-neutral-950 shadow-sm backdrop-blur transition hover:bg-white"
        >
          {paused ? (
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
          )}
        </button>
      </div>
    </section>
  );
}
