import AdminApp from "@/components/admin/AdminApp";

export const metadata = {
  title: "Add New Product — J.XSHOES Admin",
  description: "Create and publish a new product.",
  robots: { index: false, follow: false },
};

export default function AdminNewProductPage() {
  return <AdminApp initialSection="new-product" />;
}
