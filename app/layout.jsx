import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { CatalogProvider } from "@/lib/catalog";
import { AuthProvider } from "@/lib/auth";
import { SiteProvider } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata = {
  title: "J.XSHOES — Shoes for Everyone | Men, Women & Kids",
  description:
    "Demo e-commerce store for footwear — men's, women's, boys' & girls' shoes. Sample products for client presentation.",
  icons: { icon: "/favicon.png" },
};

/* viewport-fit=cover exposes safe-area insets for notched phones; the hero
   uses env(safe-area-inset-bottom) so carousel controls clear the home bar */
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen">
        <AuthProvider>
          <CartProvider>
            <SiteProvider>
              <CatalogProvider>
                <Header />
                <main className="min-h-[60vh]">{children}</main>
                <Footer />
              </CatalogProvider>
            </SiteProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
