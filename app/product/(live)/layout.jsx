/* product/page.jsx is a "use client" fallback for live-D1 products, and
   Next.js does not allow metadata exports from client files — this route's
   SEO metadata lives here. noindex avoids duplicate content with the
   prerendered /product/<slug> pages. */
export const metadata = {
  title: "Product Details",
  description: "View product details at JX Shoes.",
  robots: { index: false, follow: true },
};

export default function ProductLayout({ children }) {
  return children;
}
