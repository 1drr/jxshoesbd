import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import ProductCard from "@/components/ProductCard";
import { getProduct, getRelated, PRODUCTS } from "@/data/products";

export const dynamicParams = false;

export function generateStaticParams() {
  // pre-render every product page for static hosting (Cloudflare Pages)
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};

  const brand = product.brand || "JX Shoes";
  const raw = typeof product.description === "string" ? product.description.trim() : "";

  let description;
  if (raw) {
    // first sentence, trimmed to ~155 chars on a word boundary
    description = raw.split(/(?<=[.!?])\s+/)[0] || raw;
    if (description.length > 155) {
      description = description.slice(0, 155);
      const lastSpace = description.lastIndexOf(" ");
      if (lastSpace > 0) description = description.slice(0, lastSpace);
      description = `${description.trimEnd()}…`;
    }
    if (!description.toLowerCase().includes(brand.toLowerCase())) {
      description = `${description} — ${brand}.`;
    }
  } else {
    description = `${brand} — available now at JX Shoes.`;
  }

  const og = {
    title: `${product.name} | JX Shoes`,
    description,
    type: "website",
  };
  const image = product.images?.length ? product.images[0] : null;
  if (image) og.images = [image];

  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: og,
    ...(image ? { twitter: { card: "summary_large_image" } } : {}),
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  const related = getRelated(product);

  return (
    <div className="pb-6">
      <ProductDetail product={product} />
      {related.length > 0 && (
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
      )}
    </div>
  );
}
