import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "Privacy Policy — J.XSHOES",
  description:
    "How J.XSHOES collects, uses and protects your personal information when you shop at jxshoesbd.com.",
};

/* Copy is admin-editable (Pages & Menu → Privacy page, D1 key pagePrivacy);
   the bundled default lives in lib/page-content.js. */
export default function PrivacyPage() {
  return <StaticPage slug="privacy" />;
}
