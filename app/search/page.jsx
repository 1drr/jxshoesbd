"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useCatalog } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";

function SearchInner() {
  const params = useSearchParams();
  const { products: PRODUCTS } = useCatalog();
  const q = (params.get("q") || "").toLowerCase().trim();

  const results = useMemo(() => {
    if (!q) return [];
    return PRODUCTS.filter((p) =>
      [p.name, p.brand, p.category, p.subcategory, ...(p.colors || []).map((c) => c.name)]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [PRODUCTS, q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900">
        Search Results for <span className="text-red-700">“{q}”</span>
      </h1>
      <p className="mt-1 text-sm text-neutral-500">{results.length} styles found</p>

      {results.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-neutral-300 bg-white p-14 text-center">
          <p className="text-lg font-bold text-neutral-900">No shoes found for “{q}”</p>
          <p className="mt-1.5 text-sm text-neutral-500">
            Try “sneaker”, “sandal”, “formal”, “school” or a brand like “StepMax”.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
