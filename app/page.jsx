import Link from "next/link";
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import ProductCarousel from "@/components/ProductCarousel";
import { PRODUCTS, CATEGORIES } from "@/data/products";
import { IconArrowRight } from "@/components/Icons";

function SectionHead({ kicker, title, href, linkLabel = "View All" }) {
  return (
    <div className="mb-7 flex items-end justify-between">
      <div>
        {kicker && <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-500">{kicker}</p>}
        <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-[28px]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group flex items-center gap-1.5 text-sm font-semibold text-neutral-900 hover:text-red-700">
          {linkLabel}
          <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

const VOUCHERS = [
  { amount: "1,000", tone: "#111111", text: "#fff" },
  { amount: "5,000", tone: "#ec1e24", text: "#fff" },
  { amount: "10,000", tone: "#1e293b", text: "#fff" },
];

/* quick links per category (matches /shop/[category] filters) */
const CAT_SUBS = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes"],
  boys: ["School Shoes", "Sneakers", "Casual Shoes", "Sports Shoes"],
  girls: ["School Shoes", "Sandals", "Sneakers"],
};

export default function HomePage() {
  return (
    <div className="pb-6">
      <HeroSlider />

      {/* ── shop by category — corporate catalog cards ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Find Your Fit</p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-[28px]">
              Shop by Category
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              From boardroom formals to weekend sneakers — one curated range for men, women and kids of every age.
            </p>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700"
          >
            Shop All Styles
            <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <div
              key={c.slug}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_24px_48px_-20px_rgba(0,0,0,0.3)]"
            >
              {/* whole-card link */}
              <Link href={`/shop/${c.slug}`} className="absolute inset-0 z-10" aria-label={`Shop ${c.name}'s shoes`} />

              {/* image tile — title overlaid on gradient */}
              <div className="relative overflow-hidden">
                <img
                  src={c.img}
                  alt={c.name}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.06] sm:aspect-[4/3]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/5" />

                <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-white/15 text-white backdrop-blur transition duration-300 group-hover:border-red-700 group-hover:bg-red-700 sm:right-4 sm:top-4 sm:h-9 sm:w-9">
                  <IconArrowRight className="h-4 w-4 -rotate-45" />
                </span>

                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
                  <h3 className="text-[15px] font-extrabold uppercase leading-tight tracking-tight text-white sm:text-[17px]">{c.name}</h3>
                </div>
              </div>

              {/* sub-links (tablet & up) */}
              <div className="relative z-20 hidden flex-wrap gap-x-3 gap-y-1.5 border-t border-neutral-100 px-5 py-3.5 sm:flex">
                {CAT_SUBS[c.slug].map((s) => (
                  <Link
                    key={s}
                    href={`/shop/${c.slug}?sub=${encodeURIComponent(s)}`}
                    className="text-[11.5px] font-semibold text-neutral-500 transition hover:text-red-700"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── voucher promo banner (Bata-style) ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#fdf1f0] via-[#fce9e8] to-[#f9dddc]">
          <div className="grid items-center gap-8 px-7 py-10 sm:px-12 md:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">J.XSHOES Gift Voucher</p>
              <h3 className="mt-3 text-4xl font-extrabold uppercase leading-[1.02] tracking-tight text-neutral-950 sm:text-5xl">
                Flat
                <span className="text-red-700"> 25%</span>
                <br />
                Off
              </h3>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-600">
                Buy vouchers online from J.XSHOES.COM &amp; redeem at any J.X store nationwide.
              </p>
              <Link
                href="/shop?sale=1"
                className="group mt-5 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-red-700"
              >
                Buy Vouchers
                <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="relative flex justify-center gap-4">
              {/* voucher cards */}
              {VOUCHERS.map((v, idx) => (
                <div
                  key={v.amount}
                  className="relative flex h-44 w-36 rotate-0 flex-col justify-between rounded-2xl p-4 shadow-xl transition duration-300 hover:-translate-y-2 sm:h-52 sm:w-40"
                  style={{ backgroundColor: v.tone, color: v.text, transform: `translateY(${idx === 1 ? "-12px" : "0"})` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] opacity-80">J.XSHOES</span>
                    <span className="h-4 w-4 rounded-full bg-white/90" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest opacity-70">Gift Voucher</p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight">Tk {v.amount}</p>
                    <div className="mt-2.5 border-t border-dashed border-white/30 pt-2 text-[9px] uppercase tracking-wider opacity-70">
                      Redeemable at any J.X store
                    </div>
                  </div>
                </div>
              ))}
              <p className="absolute -top-1 right-2 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-900 shadow-sm">
                EMI available · Min. Tk 5,000
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── tabs carousel: Best Sellers / Featured / On Sale ── */}
      <ProductCarousel />

      {/* ── just landed ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <SectionHead kicker="New Arrivals" title="Just Landed" href="/shop" linkLabel="Shop all" />
        <div className="hscroll flex gap-5 overflow-x-auto pb-2">
          {PRODUCTS.filter((p) => p.badge === "new").slice(0, 10).map((p) => (
            <div key={p.id} className="w-[228px] shrink-0 sm:w-[262px]">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </section>

      {/* ── all products — full catalog grid ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Full Catalog</p>
            <h2 className="mt-1.5 text-2xl font-extrabold uppercase tracking-tight text-neutral-950 sm:text-[28px]">
              All Products
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">
              Every style in the store — formal, casual, sports and school shoes for men, women and kids in one place.
            </p>
          </div>
          <span className="rounded-full border border-neutral-200 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500">
            {PRODUCTS.length} styles
          </span>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 xl:grid-cols-5">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 rounded-full bg-neutral-950 px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700"
          >
            See More Products
            <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
