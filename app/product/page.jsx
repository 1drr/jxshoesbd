"use client";

/*
 * Client-side product detail page — supports every product in the live
 * catalog, including ones created in the admin panel after the last build.
 * Static prerendered pages under /product/[slug] remain for SEO.
 */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCatalog } from "@/lib/catalog";
import ProductDetail from "@/components/ProductDetail";
import Link from "next/link";

function DetailInner() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const { products, loaded } = useCatalog();
  const product = products.find((p) => p.slug === slug);

  if (!slug) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-lg font-bold text-neutral-900">Product not specified</p>
        <Link href="/shop" className="mt-4 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white">Browse shoes</Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        {!loaded ? (
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-red-700" />
        ) : (
          <>
            <p className="text-lg font-bold text-neutral-900">Product not found</p>
            <p className="mt-1 text-sm text-neutral-500">It may have been removed from the catalog.</p>
            <Link href="/shop" className="mt-4 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white">Browse shoes</Link>
          </>
        )}
      </div>
    );
  }

  return <ProductDetail product={product} />;
}

export default function ProductQueryPage() {
  return (
    <Suspense>
      <DetailInner />
    </Suspense>
  );
}
