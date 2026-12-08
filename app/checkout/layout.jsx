/* checkout/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Checkout",
  description: "Complete your JX Shoes order — cash on delivery nationwide, free delivery in Dhaka over Tk 2,000.",
  robots: { index: false, follow: true },
};

export default function CheckoutLayout({ children }) {
  return children;
}
