import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import RelatedProducts from "@/components/RelatedProducts";
import { getProduct, PRODUCTS } from "@/data/products";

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

  return (
    <div className="pb-6">
      <ProductDetail product={product} />
      {/* rendered from the live catalog — never recommends deleted products */}
      <RelatedProducts slug={product.slug} category={product.category} subcategory={product.subcategory} />
    </div>
  );
}
