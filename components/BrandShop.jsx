"use client";

import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/format";
import { useCatalog } from "@/lib/catalog";
import { useSite } from "@/lib/site";
import { IconArrowRight } from "./Icons";

export default function BrandShop() {
  /* brand list is admin-controlled (audit G-3); product counts come from the live catalog */
  const { brands: BRANDS } = useSite();
  const { products: PRODUCTS } = useCatalog();
  const [slug, setSlug] = useState(BRANDS[0]?.slug);
  const brand = BRANDS.find((b) => b.slug === slug) || BRANDS[0];
  const count = PRODUCTS.filter((p) => p.brand === brand.name).length;
  const sample = PRODUCTS.find((p) => p.brand === brand.name);

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-500">Our Brands</p>
      <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-[28px]">Shop by brand</h2>

      <div className="mt-7 grid gap-6 lg:grid-cols-[300px_1fr]">
        {/* brand list */}
        <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {BRANDS.map((b) => {
            const n = PRODUCTS.filter((p) => p.brand === b.name).length;
            const active = b.slug === slug;
            return (
              <button
                key={b.slug}
                onClick={() => setSlug(b.slug)}
                className={cx(
                  "flex shrink-0 items-center justify-between gap-3 rounded-lg px-4 py-3 text-left transition lg:rounded-none lg:px-4",
                  active ? "bg-neutral-100 lg:bg-transparent" : "hover:bg-neutral-50"
                )}
              >
                <span className={cx("text-[14px] font-bold", active ? "text-neutral-950" : "text-neutral-500")}>{b.name}</span>
                <span className={cx("text-[11px] font-medium", active ? "text-red-700" : "text-neutral-400")}>{n} styles</span>
              </button>
            );
          })}
        </div>

        {/* brand panel */}
        <div className="relative overflow-hidden rounded-2xl bg-[#f6f1ea] px-7 py-10 sm:px-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">{brand.name}</h3>
              <p className="mt-2 text-sm font-medium text-neutral-600">
                {brand.tagline} · <span className="font-semibold text-neutral-900">{count} styles</span>
              </p>
            </div>
            <Link
              href={`/shop?brand=${brand.name}`}
              className="group flex w-fit items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-red-700"
            >
              Shop {brand.name}
              <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          </div>
          {sample && (
            <img
              src={sample.images[0]}
              alt={brand.name}
              loading="lazy"
              className="pointer-events-none absolute -bottom-6 right-4 hidden h-56 w-56 rounded-2xl object-cover shadow-xl sm:block lg:h-64 lg:w-64"
            />
          )}
        </div>
      </div>
    </section>
  );
}
