"use client";

import Link from "next/link";
import ProductCard from "./ProductCard";
import { useCatalog } from "@/lib/catalog";
import { IconArrowRight } from "./Icons";

export function JustLanded() {
  const { products } = useCatalog();
  const items = products.filter((p) => p.badge === "new").slice(0, 10);

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
      <div className="mb-7 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-500">New Arrivals</p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-[28px]">Just Landed</h2>
        </div>
        <Link href="/shop" className="group flex items-center gap-1.5 text-sm font-semibold text-neutral-900 hover:text-red-700">
          Shop all
          <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="hscroll flex gap-5 overflow-x-auto pb-2">
        {items.map((p) => (
          <div key={p.id} className="w-[228px] shrink-0 sm:w-[262px]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function AllProducts() {
  const { products } = useCatalog();

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Full Catalog</p>
          <h2 className="mt-1.5 text-2xl font-extrabold uppercase tracking-tight text-neutral-950 sm:text-[28px]">
            All Products
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            Every style in the store — formal, casual, sports and school shoes for men, women and kids in one place.
          </p>
        </div>
        <span className="rounded-full border border-neutral-200 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500">
          {products.length} styles
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 xl:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <Link
          href="/shop"
          className="group inline-flex items-center gap-2 rounded-full bg-neutral-950 px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700"
        >
          See More Products
          <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
}
