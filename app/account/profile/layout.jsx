/* profile/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: { absolute: "My Profile | JX Shoes" },
  description: "Manage your JX Shoes profile — name, contact details and addresses.",
  robots: { index: false, follow: false },
};

export default function ProfileLayout({ children }) {
  return children;
}
