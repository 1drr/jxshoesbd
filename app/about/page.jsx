import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "About Us — J.XSHOES | Shoes for Everyone",
  description:
    "Learn about J.XSHOES — a Dhaka-based footwear retailer offering formal, casual, sports and school shoes for men, women and kids.",
};

/* Copy is admin-editable (Pages & Menu → About page, D1 key pageAbout);
   the bundled default lives in lib/page-content.js. */
export default function AboutPage() {
  return <StaticPage slug="about" />;
}
