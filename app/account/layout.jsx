/* Server route layout for /account: provides the route's SEO metadata
   (metadata exports are not allowed in "use client" files) and renders the
   client-side account shell (sidebar, auth gate) from AccountShell.jsx. */
import AccountShell from "./AccountShell";

export const metadata = {
  title: "My Account",
  description: "Your JX Shoes account — orders, profile and saved details.",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }) {
  return <AccountShell>{children}</AccountShell>;
}
