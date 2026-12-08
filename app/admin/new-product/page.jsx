import AdminApp from "@/components/admin/AdminApp";

export const metadata = {
  title: { absolute: "Add New Product | JX Shoes Admin" },
  description: "Create and publish a new product.",
  robots: { index: false, follow: false },
};

export default function AdminNewProductPage() {
  return <AdminApp initialSection="new-product" />;
}
