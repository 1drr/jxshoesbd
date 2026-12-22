"use client";

import { useCatalog } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";

/* "You May Also Like" rendered from the LIVE catalog (2026-12-22). The old
   server-rendered version was baked into each prerendered page at build time,
   so products deleted in the admin panel kept appearing under it forever.
   Suggestion order: same category + subcategory, then same category, then the
   rest of the catalog — mirrors the old getRelated() behaviour. */
export default function RelatedProducts({ slug, category, subcategory }) {
  const { products, loaded } = useCatalog();
  if (!loaded) return null;

  const rest = products.filter((p) => p.slug !== slug);
  const sameSub = rest.filter((p) => p.category === category && p.subcategory === subcategory);
  const sameCat = rest.filter((p) => p.category === category && p.subcategory !== subcategory);
  const others = rest.filter((p) => p.category !== category);
  const related = [...sameSub, ...sameCat, ...others].slice(0, 4);

  if (related.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-8">
      <h2 className="mb-5 text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">
        You May Also Like
      </h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {related.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
