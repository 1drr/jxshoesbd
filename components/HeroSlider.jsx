"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { IconArrowRight } from "./Icons";

const SLIDES = [
  {
    kicker: "Eid Collection 2026",
    title: "Make Your\nEvery Step Count",
    sub: "Fresh drops for men, women & kids — up to 40% off on select styles",
    cta: "Shop New Arrivals",
    href: "/shop",
    bg: "#f6f1ea",
    img: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/f82bad9b7d37.jpg",
    tag: "UP TO 40% OFF",
  },
  {
    kicker: "School Season",
    title: "Built To Survive\nThe Whole Year",
    sub: "RegalStep school classics with full-year sole warranty from Tk 1,099",
    cta: "Shop School Shoes",
    href: "/shop/boys",
    bg: "#edf0f3",
    img: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/532e3194ee23.jpg",
    tag: "FROM TK 1,099",
  },
  {
    kicker: "For Her",
    title: "Elegance In\nEvery Step",
    sub: "Velora heels, flats & sandals — comfort-first designs she'll love",
    cta: "Shop Women",
    href: "/shop/women",
    bg: "#f7eef0",
    img: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/629a6bca5ae7.jpg",
    tag: "NEW SEASON",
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

  return (
    <section className="relative overflow-hidden" style={{ background: s.bg }}>
      <div key={i} className="animate-fade-in">
        <div className="mx-auto grid max-w-[1400px] items-center gap-0 md:grid-cols-2">
          {/* copy */}
          <div
            className="animate-fade-up order-2 flex flex-col items-start gap-4 px-6 pb-10 pt-2 sm:px-10 md:order-1 md:gap-5 md:py-16 lg:px-16"
          >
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
            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-red-700">{s.tag}</p>
          </div>

          {/* image card — top on mobile, right on desktop */}
          <div className="order-1 px-4 pb-3 pt-4 sm:px-10 sm:pt-6 md:order-2 md:py-10 md:pl-0 md:pr-10 lg:pr-14">
            <div className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.25)]">
              <img
                key={s.img}
                src={s.img}
                alt={s.kicker}
                className="animate-fade-in h-44 w-full object-cover object-center sm:h-60 md:h-[420px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* dash pagination + pause — Bata style */}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 md:bottom-8 md:left-16 md:translate-x-0">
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
