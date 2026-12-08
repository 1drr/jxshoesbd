/* register/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Create Account",
  description:
    "Join J.X Club — create your free JX Shoes account to earn points on every order, get member offers and check out faster.",
  alternates: { canonical: "/register" },
};

export default function RegisterLayout({ children }) {
  return children;
}
