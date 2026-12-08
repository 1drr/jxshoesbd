/* login/page.jsx is a "use client" component, and Next.js does not allow
   metadata exports from client files — this route's SEO metadata lives here. */
export const metadata = {
  title: "Sign In",
  description: "Sign in to your JX Shoes account to track orders, manage your profile and check out faster.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }) {
  return children;
}
