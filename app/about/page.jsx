import Link from "next/link";
import { IconArrowRight } from "@/components/Icons";

export const metadata = {
  title: "About Us — J.XSHOES | Shoes for Everyone",
  description:
    "Learn about J.XSHOES — a Dhaka-based footwear retailer offering formal, casual, sports and school shoes for men, women and kids.",
};

const STATS = [
  { value: "12+", label: "Stores nationwide" },
  { value: "250+", label: "Styles in catalog" },
  { value: "64", label: "Districts we deliver to" },
  { value: "1M+", label: "Happy customers" },
];

const VALUES = [
  {
    title: "Genuine Product Guarantee",
    body: "Every pair we sell is 100% genuine and passes a multi-point quality check before it reaches our shelves or your doorstep.",
  },
  {
    title: "Comfort First",
    body: "From memory-foam insoles to anti-slip TPR soles, we pick materials that keep you comfortable through long working days and long weekends alike.",
  },
  {
    title: "Fair Everyday Pricing",
    body: "No inflated tags and fake discounts. Our everyday prices are honest, with seasonal sales and club member prices on top.",
  },
  {
    title: "Service You Can Reach",
    body: "Real people on the phone from 9am to 8pm, seven days a week — plus 7-day easy returns on unworn pairs at any J.X store.",
  },
];

const MILESTONES = [
  { year: "2014", text: "J.XSHOES opens its first outlet in Dhanmondi, Dhaka with a small range of formal shoes." },
  { year: "2017", text: "Kids' and school shoe lines launch ahead of the new academic year — quickly becoming a parent favourite." },
  { year: "2020", text: "jxshoesbd.com goes live, bringing home delivery to all 64 districts of Bangladesh." },
  { year: "2024", text: "The J.X Club loyalty programme launches, rewarding points on every purchase." },
  { year: "2026", text: "12 stores, 250+ styles and a growing community of customers who walk comfortably every day." },
];

export default function AboutPage() {
  return (
    <div className="pb-6">
      {/* ── page hero ── */}
      <section className="border-b border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Who we are</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            Shoes for everyone, made to be worn every day
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-neutral-600">
            J.XSHOES is a Dhaka-based footwear retailer built on a simple idea: a good pair of shoes should
            carry you through the office, the campus and the playground — without costing a fortune. From
            boardroom formals to weekend sneakers, we design and curate styles for men, women and kids of
            every age.
          </p>
        </div>
      </section>

      {/* ── stats ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-12 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-xl border border-neutral-200/80 bg-white px-5 py-6 text-center">
              <p className="text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">{s.value}</p>
              <p className="mt-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── our story ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Our story</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
              From one shop in Dhanmondi to a nationwide family
            </h2>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-neutral-600">
              <p>
                We started in 2014 with a single storefront in Dhanmondi and a modest collection of formal
                shoes. Our founder believed that most people in Bangladesh were choosing between shoes that
                looked good and shoes that lasted — and that they deserved both.
              </p>
              <p>
                Word travelled. Office-goers came for the Oxfords and stayed for the loafers; parents came
                for durable school shoes and returned the next year for a bigger size. Today, jxshoesbd.com
                delivers to all 64 districts while our stores remain the place to try a pair, get measured
                and say hello.
              </p>
              <p>
                Everything we add to the catalog still passes the same test as that first shelf: would we
                buy it, wear it daily and recommend it to family? If the answer is no, it never reaches you.
              </p>
            </div>
            <Link
              href="/shop"
              className="group mt-7 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700"
            >
              Explore the collection
              <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-500">Milestones</p>
            <ol className="mt-5 space-y-5">
              {MILESTONES.map((m) => (
                <li key={m.year} className="flex gap-4">
                  <span className="w-14 shrink-0 text-[15px] font-extrabold text-red-700">{m.year}</span>
                  <span className="border-l border-neutral-200 pl-4 text-[14px] leading-relaxed text-neutral-600">{m.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── values ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">What we stand for</p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
          Four promises behind every pair
        </h2>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {VALUES.map((v, i) => (
            <div key={v.title} className="rounded-xl border border-neutral-200/80 bg-white p-6 transition hover:border-neutral-300 hover:shadow-[0_18px_36px_-20px_rgba(0,0,0,0.25)]">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-[13px] font-extrabold text-red-700">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold text-neutral-950">{v.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-neutral-600">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── contact strip ── */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="rounded-2xl bg-neutral-950 px-7 py-10 text-center sm:px-12">
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Talk to us</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-neutral-300">
            Questions about sizing, an order or a return? Our customer care team answers every day from 9am to 8pm.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a href="tel:09612345678" className="rounded-full bg-white px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-950 transition hover:bg-red-700 hover:text-white">
              Call 09612-345678
            </a>
            <a href="mailto:care@jxshoes.com" className="rounded-full border border-white/30 px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:border-white">
              care@jxshoes.com
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
