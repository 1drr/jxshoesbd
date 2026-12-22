"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import ProductCard from "./ProductCard";
import { CardSkeleton } from "./HomeSections";
import { cx } from "@/lib/format";
import { useCatalog } from "@/lib/catalog";
import { IconArrowRight } from "./Icons";

const TABS = [
  { id: "best", label: "Best Sellers" },
  { id: "featured", label: "Featured" },
  { id: "sale", label: "On Sale" },
];

export default function ProductCarousel() {
  const [tab, setTab] = useState("best");
  const scroller = useRef(null);
  const { products: all, loaded } = useCatalog();

  /* every tab empty (live catalog has no badges/ratings/discounts yet) → hide */
  const products = (() => {
    if (tab === "best") return all.filter((p) => p.badge === "best-seller");
    if (tab === "featured") return all.filter((p) => p.rating >= 4.5).slice(0, 10);
    return all.filter((p) => p.oldPrice);
  })();
  if (loaded && all.length === 0) return null;

  function scrollBy(dir) {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex items-end gap-4 sm:gap-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                "relative pb-1.5 text-base font-bold tracking-tight transition sm:text-lg lg:text-[22px]",
                tab === t.id ? "text-neutral-950" : "text-neutral-400 hover:text-neutral-600"
              )}
            >
              {t.label}
              <span
                className={cx(
                  "absolute inset-x-0 bottom-0 h-[2px] origin-center rounded-full bg-red-700 transition-transform duration-300",
                  tab === t.id ? "scale-x-100" : "scale-x-0"
                )}
              />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/shop" className="group mr-2 hidden items-center gap-1.5 text-sm font-semibold text-neutral-900 hover:text-red-700 sm:flex">
            Shop all
            <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
          <button
            onClick={() => scrollBy(-1)}
            aria-label="Scroll left"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
          >
            <IconArrowRight className="h-4 w-4 rotate-180" />
          </button>
          <button
            onClick={() => scrollBy(1)}
            aria-label="Scroll right"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
          >
            <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={scroller} className="hscroll mt-6 flex gap-5 overflow-x-auto pb-2">
        {!loaded
          ? Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="w-[228px] shrink-0 sm:w-[262px]"><CardSkeleton /></div>
            ))
          : products.map((p) => (
              <div key={p.id} className="w-[228px] shrink-0 sm:w-[262px]">
                <ProductCard product={p} />
              </div>
            ))}
      </div>
    </section>
  );
}
