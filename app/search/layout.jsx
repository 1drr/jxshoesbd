/* search/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Search",
  description: "Search shoes at JX Shoes by name, brand, category or color.",
  robots: { index: false, follow: true },
};

export default function SearchLayout({ children }) {
  return children;
}
