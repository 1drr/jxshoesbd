"use client";

/*
 * SiteProvider — admin-controlled storefront content (audit G-3/G-4/G-5):
 * hero slides, promo ticker messages, brand list and footer contact info.
 * Loads once from the public /api/config endpoint and falls back to the
 * bundled defaults when the API is unavailable (local demo without backend)
 * or a key was never saved. Same pattern as CatalogProvider.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { BRANDS as STATIC_BRANDS } from "@/data/products";

/* mirrors components/Hero.jsx SLIDES — kept in sync as the static fallback */
export const DEFAULT_HERO_SLIDES = [
  /* model-led campaign slides (added 2026-12-08, client request: model ad photography;
     v2 same day — cinematic dark-studio art direction; v3 same day — safe-zone
     composition (head/feet margins) + 2 more slides: women's sneakers + kids,
     client: "মাথা কেটে যাচ্ছে... আরো দুইটা ছবি... মেয়ের ছবিও থাকতে হবে") */
  { id: "campaign-street", image: "/hero/campaign-street-wide.jpg", alt: "Athletic young man striding through dramatic dark studio lighting with red rim light, wearing chunky white and red retro sneakers", accent: "#ec1e24", chip: "Street Style", title: "BUILT FOR\nTHE STREETS", sub: "Bold, comfortable sneakers that keep pace with city life — from morning commutes to late nights.", ctas: [{ label: "Shop Men", href: "/shop/men", primary: true }] },
  /* heels-studio: product-focused replacement for the model-led campaign-heels
     slide (2026-12-22 (d), client's customer complained about the dress photo —
     now no person at all; wide/tall crops show the same sandal) */
  { id: "heels-studio", image: "/hero/heels-studio-wide.jpg", alt: "Elegant tan strappy block-heel sandals on a glossy dark surface under warm terracotta studio lighting", accent: "#f472b6", chip: "Women's Edit", title: "GRACE IN\nEVERY STEP", sub: "Heels and flats that finish every look — effortless from desk to dinner.", ctas: [{ label: "Shop Women", href: "/shop/women", primary: true }] },
  { id: "campaign-formal", image: "/hero/campaign-formal-wide.jpg", alt: "Businessman in a tailored charcoal suit stepping through a spotlight cone wearing polished brown leather oxford shoes", accent: "#38bdf8", chip: "The Formal Line", title: "LEAD FROM\nTHE FRONT", sub: "Hand-finished leather formals for men who dress like they mean it.", ctas: [{ label: "Shop Men", href: "/shop/men", primary: true }] },
  { id: "campaign-women", image: "/hero/campaign-women-wide.jpg", alt: "Young woman in jeans and a cream knit striding through dark studio lighting with a pink rim light, wearing chunky white and pink retro sneakers", accent: "#f472b6", chip: "Women's Sneakers", title: "MOVE IN\nSTYLE", sub: "Lightweight women's sneakers and flats that go from campus to café — all-day comfort, all-day color.", ctas: [{ label: "Shop Women", href: "/shop/women", primary: true }] },
  { id: "campaign-kids", image: "/hero/campaign-kids-wide.jpg", alt: "Joyful kid in a bright yellow t-shirt jumping mid-air in dark studio lighting with a warm amber glow, wearing colorful blue and yellow sneakers", accent: "#fbbf24", chip: "Kids Zone", title: "BORN TO\nPLAY", sub: "Tough, colorful school and play shoes built for non-stop fun — little feet, big energy.", ctas: [{ label: "Shop Kids", href: "/shop/boys", primary: true }] },
  { id: "sneakers", image: "/hero/sneakers-wide.jpg", alt: "White and red chunky retro sneakers floating over a warm terracotta studio backdrop", accent: "#ec1e24", chip: "New Season Drop", title: "EVERY STEP,\nA STATEMENT", sub: "Fresh street-ready sneakers for men & women — up to 40% off select styles.", ctas: [{ label: "Shop Sneakers", href: "/shop", primary: true }, { label: "Today's Deals", href: "/shop?sale=1" }] },
  { id: "heels", image: "/hero/heels-wide.jpg", alt: "Red suede stiletto party heels on a rich rosewood studio backdrop", accent: "#f472b6", chip: "Trending Now", title: "MADE TO\nTURN HEADS", sub: "Party heels and everyday flats, styled for every occasion.", ctas: [{ label: "Shop Women", href: "/shop/women", primary: true }] },
  { id: "formal", image: "/hero/formal-wide.jpg", alt: "Polished dark brown leather oxford shoes on a deep teal studio backdrop", accent: "#38bdf8", chip: "Office Icons", title: "OWN THE\nBOARDROOM", sub: "Polished leather formals built for long days and big meetings.", ctas: [{ label: "Shop Men", href: "/shop/men", primary: true }] },
  { id: "kids", image: "/hero/kids-wide.jpg", alt: "Small blue and yellow kids' sneakers on a fresh green studio backdrop", accent: "#fbbf24", chip: "Back to School", title: "BUILT FOR\nPLAYTIME", sub: "School and play shoes kids actually love to wear.", ctas: [{ label: "Shop Kids", href: "/shop/boys", primary: true }] },
  { id: "sandals", image: "/hero/sandals-wide.jpg", alt: "Beige women's strappy flat sandals on a dusty rose studio backdrop", accent: "#a855f7", chip: "Summer '26", title: "FEEL THE\nBREEZE", sub: "Easy, airy sandals for slow mornings and long evenings.", ctas: [{ label: "Shop Sandals", href: "/shop/women", primary: true }] },
  { id: "running", image: "/hero/running-wide.jpg", alt: "Grey and orange lightweight running shoes on a warm slate studio backdrop", accent: "#f97316", chip: "Performance", title: "RUN FURTHER,\nFASTER", sub: "Lightweight sports shoes with grip that keeps up with you.", ctas: [{ label: "Shop Sports", href: "/shop/men", primary: true }] },
];

export const DEFAULT_PROMOS = [
  "FREE DELIVERY INSIDE DHAKA ON ORDERS OVER TK 2,000",
  "BUY GIFT VOUCHERS ONLINE — REDEEM AT ANY J.X STORE",
  "EID COLLECTION 2026 IS LIVE — UP TO 40% OFF",
];

export const DEFAULT_FOOTER = {
  /* client's real store contact (2026-12-22): Shop #209, Finlay South City,
     Bahaddarhat, Chattogram · 01607118509 — displayed as 01607-118509 */
  hotline: "01607-118509",
  hours: "9am–8pm",
  email: "care@jxshoes.com",
  address: "Shop No #209, 1st Floor\nFinlay South City, Bahaddarhat\nChattogram",
};

/* ── header navigation + mega-menu structure (admin-editable, audit follow-up) ──
   Mirrors the constants that used to live in components/Header.jsx. Items whose
   key stays men/women/kids/brands keep their dropdown mega panel. */
export const DEFAULT_NAV_ITEMS = [
  { key: "sale", label: "Sale", href: "/shop?sale=1", accent: true },
  { key: "men", label: "Men", href: "/shop/men" },
  { key: "women", label: "Women", href: "/shop/women" },
  { key: "kids", label: "Kids", href: "/shop/boys" },
  { key: "brands", label: "Brands", href: "/shop" },
];

/* dropdown column link lists per category group */
export const DEFAULT_MENU_SUBCATS = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals", "Loafers"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes"],
  boys: ["Sneakers", "Casual Shoes", "Sports Shoes", "School Shoes"],
  girls: ["Sandals", "School Shoes", "Sneakers"],
  babies: ["Booties", "Soft-sole Shoes", "First Walkers"],
};

export const DEFAULT_MENU_COLORS = ["Black", "White", "Brown", "Blue", "Red", "Pink", "Grey", "Green", "Beige"];

/* footer link columns (mirrors the previous hardcoded Footer COLS) */
export const DEFAULT_FOOTER_COLS = [
  {
    title: "About",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/about" },
      { label: "J.XSHOES Club", href: "/register" },
      { label: "Store Locator", href: "/about" },
      { label: "Newsroom", href: "/about" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Payment Options", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "EMI Policy", href: "/terms" },
      { label: "Delivery Information", href: "/terms" },
    ],
  },
  {
    title: "Customer Service",
    links: [
      { label: "FAQs", href: "/about" },
      { label: "Track Your Order", href: "/account" },
      { label: "Returns & Exchange", href: "/terms" },
      { label: "Warranty Claim", href: "/terms" },
      { label: "Contact Us", href: "/about" },
    ],
  },
];

const fallback = {
  brands: STATIC_BRANDS,
  heroSlides: DEFAULT_HERO_SLIDES,
  promos: DEFAULT_PROMOS,
  footer: DEFAULT_FOOTER,
  navItems: DEFAULT_NAV_ITEMS,
  menuSubcats: DEFAULT_MENU_SUBCATS,
  menuColors: DEFAULT_MENU_COLORS,
  footerCols: DEFAULT_FOOTER_COLS,
  live: false,
  loaded: false,
};

const SiteContext = createContext(fallback);

export function SiteProvider({ children }) {
  const [state, setState] = useState(fallback);

  useEffect(() => {
    let alive = true;
    fetch("/api/config", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d?.ok) return;
        setState({
          brands: Array.isArray(d.brands) && d.brands.length ? d.brands : STATIC_BRANDS,
          heroSlides: Array.isArray(d.heroSlides) && d.heroSlides.length ? d.heroSlides : DEFAULT_HERO_SLIDES,
          promos: Array.isArray(d.promos) && d.promos.length ? d.promos : DEFAULT_PROMOS,
          footer: d.footer && d.footer.hotline ? d.footer : DEFAULT_FOOTER,
          navItems: Array.isArray(d.navItems) && d.navItems.length ? d.navItems : DEFAULT_NAV_ITEMS,
          menuSubcats: d.menuSubcats && typeof d.menuSubcats === "object" && !Array.isArray(d.menuSubcats) ? d.menuSubcats : DEFAULT_MENU_SUBCATS,
          menuColors: Array.isArray(d.menuColors) && d.menuColors.length ? d.menuColors : DEFAULT_MENU_COLORS,
          footerCols: Array.isArray(d.footerCols) && d.footerCols.length ? d.footerCols : DEFAULT_FOOTER_COLS,
          live: true,
          loaded: true,
        });
      })
      .catch(() => { /* keep static fallback */ });
    return () => { alive = false; };
  }, []);

  return <SiteContext.Provider value={state}>{children}</SiteContext.Provider>;
}

export function useSite() {
  return useContext(SiteContext);
}
