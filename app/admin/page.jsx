import AdminApp from "@/components/admin/AdminApp";

export const metadata = {
  title: { absolute: "Admin Panel | JX Shoes" },
  description: "Private store management area.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
