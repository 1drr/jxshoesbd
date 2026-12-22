"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { tk, cx } from "@/lib/format";
import { discountPct } from "@/data/products";
import { IconHeart, IconStar, IconCart, IconReturn, IconTruck, IconShield } from "./Icons";

/* Live hydration wrapper (2026-12-22). Prerendered /product/<slug> pages carry
   build-time data for crawlers; in the browser the live D1 catalog is the
   truth: edits render as soon as the catalog loads, and a product deleted
   after this build shows a "no longer available" state instead of stale data. */
export default function ProductDetail({ product }) {
  const { products, live, loaded } = useCatalog();

  if (live && loaded) {
    const current = products.find((p) => p.slug === product.slug);
    if (!current) {
      return (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="text-lg font-bold text-neutral-900">This product is no longer available</p>
          <p className="mt-1 text-sm text-neutral-500">It may have been removed from the catalog.</p>
          <Link href="/shop" className="mt-4 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white">Browse shoes</Link>
        </div>
      );
    }
    return <ProductDetailInner key={`${current.id}-${current.slug}`} product={current} />;
  }
  return <ProductDetailInner product={product} />;
}

function ProductDetailInner({ product }) {
  const { addToCart, toggleWish, inWish } = useCart();
  const router = useRouter();
  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(product.colors[0].name);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState("");
  const pct = discountPct(product);
  const wished = inWish(product.slug);

  /* per-variant sizes (audit G-9): when the selected color carries its own
     size set, show exactly those; otherwise fall back to product-level sizes.
     Switching color re-validates the chosen size. */
  const variant = (product.variants || []).find((v) => v.colorName === color);
  const sizes = variant?.sizes?.length ? variant.sizes : product.sizes;
  const sizeAvailable = sizes.includes(size);
  if (size !== null && !sizeAvailable) {
    setSize(null);
  }

  const item = {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    price: product.price,
    image: product.images[0],
    size, color, qty,
  };

  function needSize() {
    setErr("Please select a size first");
    setTimeout(() => setErr(""), 2500);
  }

  function handleAdd() {
    if (!size) return needSize();
    addToCart(item);
  }

  function handleBuyNow() {
    if (!size) return needSize();
    addToCart(item);
    router.push("/checkout");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-4 text-xs text-neutral-500">
        <Link href="/" className="hover:text-red-700">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/shop/${product.category}`} className="capitalize hover:text-red-700">{product.category}</Link>
        <span className="mx-1.5">/</span>
        <span className="text-neutral-800">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* gallery — main image on top, thumbnails below */}
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
            <img src={product.images[imgIdx]} alt={product.name} className="aspect-square w-full object-cover" />
            {pct > 0 && (
              <span className="absolute left-3 top-3 rounded bg-red-700 px-2.5 py-1 text-xs font-bold text-white">
                -{pct}% OFF
              </span>
            )}
          </div>
          <div className="hscroll flex gap-2.5 overflow-x-auto pb-1">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setImgIdx(i)}
                className={cx(
                  "aspect-square w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:w-20",
                  i === imgIdx
                    ? "border-red-700 ring-2 ring-red-100"
                    : "border-neutral-200 hover:border-neutral-400"
                )}
              >
                <img src={img} alt={`${product.name} view ${i + 1}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* info */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">{product.brand}</p>
          <h1 className="mt-1.5 text-2xl font-extrabold uppercase tracking-tight text-neutral-950 sm:text-[28px]">
            {product.name}
          </h1>

          <div className="mt-2 flex items-center gap-2">
            <span className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((i) => (
                <IconStar key={i} filled={i <= Math.round(product.rating)} className="h-4 w-4" />
              ))}
            </span>
            <span className="text-sm font-semibold text-neutral-800">{product.rating}</span>
            <span className="text-sm text-neutral-400">({product.ratingCount} reviews)</span>
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-neutral-900">{tk(product.price)}</span>
            {product.oldPrice && (
              <>
                <span className="text-lg text-neutral-400 line-through">{tk(product.oldPrice)}</span>
                <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">
                  Save {tk(product.oldPrice - product.price)}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-neutral-500">Inclusive of all taxes · Free delivery over Tk 2,000</p>

          {/* colors */}
          <div className="mt-6">
            <p className="mb-2 text-sm font-bold text-neutral-900">
              Color: <span className="font-medium text-neutral-600">{color}</span>
            </p>
            <div className="flex gap-2.5">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setColor(c.name);
                    /* jump the gallery to this color's photos when it has its own */
                    const v = (product.variants || []).find((x) => x.colorName === c.name);
                    if (v?.images?.length) {
                      const at = product.images.findIndex((src) => v.images.includes(src));
                      if (at >= 0) setImgIdx(at);
                    }
                  }}
                  title={c.name}
                  className={cx(
                    "h-10 w-10 rounded-full border-2 transition",
                    color === c.name ? "border-red-700 ring-2 ring-red-200" : "border-neutral-300 hover:border-neutral-500"
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* sizes */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-neutral-900">Select Size (EU)</p>
              <Link href="#" className="text-xs font-semibold text-red-700 hover:underline">Size Guide</Link>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => { setSize(s); setErr(""); }}
                  className={cx(
                    "h-11 min-w-11 rounded-lg border px-3 text-sm font-bold transition",
                    size === s
                      ? "border-red-700 bg-red-700 text-white"
                      : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            {err && <p className="mt-2 text-sm font-semibold text-red-700">{err}</p>}
          </div>

          {/* qty + actions — Bata-style pills */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-neutral-300">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="px-4 py-3 text-lg font-bold text-neutral-600 hover:text-red-700">−</button>
              <span className="w-7 text-center text-sm font-bold">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="px-4 py-3 text-lg font-bold text-neutral-600 hover:text-red-700">+</button>
            </div>
            <button
              onClick={handleAdd}
              className="flex min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-neutral-800"
            >
              <IconCart className="h-4.5 w-4.5" /> Add to Bag
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 rounded-full bg-red-700 px-6 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-red-800"
            >
              Buy Now
            </button>
            <button
              onClick={() => toggleWish(product)}
              aria-label="Wishlist"
              className={cx(
                "rounded-full border p-3.5 transition",
                wished ? "border-red-200 bg-red-50 text-red-600" : "border-neutral-300 text-neutral-500 hover:border-neutral-950 hover:text-neutral-950"
              )}
            >
              <IconHeart filled={wished} className="h-5 w-5" />
            </button>
          </div>

          {/* trust points */}
          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-neutral-100 p-4 text-center">
            {[
              { icon: IconTruck, label: "Fast Delivery" },
              { icon: IconReturn, label: "7-Day Returns" },
              { icon: IconShield, label: "Genuine Product" },
            ].map((t) => (
              <div key={t.label} className="flex flex-col items-center gap-1.5">
                <t.icon className="h-5 w-5 text-neutral-900" />
                <span className="text-[11px] font-semibold text-neutral-700">{t.label}</span>
              </div>
            ))}
          </div>

          {/* description */}
          <div className="mt-6 rounded-2xl bg-neutral-100">
            <div className="border-b border-neutral-200 px-5 py-4 text-[13px] font-bold uppercase tracking-[0.12em] text-neutral-950">
              Product Description
            </div>
            <div className="px-5 py-4">
              <p className="text-sm leading-relaxed text-neutral-600">{product.description}</p>
              <ul className="mt-4 space-y-2">
                {product.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-neutral-700">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-700" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
