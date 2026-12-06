"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { tk } from "@/lib/format";
import { discountPct } from "@/data/products";
import { IconHeart } from "./Icons";

function IconBag(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="4.5" y="7" width="15" height="13" rx="2" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
  );
}

export default function ProductCard({ product }) {
  const { addToCart, toggleWish, inWish } = useCart();
  const [hover, setHover] = useState(false);
  const pct = discountPct(product);
  const wished = inWish(product.slug);

  function quickAdd(e) {
    e.preventDefault();
    addToCart({
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      price: product.price,
      image: product.images[0],
      size: product.sizes?.length ? product.sizes[Math.floor(product.sizes.length / 2)] : "",
      color: product.colors?.[0]?.name || "",
      qty: 1,
    });
  }

  return (
    <div
      className="group relative flex flex-col"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <Link
        href={`/product?slug=${product.slug}`}
        className="relative block overflow-hidden rounded-lg bg-neutral-100 transition-colors duration-300 group-hover:bg-neutral-200/80"
      >
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className={`aspect-square w-full object-cover transition duration-300 ${hover && product.images[1] ? "scale-105 opacity-0" : "opacity-100"}`}
        />
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt=""
            loading="lazy"
            className={`absolute inset-0 aspect-square w-full object-cover transition duration-300 ${hover ? "scale-105 opacity-100" : "opacity-0"}`}
          />
        )}

        {/* wishlist — white circle, top right */}
        <button
          onClick={(e) => { e.preventDefault(); toggleWish(product); }}
          aria-label="Add to wishlist"
          className={cx(
            "absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition hover:scale-105",
            wished ? "text-red-600" : "text-neutral-700"
          )}
        >
          <IconHeart filled={wished} className="h-[18px] w-[18px]" />
        </button>

        {/* quick add — white circle, bottom right */}
        <button
          onClick={quickAdd}
          aria-label="Quick add to cart"
          className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-neutral-800 shadow-sm transition hover:scale-105 hover:bg-neutral-950 hover:text-white"
        >
          <IconBag className="h-[18px] w-[18px]" />
        </button>
      </Link>

      {/* badges — left column */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
        {pct > 0 && (
          <span className="rounded bg-red-700 px-2 py-1 text-[10px] font-bold tracking-wide text-white">-{pct}%</span>
        )}
        {product.badge === "new" && (
          <span className="rounded bg-neutral-950 px-2 py-1 text-[10px] font-bold tracking-wide text-white">NEW</span>
        )}
        {product.badge === "best-seller" && (
          <span className="rounded bg-amber-400 px-2 py-1 text-[10px] font-bold tracking-wide text-neutral-950">BEST SELLER</span>
        )}
      </div>

      {/* info — Bata typography */}
      <div className="flex flex-1 flex-col px-0.5 pb-1 pt-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{product.brand}</p>
        <Link
          href={`/product?slug=${product.slug}`}
          className="mt-1 line-clamp-2 text-[13px] font-semibold uppercase leading-snug tracking-wide text-neutral-900 hover:text-red-700"
        >
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[15px] font-bold text-neutral-950">{tk(product.price)}</span>
          {product.oldPrice && (
            <span className="text-[12px] text-neutral-400 line-through">{tk(product.oldPrice)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function cx(...args) {
  return args.filter(Boolean).join(" ");
}
