import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "Terms & Conditions",
  description:
    "The terms that govern shopping with JX Shoes — orders, pricing, cash on delivery, 7-day returns and exchange, warranties and EMI eligibility.",
  alternates: { canonical: "/terms" },
};

/* Copy is admin-editable (Pages & Menu → Terms page, D1 key pageTerms);
   the bundled default lives in lib/page-content.js. */
export default function TermsPage() {
  return <StaticPage slug="terms" />;
}
