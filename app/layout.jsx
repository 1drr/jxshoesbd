import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { CatalogProvider } from "@/lib/catalog";
import { AuthProvider } from "@/lib/auth";
import { SiteProvider } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

/* Site title: "JX Shoes" (client request). Child pages inherit the "%s | JX Shoes"
   template; pages without a title (home) get the default. Canonical domain is the
   live custom domain jxshoesbd.com (new Cloudflare account, see docs/deployment.md);
   keep it in sync with functions/sitemap.xml.js and public/robots.txt. */
export const metadata = {
  metadataBase: new URL("https://jxshoesbd.com"),
  title: {
    default: "JX Shoes",
    template: "%s | JX Shoes",
  },
  description:
    "JX Shoes — quality footwear for men, women and kids in Bangladesh. Sneakers, formal shoes, heels and school shoes with cash on delivery nationwide and free Dhaka delivery over Tk 2,000.",
  applicationName: "JX Shoes",
  openGraph: {
    type: "website",
    siteName: "JX Shoes",
    locale: "en_US",
    url: "/",
    images: [
      {
        url: "/og/jxshoes-og.jpg",
        width: 1200,
        height: 630,
        alt: "JX Shoes — Every step, a statement. Men, women and kids footwear with COD nationwide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
  },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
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
        {/* fonts are self-hosted (public/fonts/) — see scripts/selfhost-fonts.mjs.
            No runtime dependency on fonts.googleapis.com; latin subset, display:swap. */}
        <link href="/fonts/fonts.css" rel="stylesheet" />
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
