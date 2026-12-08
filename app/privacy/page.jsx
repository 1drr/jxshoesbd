import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How JX Shoes collects, uses and protects your personal information — accounts, orders, cookies and your rights under our privacy policy.",
  alternates: { canonical: "/privacy" },
};

/* Copy is admin-editable (Pages & Menu → Privacy page, D1 key pagePrivacy);
   the bundled default lives in lib/page-content.js. */
export default function PrivacyPage() {
  return <StaticPage slug="privacy" />;
}
