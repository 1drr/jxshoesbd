import StaticPage from "@/components/StaticPage";

export const metadata = {
  title: "About Us",
  description:
    "Learn the story of JX Shoes — quality footwear for men, women and kids in Bangladesh. Our brands, our promise and how to reach us.",
  alternates: { canonical: "/about" },
};

/* Copy is admin-editable (Pages & Menu → About page, D1 key pageAbout);
   the bundled default lives in lib/page-content.js. */
export default function AboutPage() {
  return <StaticPage slug="about" />;
}
