import { Suspense } from "react";
import ShopClient from "@/components/ShopClient";

export const metadata = {
  title: "All Shoes",
  description:
    "Browse the full JX Shoes catalog — sneakers, formal shoes, sandals, heels and school shoes for men, women and kids. Filter by brand, color, price and sale.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <Suspense>
      <ShopClient title="All Shoes" />
    </Suspense>
  );
}
