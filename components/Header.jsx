"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { cx, tk } from "@/lib/format";
import { IconCart, IconHeart, IconUser, IconSearch, IconChevron, IconLocation, IconPhone, IconClock, IconTrending, IconX } from "./Icons";
import { BRANDS as STATIC_BRANDS, CATEGORY_META } from "@/data/products";
import { useCatalog } from "@/lib/catalog";
import { useSite, DEFAULT_PROMOS, DEFAULT_NAV_ITEMS, DEFAULT_MENU_SUBCATS, DEFAULT_MENU_COLORS, DEFAULT_FOOTER } from "@/lib/site";

/* ── mega menu data: admin-editable (audit follow-up) ──
   Nav items, dropdown column lists and the By Color list come from D1 settings
   (navItems / menuSubcats / menuColors) via SiteProvider; the DEFAULT_* values
   are the static fallbacks. Keys men/women/kids/brands keep their mega panels. */

const COLOR_HEX = {
  Black: "#171717", White: "#f5f5f5", Brown: "#6b3f23", Blue: "#1e3a8a",
  Red: "#ec1e24", Pink: "#ec4899", Grey: "#6b7280", Green: "#556b2f", Beige: "#d9c8a9",
};
const MEGA_PRICE = ["u1000", "1-2k", "2-3k", "3-5k", "o5k"];
const PRICE_LABEL = {
  "u1000": "Under Tk 1,000",
  "1-2k": "Tk 1,000 – 2,000",
  "2-3k": "Tk 2,000 – 3,000",
  "3-5k": "Tk 3,000 – 5,000",
  "o5k": "Above Tk 5,000",
};

const imgFor = (products, category, subcategory) => {
  const p = products.find((x) => x.category === category && x.subcategory === subcategory);
  return p ? p.images[0] : null;
};

/* Promo ticker messages are admin-controlled (audit G-5): SiteProvider serves
   the strings saved in D1 settings; DEFAULT_PROMOS is the static fallback. */
const PROMOS = DEFAULT_PROMOS;

/* ── bata-style search overlay ── */
const RECENT_KEY = "jxshoes_recent_v1";
const SEARCH_HINTS = [
  "Search shoes, bags and more",
  "Search sneakers & sports",
  "Search formal & school shoes",
  "Search sandals & heels",
];
const POPULAR = ["Sneaker", "Loafer", "Sandal", "Heel", "School Shoes", "Formal", "Sports"];

export function Logo({ light, className, src }) {
  return (
    <Link href="/" aria-label="J.XSHOES — Home" className={cx("flex shrink-0 select-none items-center", className)}>
      <img src={src || "/logo.png"} alt="J.XSHOES" className="h-8 w-auto sm:h-8 md:h-9 lg:h-10" />
    </Link>
  );
}

function SearchDialog({ open, onClose }) {
  const router = useRouter();
  const { products } = useCatalog();
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQ("");
    try { setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || "[]")); } catch { setRecent([]); }
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); document.body.style.overflow = ""; };
  }, [open]);

  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return { rows: [], total: 0 };
    const hit = products.filter((p) =>
      [p.name, p.brand, p.subcategory, p.category, (p.colors || []).map((c) => c.name).join(" ")]
        .some((v) => String(v).toLowerCase().includes(term))
    );
    return { rows: hit.slice(0, 6), total: hit.length };
  }, [q]);

  function pushRecent(term) {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  function submit(term) {
    const t = (term ?? q).trim();
    if (!t) return;
    pushRecent(t);
    onClose();
    router.push(`/search?q=${encodeURIComponent(t)}`);
  }

  const searching = q.trim().length >= 2;

  return (
    <div className={cx("fixed inset-0 z-[80]", !open && "pointer-events-none")} aria-hidden={!open}>
      {/* backdrop */}
      <div
        onClick={onClose}
        className={cx("absolute inset-0 bg-neutral-950/55 backdrop-blur-[3px] transition-opacity duration-200", open ? "opacity-100" : "opacity-0")}
      />
      {/* panel */}
      <div className={cx("absolute inset-x-0 top-0 flex justify-center px-4 transition-all duration-200", open ? "pt-[9vh] sm:pt-[12vh]" : "pt-0")}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search for products"
          className={cx(
            "w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_32px_80px_-12px_rgba(0,0,0,0.45)] transition-all duration-200",
            open ? "translate-y-0 scale-100 opacity-100" : "-translate-y-4 scale-[0.98] opacity-0"
          )}
        >
          {/* form row */}
          <form
            onSubmit={(e) => { e.preventDefault(); submit(); }}
            className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4"
          >
            <IconSearch className="h-5 w-5 shrink-0 text-neutral-400" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search shoes, bags and more"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Search for products"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400"
            />
            {q && (
              <button type="button" onClick={() => { setQ(""); inputRef.current?.focus(); }} className="text-[12px] font-semibold text-neutral-400 transition hover:text-red-700">
                Clear
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Close search" className="hidden items-center gap-1.5 sm:flex">
              <kbd className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-400">Esc</kbd>
              <IconX className="h-4 w-4 text-neutral-400 transition hover:text-neutral-900" />
            </button>
            <button type="button" onClick={onClose} aria-label="Close search" className="sm:hidden">
              <IconX className="h-5 w-5 text-neutral-400" />
            </button>
          </form>

          {/* body */}
          <div className="max-h-[52vh] overflow-y-auto px-5 py-4">
            {!searching ? (
              <>
                {recent.length > 0 && (
                  <div className="mb-4">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                      <IconClock className="h-3.5 w-3.5" /> Recent searches
                      <button onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }} className="ml-auto text-[11px] font-semibold normal-case tracking-normal text-neutral-400 transition hover:text-red-700">
                        Clear
                      </button>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {recent.map((r) => (
                        <button key={r} onClick={() => submit(r)} className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-[13px] font-medium text-neutral-700 transition hover:border-red-700 hover:text-red-700">
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                    <IconTrending className="h-3.5 w-3.5" /> Popular searches
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {POPULAR.map((t) => (
                      <button key={t} onClick={() => submit(t)} className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-[13px] font-medium text-neutral-700 transition hover:border-red-700 hover:text-red-700">
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : matches.rows.length > 0 ? (
              <>
                <ul className="-mx-2">
                  {matches.rows.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/product?slug=${p.slug}`}
                        onClick={() => { pushRecent(q); onClose(); }}
                        className="flex items-center gap-4 rounded-xl px-2 py-2.5 transition hover:bg-neutral-50"
                      >
                        <img src={p.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-neutral-100 bg-neutral-50 object-cover" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-neutral-900">{p.name}</span>
                          <span className="block text-xs text-neutral-400">{p.brand} · {p.subcategory}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-bold text-neutral-900">{tk(p.price)}</span>
                          {p.oldPrice ? <span className="block text-xs text-neutral-400 line-through">{tk(p.oldPrice)}</span> : null}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button onClick={() => submit()} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 py-2.5 text-[13px] font-semibold text-neutral-700 transition hover:border-red-700 hover:text-red-700">
                  View all {matches.total} result{matches.total > 1 ? "s" : ""} for “{q.trim()}”
                </button>
              </>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm font-semibold text-neutral-900">No matches for “{q.trim()}”</p>
                <p className="mt-1 text-[13px] text-neutral-500">Try “sneaker”, “sandal” or “school shoes”</p>
              </div>
            )}
          </div>

          {/* footer hints */}
          <div className="hidden items-center gap-4 border-t border-neutral-100 bg-neutral-50/70 px-5 py-2.5 text-[11px] font-medium text-neutral-400 sm:flex">
            <span><kbd className="rounded border border-neutral-200 bg-white px-1 py-0.5 font-semibold">↵</kbd> to search</span>
            <span><kbd className="rounded border border-neutral-200 bg-white px-1 py-0.5 font-semibold">Esc</kbd> to close</span>
            <span className="ml-auto">Searching {products.length}+ styles</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MegaCol({ title, children }) {
  return (
    <div>
      <p className="mb-3 border-b border-neutral-200 pb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-900">
        {title}
      </p>
      {children}
    </div>
  );
}

function MegaLink({ href, children }) {
  return (
    <Link href={href} className="block py-1.5 text-[13.5px] text-neutral-600 transition hover:text-red-700">
      {children}
    </Link>
  );
}

function FeatureCard({ img, label, href }) {
  return (
    <Link href={href} className="group block w-full rounded-lg bg-neutral-100 p-3 transition hover:bg-neutral-200">
      <div className="overflow-hidden rounded-md bg-white">
        {img && <img src={img} alt={label} className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105" />}
      </div>
      <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">All Shoes</p>
      <p className="mt-0.5 flex items-center justify-between text-[13px] font-bold text-neutral-900">
        {label}
        <span className="text-neutral-400 transition group-hover:translate-x-1 group-hover:text-red-700">→</span>
      </p>
    </Link>
  );
}

function MegaPanel({ item, pathname }) {
  const { products, categorySizes } = useCatalog();
  const { brands: BRANDS, menuSubcats, menuColors } = useSite();
  const sizesFor = (cat) => categorySizes?.[cat] || CATEGORY_META[cat]?.sizes || [];
  const qs = (k, v) => `?${k}=${encodeURIComponent(v)}`;
  const subsFor = (group) => {
    const list = menuSubcats?.[group];
    return Array.isArray(list) && list.length ? list : DEFAULT_MENU_SUBCATS[group] || [];
  };
  const COLORS = menuColors?.length ? menuColors : DEFAULT_MENU_COLORS;

  if (item.key === "men" || item.key === "women") {
    const cat = item.key;
    const sizes = sizesFor(cat);
    const subs = subsFor(cat);
    return (
      <div className="grid grid-cols-12 gap-6 px-8 py-8">
        <div className="col-span-2"><MegaCol title="All Shoes">{subs.map((s) => <MegaLink key={s} href={`/shop/${cat}${qs("sub", s)}`}>{s}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2"><MegaCol title="Brands">{BRANDS.filter((b) => products.some((p) => p.brand === b.name && p.category === cat)).map((b) => <MegaLink key={b.slug} href={`/shop${qs("brand", b.name)}`}>{b.name}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2">
          <MegaCol title="By Color">
            {COLORS.map((c) => (
              <MegaLink key={c} href={`/shop${qs("color", c)}`}>
                <span className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full border border-neutral-300" style={{ backgroundColor: COLOR_HEX[c] || "#d4d4d4" }} />
                  {c}
                </span>
              </MegaLink>
            ))}
          </MegaCol>
        </div>
        <div className="col-span-2"><MegaCol title="By Price">{MEGA_PRICE.map((p) => <MegaLink key={p} href={`/shop${qs("price", p)}`}>{PRICE_LABEL[p]}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2">
          <MegaCol title="By Size">
            <div className="flex flex-wrap gap-2 pt-1">
              {sizes.map((s) => (
                <Link key={s} href={`/shop${qs("size", s)}`} className="flex h-10 w-11 items-center justify-center rounded-md border border-neutral-300 text-sm font-semibold text-neutral-700 transition hover:border-red-700 hover:text-red-700">
                  {s}
                </Link>
              ))}
            </div>
          </MegaCol>
        </div>
        <div className="col-span-2 grid grid-cols-1 content-start gap-4">
          {subs[0] && <FeatureCard img={imgFor(products, cat, subs[0])} label={subs[0]} href={`/shop/${cat}${qs("sub", subs[0])}`} />}
          {subs[1] && <FeatureCard img={imgFor(products, cat, subs[1])} label={subs[1]} href={`/shop/${cat}${qs("sub", subs[1])}`} />}
        </div>
      </div>
    );
  }

  if (item.key === "kids") {
    const boys = subsFor("boys"), girls = subsFor("girls"), babies = subsFor("babies");
    /* kids brands: derive from the live catalog + admin brand list (fallback keeps the old trio) */
    const kidsBrands = BRANDS.filter((b) => products.some((p) => (p.category === "boys" || p.category === "girls" || p.category === "babies") && p.brand === b.name)).map((b) => b.name);
    const brandList = kidsBrands.length ? kidsBrands : ["TinyToes", "StepMax", "UrbanAce"];
    const boysCard = boys.find((s) => s === "School Shoes") || boys[0];
    const girlsCard = girls.find((s) => s === "Sneakers") || girls[0];
    return (
      <div className="grid grid-cols-12 gap-6 px-8 py-8">
        <div className="col-span-2"><MegaCol title="Boys">{boys.map((s) => <MegaLink key={s} href={`/shop/boys${qs("sub", s)}`}>{s}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2"><MegaCol title="Girls">{girls.map((s) => <MegaLink key={s} href={`/shop/girls${qs("sub", s)}`}>{s}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2"><MegaCol title="Babies">{babies.map((s) => <MegaLink key={s} href={`/shop/babies${qs("sub", s)}`}>{s}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2"><MegaCol title="Brands">{brandList.map((b) => <MegaLink key={b} href={`/shop${qs("brand", b)}`}>{b}</MegaLink>)}</MegaCol></div>
        <div className="col-span-2">
          <MegaCol title="By Size">
            <div className="flex flex-wrap gap-2 pt-1">
              {sizesFor("boys").map((s) => (
                <Link key={s} href={`/shop${qs("size", s)}`} className="flex h-10 w-11 items-center justify-center rounded-md border border-neutral-300 text-sm font-semibold text-neutral-700 transition hover:border-red-700 hover:text-red-700">
                  {s}
                </Link>
              ))}
            </div>
          </MegaCol>
        </div>
        <div className="col-span-2 grid content-start gap-4">
          {boysCard && <FeatureCard img={imgFor(products, "boys", boysCard)} label={boysCard} href={`/shop/boys${qs("sub", boysCard)}`} />}
        </div>
      </div>
    );
  }

  // brands
  return (
    <div className="grid grid-cols-12 gap-6 px-8 py-8">
      <div className="col-span-8 grid grid-cols-3 gap-x-6 gap-y-0">
        {BRANDS.map((b) => (
          <Link key={b.slug} href={`/shop${qs("brand", b.name)}`} className="group flex items-center justify-between border-b border-neutral-100 py-3 text-[13.5px] font-semibold text-neutral-700 transition hover:text-red-700">
            {b.name}
            <span className="text-[10px] font-medium uppercase tracking-wider text-neutral-400 transition group-hover:text-red-700">{b.tagline}</span>
          </Link>
        ))}
      </div>
      <div className="col-span-4 grid grid-cols-2 content-start gap-4">
        <FeatureCard img={imgFor(products, "men", "Casual Shoes")} label="UrbanAce" href="/shop?brand=UrbanAce" />
        <FeatureCard img={imgFor(products, "women", "Heels")} label="Velora" href="/shop?brand=Velora" />
      </div>
    </div>
  );
}

export default function Header() {
  const { count, wish } = useCart();
  const { user } = useAuth();
  const { products } = useCatalog();
  const { promos, brands: BRANDS, footer, navItems: siteNavItems } = useSite();
  const NAV_ITEMS = siteNavItems?.length ? siteNavItems : DEFAULT_NAV_ITEMS;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [promo, setPromo] = useState(0);
  const [hint, setHint] = useState(0);
  const closeTimer = useRef(null);
  const PROMO_LIST = promos?.length ? promos : DEFAULT_PROMOS;

  /* hysteresis with a gap WIDER than the header's own height change (~96px):
     shrink past 150px, restore only near the top (< 30px). A narrow gap is
     unstable because the browser's scroll anchoring compensates scrollY by
     the header delta when it collapses/expands (measured: collapse at 141
     pulled scrollY to 45) — with a small gap that flips the state back and
     oscillates. This fixed the client-reported header "blink + jump"
     (measured CLS 2.79 while bouncing the old single 140px threshold). */
  useEffect(() => {
    const onScroll = () => setScrolled((s) => (s ? window.scrollY > 30 : window.scrollY > 150));
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setPromo((v) => (v + 1) % PROMO_LIST.length), 4500);
    const t2 = setInterval(() => setHint((v) => (v + 1) % SEARCH_HINTS.length), 3500);
    return () => { clearInterval(t); clearInterval(t2); };
  }, [PROMO_LIST.length]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") { setMobileOpen(false); setSearchOpen(false); setOpenMenu(null); }
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openWith(key) {
    clearTimeout(closeTimer.current);
    setOpenMenu(key);
  }
  function scheduleClose() {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu(null), 150);
  }

  const hovered = NAV_ITEMS.find((n) => n.key === openMenu);

  // admin area renders without the storefront chrome
  if (pathname?.startsWith("/admin")) return null;


  const navItems = (compact) =>
    NAV_ITEMS.map((item) => {
      const hasMenu = ["men", "women", "kids", "brands"].includes(item.key);
      const active = pathname === item.href;
      return (
        <div key={item.key} onMouseEnter={() => (hasMenu ? openWith(item.key) : setOpenMenu(null))}>
          <Link
            href={item.href}
            className={cx(
              compact
                ? "relative flex items-center gap-1 px-3.5 py-2 text-[12.5px] font-semibold uppercase tracking-[0.08em] transition"
                : "relative flex items-center gap-1 px-5 py-3.5 text-[12.5px] font-semibold uppercase tracking-[0.08em] transition",
              item.accent ? "text-red-700" : active || openMenu === item.key ? "text-red-700" : "text-neutral-800 hover:text-red-700"
            )}
          >
            {item.label}
            {hasMenu && <IconChevron className={cx("h-3 w-3 opacity-60 transition", openMenu === item.key && "rotate-180")} />}
            {!compact && (
              <span
                className={cx(
                  "absolute inset-x-4 bottom-0 h-[2px] origin-center rounded-full bg-red-700 transition-transform duration-300",
                  openMenu === item.key || active ? "scale-x-100" : "scale-x-0"
                )}
              />
            )}
          </Link>
        </div>
      );
    });

  return (
    <header className="sticky top-0 z-50 bg-white" onMouseLeave={scheduleClose}>
      {/* ── brand-red utility strip — always visible on mobile/tablet, desktop
          collapses smoothly on scroll (grid-rows 1fr→0fr + fade; the old
          display:none cut jumped the page). NOTE: both grid-rows values live
          in the conditional — putting the expanded one in the base string
          creates a Tailwind class conflict decided by stylesheet order. ── */}
      <div
        className={cx(
          "hidden bg-[#ec1e24] text-white transition-all duration-300 ease-in-out md:block lg:grid",
          scrolled ? "lg:grid-rows-[0fr] lg:opacity-0 lg:invisible" : "lg:grid-rows-[1fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 text-[11px] font-medium tracking-[0.06em]">
            <div className="flex items-center gap-5">
              <Link href="/account" className="flex items-center gap-1.5 whitespace-nowrap py-2.5 text-white/90 transition hover:text-white">
                Track Order
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setPromo((v) => (v - 1 + PROMO_LIST.length) % PROMO_LIST.length)} aria-label="Previous offer" className="px-1 text-white/60 transition hover:text-white">‹</button>
              <p key={promo} className="animate-fade-in py-2.5 text-center">{PROMO_LIST[promo]}</p>
              <button onClick={() => setPromo((v) => (v + 1) % PROMO_LIST.length)} aria-label="Next offer" className="px-1 text-white/60 transition hover:text-white">›</button>
            </div>
            <a href={`tel:${(footer?.hotline || DEFAULT_FOOTER.hotline).replace(/[^0-9+]/g, "")}`} className="flex items-center gap-1.5 whitespace-nowrap py-2.5 text-white/90 transition hover:text-white">
              <IconPhone className="h-3.5 w-3.5" /> <span className="hidden lg:inline">Customer care: </span>{footer?.hotline || DEFAULT_FOOTER.hotline}
            </a>
          </div>
        </div>
      </div>

      {/* ── main bar: search trigger · logo · actions ── */}
      <div className={cx("relative border-b border-neutral-200/70 bg-white", scrolled ? "lg:shadow-[0_2px_10px_rgba(0,0,0,0.06)]" : "")}>
        {/* mobile: fixed height, never changes on scroll — shrink effect is desktop-only */}
        <div className={cx("relative mx-auto flex h-16 max-w-[1400px] items-center gap-2 px-3 transition-all sm:px-6 sm:gap-4", scrolled ? "lg:h-14" : "lg:h-[68px]")}>
          {/* left cluster: menu + (desktop) search trigger */}
          <div className={cx("flex flex-1 items-center gap-1.5", scrolled && "lg:flex-none")}>
            <button
              className="-ml-1.5 rounded-lg p-2 text-neutral-900 transition hover:bg-neutral-100 active:scale-95 sm:p-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            {/* mobile / tablet search — Bata-style, left of the logo */}
            <button
              className="rounded-lg p-2 text-neutral-900 transition hover:bg-neutral-100 active:scale-95 lg:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              aria-haspopup="dialog"
            >
              <IconSearch className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>

            {/* desktop search trigger — wide pill in the default header; collapses
                smoothly to the compact icon when scrolled (no unmount blink) */}
            <button
              onClick={() => setSearchOpen(true)}
              aria-haspopup="dialog"
              aria-label="Search shoes, bags and more"
              aria-hidden={scrolled}
              className={cx(
                "group hidden h-10 min-w-0 max-w-[340px] flex-1 items-center gap-3 overflow-hidden rounded-full border border-neutral-200 bg-neutral-50 pr-2.5 pl-4 text-left transition-all duration-300 ease-in-out hover:border-neutral-300 hover:bg-white hover:shadow-sm focus-visible:ring-2 focus-visible:ring-red-700/30 lg:flex",
                scrolled ? "lg:max-w-0 lg:border-transparent lg:opacity-0 lg:invisible lg:pointer-events-none" : ""
              )}
            >
              <IconSearch className="h-4 w-4 shrink-0 text-neutral-400 transition group-hover:text-red-700" />
              <span key={hint} className="animate-fade-in min-w-0 flex-1 truncate text-[13px] text-neutral-400">
                {SEARCH_HINTS[hint]}
              </span>
              <kbd className="shrink-0 rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-neutral-400">/</kbd>
            </button>
          </div>

          {/* logo — absolutely centered on mobile/tablet so it can never shift; normal flow on desktop */}
          <div className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-center lg:inset-auto lg:left-auto lg:static lg:translate-x-0 lg:shrink-0">
            <Logo />
          </div>

          {/* inline nav when scrolled (desktop) */}
          {scrolled && (
            <nav className="hidden flex-1 animate-fade-in items-center justify-center lg:flex">{navItems(true)}</nav>
          )}

          {/* right actions: search (compact) · account · wishlist · cart */}
          <div className={cx("flex flex-1 items-center justify-end gap-0.5 sm:gap-1", scrolled && "lg:flex-none")}>
            {/* desktop search — icon-only in the compact header, expands smoothly
                from zero width instead of popping in */}
            <button
              onClick={() => setSearchOpen(true)}
              aria-haspopup="dialog"
              aria-label="Search shoes, bags and more"
              aria-hidden={!scrolled}
              className={cx(
                "hidden overflow-hidden rounded-full p-2 text-neutral-900 opacity-0 transition-all duration-300 ease-in-out hover:bg-neutral-100 sm:p-2.5 lg:flex",
                scrolled ? "lg:max-w-[42px] lg:opacity-100" : "lg:max-w-0 lg:min-w-0 lg:pointer-events-none lg:invisible"
              )}
            >
              <IconSearch className="h-[22px] w-[22px]" strokeWidth={2} />
            </button>
            {/* account */}
            <Link
              href={user ? "/account" : "/login"}
              className="rounded-full p-2 text-neutral-900 transition hover:bg-neutral-100 sm:p-2.5"
              aria-label={user ? "My Account" : "Sign In"}
            >
              <IconUser className="h-[22px] w-[22px]" strokeWidth={2} />
            </Link>
            {/* wishlist — desktop only (hidden on mobile, Bata-style) */}
            <Link href="/wishlist" className="relative hidden rounded-full p-2 text-neutral-900 transition hover:bg-neutral-100 sm:p-2.5 lg:flex" aria-label="My Wishlists">
              <IconHeart className="h-[22px] w-[22px]" strokeWidth={2} />
              {wish.length > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-700 px-1 text-[9px] font-bold text-white sm:right-1 sm:top-1">
                  {wish.length}
                </span>
              )}
            </Link>
            {/* cart */}
            <Link href="/cart" className="relative rounded-full p-2 text-neutral-900 transition hover:bg-neutral-100 sm:p-2.5" aria-label="Cart">
              <IconCart className="h-[22px] w-[22px]" strokeWidth={2} />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-700 px-1 text-[9px] font-bold text-white sm:right-1 sm:top-1">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* nav row (not scrolled) — stays mounted and collapses smoothly into
            the bar on scroll; the old unmount flipped ~45px instantly.
            Both grid-rows values in the conditional to avoid a Tailwind
            base/override class conflict. */}
        <nav
          className={cx(
            "hidden justify-center overflow-hidden border-neutral-100 transition-all duration-300 ease-in-out lg:grid",
            scrolled ? "lg:grid-rows-[0fr] lg:border-transparent lg:opacity-0 lg:invisible" : "lg:grid-rows-[1fr] lg:border-t"
          )}
        >
          <div className="overflow-hidden">
            <div className="flex justify-center">{navItems(false)}</div>
          </div>
        </nav>

        {/* mega panel */}
        {hovered && (
          <div
            className="absolute inset-x-0 top-full hidden border-b border-neutral-200 bg-white shadow-[0_24px_40px_-16px_rgba(0,0,0,0.18)] lg:block"
            onMouseEnter={() => openWith(hovered.key)}
            onMouseLeave={scheduleClose}
          >
            <MegaPanel item={hovered} pathname={pathname} />
          </div>
        )}
      </div>

      {/* ── search overlay ── */}
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* ── mobile drawer ── */}
      <div className={cx("fixed inset-0 z-[70] lg:hidden", !mobileOpen && "pointer-events-none")} aria-hidden={!mobileOpen}>
        <div
          onClick={() => setMobileOpen(false)}
          className={cx("absolute inset-0 bg-neutral-950/60 backdrop-blur-[2px] transition-opacity duration-300", mobileOpen ? "opacity-100" : "opacity-0")}
        />
        <aside
          className={cx(
            "absolute inset-y-0 left-0 flex w-[310px] max-w-[86vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
          role="dialog"
          aria-label="Navigation menu"
        >
          <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
            <Logo />
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
              aria-label="Close menu"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3">
            <MobileSection title="Shop" items={NAV_ITEMS.map((n) => ({ label: n.label, href: n.href, accent: !!n.accent }))} pathname={pathname} onNavigate={() => setMobileOpen(false)} />

            <MobileSection title="Brands" items={BRANDS.map((b) => ({ label: b.name, href: `/shop?brand=${b.name}` }))} pathname={pathname} onNavigate={() => setMobileOpen(false)} small />

            <MobileSection title="My Account" items={[
              { label: user ? "My Dashboard" : "Sign In", href: user ? "/account" : "/login", accent: !user },
              ...(user ? [{ label: "My Profile", href: "/account/profile" }] : []),
              { label: "My Wishlist", href: "/wishlist" },
              { label: "Create Account", href: "/register", accent: !user },
            ]} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </nav>

          {/* club card */}
          <div className="mx-3 mb-3 rounded-xl bg-neutral-950 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-red-400">J.X Club</p>
            <p className="mt-1 text-sm font-semibold leading-snug text-white">
              Earn points on every purchase & unlock member prices
            </p>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="mt-3 block w-full rounded-full bg-white py-2.5 text-center text-xs font-bold uppercase tracking-wider text-neutral-900 transition hover:bg-neutral-100"
            >
              Join Free
            </Link>
          </div>

          {/* contact block — admin-controlled (Storefront → Footer & contact
              info), same source as the footer: hotline, hours, address */}
          <div className="space-y-2 border-t border-neutral-100 px-5 py-4 text-[13px] text-neutral-600">
            <a href={`tel:${(footer?.hotline || DEFAULT_FOOTER.hotline).replace(/[^0-9+]/g, "")}`} className="flex items-center gap-2.5 font-semibold text-neutral-800">
              <IconPhone className="h-4 w-4 shrink-0 text-red-700" /> {footer?.hotline || DEFAULT_FOOTER.hotline}
              <span className="text-[11px] font-normal text-neutral-400">{footer?.hours || DEFAULT_FOOTER.hours}</span>
            </a>
            <p className="flex items-start gap-2.5">
              <IconLocation className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <span className="leading-snug">{(footer?.address || DEFAULT_FOOTER.address).split("\n").map((s) => s.trim()).filter(Boolean).slice(-1)[0]}</span>
            </p>
          </div>
        </aside>
      </div>
    </header>
  );
}

function MobileSection({ title, items, pathname, onNavigate, small, accent, }) {
  return (
    <div className="py-2">
      <p className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">{title}</p>
      <ul>
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cx(
                "flex items-center justify-between rounded-xl px-3 py-2.5 transition hover:bg-neutral-50",
                pathname === item.href && "bg-red-50"
              )}
            >
              <span className={cx("font-semibold", small ? "text-[13.5px]" : "text-[15px]", item.accent ? "text-red-700" : "text-neutral-900")}>
                {item.label}
              </span>
              <IconChevron className="h-3.5 w-3.5 -rotate-90 text-neutral-300" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
