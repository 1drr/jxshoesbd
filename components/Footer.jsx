"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSite, DEFAULT_FOOTER } from "@/lib/site";
import { Logo } from "./Header";

const COLS = [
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

function SocialCircle({ children, label }) {
  return (
    <a
      href="#"
      aria-label={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white/80 transition hover:border-white hover:text-white"
    >
      {children}
    </a>
  );
}

export default function Footer() {
  const pathname = usePathname();
  const { footer: siteFooter } = useSite();
  const info = siteFooter?.hotline ? siteFooter : DEFAULT_FOOTER;
  // admin area renders without the storefront chrome
  if (pathname?.startsWith("/admin")) return null;
  return (
    <footer className="bg-neutral-950 text-neutral-300">
      {/* ── J.X Club banner ── */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between md:py-16">
          <div>
            <p className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">
              <span className="h-2 w-2 rounded-full bg-red-700" /> J.X Club
            </p>
            <h2 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[40px]">
              Join the club. Earn on every step.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-400">
              Collect points every time you shop and be the first to hear about new arrivals and member offers.
            </p>
          </div>
          <div className="shrink-0 text-center md:text-right">
            <Link href="/register" className="group inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[13px] font-bold uppercase tracking-[0.08em] text-neutral-950 transition hover:bg-red-700 hover:text-white">
              Join for free
              <span className="transition group-hover:translate-x-0.5">→</span>
            </Link>
            <p className="mt-3 text-xs text-neutral-500">
              Already a member? <Link href="/login" className="font-semibold text-white underline underline-offset-2 hover:text-red-400">Sign in</Link>
            </p>
          </div>
        </div>
      </div>

      {/* ── main columns ── */}
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:grid-cols-5">
        {COLS.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">{col.title}</h4>
            <ul className="space-y-3 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-neutral-300 transition hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* info column */}
        <div className="col-span-2 md:col-span-3 lg:col-span-2">
          <h4 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Info</h4>
          <div className="flex items-start gap-3">
            <Logo light src="/logo-white.png" />
          </div>
          <div className="mt-4 space-y-2.5 text-sm text-neutral-400">
            <p className="whitespace-pre-line">{info.address}</p>
            <p>
              Call us at: <a href={`tel:${info.hotline.replace(/[^0-9+]/g, "")}`} className="font-semibold text-neutral-200 hover:text-white">{info.hotline}</a> ({info.hours})<br />
              {info.email && <>Email: <a href={`mailto:${info.email}`} className="font-semibold text-neutral-200 hover:text-white">{info.email}</a></>}
            </p>
            <p><Link href="/admin" className="text-xs font-semibold text-neutral-500 underline underline-offset-2 transition hover:text-neutral-300">Store Admin Panel</Link></p>
          </div>
          <div className="mt-5 flex gap-3">
            <SocialCircle label="Facebook">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="currentColor"><path d="M14 8h2.5V5H14a4 4 0 0 0-4 4v2H7.5v3H10v7h3v-7h2.5l.5-3H13V9a1 1 0 0 1 1-1Z" /></svg>
            </SocialCircle>
            <SocialCircle label="Instagram">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="4" width="16" height="16" rx="4.5" /><circle cx="12" cy="12" r="3.6" /><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" /></svg>
            </SocialCircle>
            <SocialCircle label="YouTube">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="m10.5 9.8 4.2 2.2-4.2 2.2z" fill="currentColor" stroke="none" /></svg>
            </SocialCircle>
            <SocialCircle label="X">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M17.3 4H20l-6.6 7.6L21 20h-5.7l-4.5-5.6L5.5 20H3l7.1-8.2L3.3 4H9l4.1 5.2L17.3 4Zm-1 14.4h1.6L7.1 5.5H5.4l10.9 12.9Z" /></svg>
            </SocialCircle>
          </div>
        </div>
      </div>

      {/* ── bottom bar (copyright · credits, side by side) ── */}
      <div className="bg-[#0c162c]">
        <div className="mx-auto flex max-w-[1400px] flex-row items-center justify-center gap-2.5 px-4 py-4 sm:gap-4 sm:px-6 md:py-5">
          <div className="text-right leading-tight">
            <p className="whitespace-nowrap text-[12px] font-bold tracking-[0.02em] text-white sm:text-[14px] md:text-[15px] lg:text-[16px]">JXSHOESBD.COM</p>
            <p className="mt-0.5 whitespace-nowrap text-[10px] font-light tracking-[0.12em] text-[#d9eaf3]/85 sm:text-[11.5px] md:text-[12.5px] lg:text-[13px]">ALL RIGHTS RESERVED</p>
          </div>
          <img
            src="/crafted-by-intactic.png"
            alt="Crafted with love by Intactic"
            loading="lazy"
            className="h-7 w-auto shrink-0 sm:h-9 md:h-10 lg:h-11"
          />
        </div>
      </div>
    </footer>
  );
}
