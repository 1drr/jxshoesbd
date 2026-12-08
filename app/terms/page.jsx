import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "Terms & Conditions — J.XSHOES",
  description:
    "Terms and conditions for using jxshoesbd.com — orders, payments, delivery, returns, warranty and acceptable use.",
};

/* Copy is admin-editable (Pages & Menu → Terms page, D1 key pageTerms);
   the bundled default lives in lib/page-content.js. */
export default function TermsPage() {
  return <StaticPage slug="terms" />;
}
