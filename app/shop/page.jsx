import { Suspense } from "react";
import ShopClient from "@/components/ShopClient";

export const metadata = { title: "All Shoes — J.XSHOES" };

export default function ShopPage() {
  return (
    <Suspense>
      <ShopClient title="All Shoes" bn="সব জুতো" />
    </Suspense>
  );
}
