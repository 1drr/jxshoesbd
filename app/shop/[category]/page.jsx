import { Suspense } from "react";
import { notFound } from "next/navigation";
import ShopClient from "@/components/ShopClient";
import { CATEGORY_META } from "@/data/products";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CATEGORY_META).map((slug) => ({ category: slug }));
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  if (!meta) return {};

  const focus = category === "boys" || category === "girls"
    ? "school and play shoes"
    : category === "babies"
    ? "soft-sole booties and first walkers"
    : "formal, casual and sports shoes";
  /* possessive: Men's / Women's but Girls' / Boys' / Babies' (plural ends in s) */
  const possessive = meta.name.endsWith("s") ? `${meta.name}'` : `${meta.name}'s`;

  return {
    title: `${possessive} Shoes`,
    description: `Shop ${possessive.toLowerCase()} shoes at JX Shoes — ${focus} in every size, with cash on delivery nationwide and free Dhaka delivery over Tk 2,000.`,
    alternates: { canonical: `/shop/${category}` },
  };
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  if (!meta) notFound();

  /* possessive for the visible heading too (H1 used to read "Boys's Shoes") */
  const possessive = meta.name.endsWith("s") ? `${meta.name}'` : `${meta.name}'s`;
  return (
    <Suspense>
      <ShopClient categorySlug={category} title={`${possessive} Shoes`} />
    </Suspense>
  );
}
