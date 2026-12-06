import Link from "next/link";
import { cx } from "@/lib/format";
import { IconArrowRight } from "./Icons";

/*
 * Hero — real photos of models' feet wearing different shoe types,
 * presented as a colorful card collage (desktop grid / mobile swipe scroller).
 */

const CARDS = {
  sneakers: { img: "/hero/sneakers.jpg", label: "Sneakers & Casuals", sub: "Street-ready picks", href: "/shop", tone: "#ea580c" },
  heels: { img: "/hero/heels.jpg", label: "Women's Heels", sub: "New season drops", href: "/shop/women", tone: "#e11d48" },
  formal: { img: "/hero/formal.jpg", label: "Men's Formals", sub: "Office classics", href: "/shop/men", tone: "#1d4ed8" },
  kids: { img: "/hero/kids.jpg", label: "Kids' Picks", sub: "School & play", href: "/shop/boys", tone: "#059669" },
  sandals: { img: "/hero/sandals.jpg", label: "Summer Sandals", sub: "Feel the breeze", href: "/shop/women", tone: "#7c3aed" },
  running: { img: "/hero/running.jpg", label: "Running & Sports", sub: "Move faster", href: "/shop/men", tone: "#0f766e" },
};

const STATS = [
  { v: "500+", l: "Styles" },
  { v: "32", l: "Outlets" },
  { v: "4.8★", l: "Avg. rating" },
];

function CardLabel({ card, big = false }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pt-10 sm:p-5 sm:pt-12">
      <p className={cx("font-extrabold uppercase leading-tight tracking-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.55)]", big ? "text-xl sm:text-2xl" : "text-sm sm:text-base")}>
        {card.label}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: card.tone }} />
        {card.sub}
      </p>
    </div>
  );
}

function Card({ card, className, big = false, eager = false, delay = "0s" }) {
  return (
    <Link
      href={card.href}
      aria-label={`Shop ${card.label}`}
      style={{ animationDelay: delay }}
      className={cx(
        "animate-fade-up group relative block overflow-hidden rounded-2xl bg-neutral-200 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.45)] ring-1 ring-black/10 transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_56px_-24px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      <img
        src={card.img}
        alt={`Model wearing ${card.label.toLowerCase()}`}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]"
      />
      <CardLabel card={card} big={big} />
      <span className="absolute bottom-4 right-4 z-10 flex h-8 w-8 translate-y-2 items-center justify-center rounded-full bg-white text-neutral-950 opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <IconArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#f6f1ea]">
      {/* soft accent blob */}
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#ea580c] opacity-[0.10] blur-3xl" />
      <div className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-[#e11d48] opacity-[0.08] blur-3xl" />

      <div className="relative mx-auto max-w-[1400px] pb-12 pt-8 sm:pt-10 md:pb-16 md:pt-14">
        <div className="grid items-center gap-8 px-4 sm:px-6 md:grid-cols-[1.02fr_1fr] md:gap-6 lg:gap-10 lg:px-10">
          {/* ── copy ── */}
          <div className="animate-fade-up order-2 flex flex-col items-start gap-4 md:order-1 md:gap-5 md:py-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700 sm:text-xs">
              Eid Collection 2026 · New Season
            </p>
            <h1 className="whitespace-pre-line text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-neutral-950 sm:text-5xl lg:text-[56px]">
              {"Make Every\nStep Iconic"}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
              Real styles on real feet — sneakers, boardroom formals, party heels and
              school shoes for men, women &amp; kids. Up to 40% off on select styles.
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="group flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-red-700"
              >
                Shop New Arrivals
                <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/shop?sale=1"
                className="rounded-full border border-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-neutral-950 transition hover:bg-neutral-950 hover:text-white"
              >
                Today's Deals
              </Link>
            </div>
            <p className="mt-1 inline-flex items-center gap-2 rounded-full border border-neutral-950/10 bg-white/70 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-red-700 shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
              Free delivery in Dhaka · 7-day easy returns
            </p>

            {/* trust stats */}
            <div className="mt-2 flex divide-x divide-neutral-950/10">
              {STATS.map((s, i) => (
                <div key={s.l} className={cx("pr-4 sm:pr-6", i > 0 && "pl-4 sm:pl-6", i === STATS.length - 1 && "pr-0")}>
                  <p className="text-xl font-extrabold tracking-tight text-neutral-950 sm:text-2xl">{s.v}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500 sm:tracking-[0.14em]">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── colorful photo-card collage ── */}
          <div className="relative order-1 md:order-2">
            {/* desktop grid */}
            <div className="hidden md:grid md:h-[520px] md:grid-cols-[1.18fr_1fr] md:grid-rows-[1fr_1fr_auto] md:gap-3 lg:h-[540px] lg:gap-4">
              <Card card={CARDS.sneakers} big eager delay="0.05s" className="md:row-span-2" />
              <Card card={CARDS.heels} delay="0.12s" />
              <Card card={CARDS.formal} delay="0.18s" />
              <div className="md:col-span-2 md:grid md:h-[92px] md:grid-cols-3 md:gap-3 lg:gap-4">
                <Card card={CARDS.kids} delay="0.24s" />
                <Card card={CARDS.sandals} delay="0.28s" />
                <Card card={CARDS.running} delay="0.32s" />
              </div>
            </div>

            {/* mobile swipe scroller */}
            <div className="md:hidden">
              <p className="mb-2 flex items-center justify-between px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                Swipe to explore
                <IconArrowRight className="h-3.5 w-3.5" />
              </p>
              <div className="hscroll -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
                {Object.values(CARDS).map((card, idx) => (
                  <Card
                    key={card.label}
                    card={card}
                    eager={idx === 0}
                    delay={`${0.05 + idx * 0.06}s`}
                    className="h-60 w-[176px] shrink-0 snap-start sm:w-[220px] sm:h-72"
                  />
                ))}
              </div>
            </div>

            {/* floating info chip (desktop) */}
            <div className="animate-float absolute -top-4 right-4 z-20 hidden items-center gap-2 rounded-2xl border border-neutral-950/5 bg-white/95 px-4 py-2.5 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.28)] backdrop-blur md:flex">
              <span className="text-[9px] font-bold uppercase leading-none tracking-[0.16em] text-neutral-400">This Eid</span>
              <span className="text-sm font-extrabold leading-none text-red-700">-40% OFF</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
