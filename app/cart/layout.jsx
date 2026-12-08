/* cart/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Shopping Cart",
  description: "Review the shoes in your JX Shoes cart and continue to checkout — cash on delivery available nationwide.",
  robots: { index: false, follow: true },
};

export default function CartLayout({ children }) {
  return children;
}
