import { Suspense } from "react";
import { notFound } from "next/navigation";
import ShopClient from "@/components/ShopClient";
import { CATEGORY_META } from "@/data/products";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CATEGORY_META).map((slug) => ({ category: slug }));
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const meta = CATEGORY_META[category];
  if (!meta) notFound();

  return (
    <Suspense>
      <ShopClient categorySlug={category} title={`${meta.name}'s Shoes`} bn={meta.bn} />
    </Suspense>
  );
}
