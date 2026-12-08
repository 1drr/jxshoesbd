/* wishlist/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Wishlist",
  description: "Shoes you saved for later at JX Shoes — move them to your cart whenever you are ready.",
  robots: { index: false, follow: true },
};

export default function WishlistLayout({ children }) {
  return children;
}
