"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useCatalog } from "@/lib/catalog";
import { tk } from "@/lib/format";
import ProductCard from "@/components/ProductCard";
import { IconArrowRight } from "@/components/Icons";

export default function WishlistPage() {
  const { wish, ready } = useCart();
  const { products: PRODUCTS } = useCatalog();

  if (!ready) return null;

  const fullProducts = wish
    .map((w) => PRODUCTS.find((p) => p.slug === w.slug))
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
        My Wishlist <span className="text-base font-semibold text-neutral-400">({wish.length} items)</span>
      </h1>

      {fullProducts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-neutral-300 bg-white p-14 text-center">
          <p className="text-lg font-bold text-neutral-900">Your wishlist is empty</p>
          <p className="mt-1.5 text-sm text-neutral-500">Tap the heart on any product to save it here.</p>
          <Link href="/shop" className="mt-5 inline-flex items-center gap-2 rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800">
            Browse Shoes <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {fullProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
