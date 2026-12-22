"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CATEGORY_META, discountPct } from "@/data/products";
import { useCatalog } from "@/lib/catalog";
import { useSite } from "@/lib/site";
import ProductCard from "@/components/ProductCard";
import { CardSkeleton, CatalogEmpty } from "@/components/HomeSections";
import { cx } from "@/lib/format";

const PRICE_BANDS = [
  { id: "u1000", label: "Under Tk 1,000", min: 0, max: 999 },
  { id: "1-2k", label: "Tk 1,000 – 2,000", min: 1000, max: 2000 },
  { id: "2-3k", label: "Tk 2,000 – 3,000", min: 2001, max: 3000 },
  { id: "3-5k", label: "Tk 3,000 – 5,000", min: 3001, max: 5000 },
  { id: "o5k", label: "Above Tk 5,000", min: 5001, max: 99999 },
];

const COLOR_SWATCHES = [
  { name: "Black", hex: "#171717" },
  { name: "White", hex: "#f5f5f5" },
  { name: "Brown", hex: "#6b3f23" },
  { name: "Blue", hex: "#1e3a8a" },
  { name: "Red", hex: "#c8102e" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Grey", hex: "#6b7280" },
  { name: "Green", hex: "#556b2f" },
  { name: "Beige", hex: "#d9c8a9" },
];

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "Newest First" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "discount", label: "Biggest Discount" },
  { id: "rating", label: "Top Rated" },
];

function Section({ title, children }) {
  return (
    <div className="border-b border-neutral-200 py-4">
      <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-neutral-900">{title}</h4>
      {children}
    </div>
  );
}

export default function ShopClient({ categorySlug, title }) {
  const params = useSearchParams();
  const { products: PRODUCTS, categorySizes, loaded } = useCatalog();
  const { brands: BRANDS } = useSite(); /* admin-controlled brand list (audit G-3) */
  const [cats, setCats] = useState(categorySlug ? [categorySlug] : []);
  const [subcats, setSubcats] = useState(params.get("sub") ? [params.get("sub")] : []);
  const [brands, setBrands] = useState(params.get("brand") ? [params.get("brand")] : []);
  const [bands, setBands] = useState(params.get("price") ? [params.get("price")] : []);
  const [sizes, setSizes] = useState(params.get("size") ? [Number(params.get("size"))] : []);
  const [colors, setColors] = useState(params.get("color") ? [params.get("color")] : []);
  const [saleOnly, setSaleOnly] = useState(params.get("sale") === "1");
  const [sort, setSort] = useState("featured");
  const [showFilters, setShowFilters] = useState(false);

  const subOptions = categorySlug
    ? [...new Set(PRODUCTS.filter((p) => p.category === categorySlug).map((p) => p.subcategory))]
    : [];

  function toggle(list, setList, v) {
    setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  }

  const availableSizes = categorySlug
    ? categorySizes?.[categorySlug] || CATEGORY_META[categorySlug]?.sizes || []
    : [...new Set([
        ...(categorySizes?.men || CATEGORY_META.men.sizes),
        ...(categorySizes?.women || CATEGORY_META.women.sizes),
      ])].sort((a, b) => a - b);

  const filtered = useMemo(() => {
    let list = [...PRODUCTS];
    if (cats.length) list = list.filter((p) => cats.includes(p.category));
    if (subcats.length) list = list.filter((p) => subcats.includes(p.subcategory));
    if (brands.length) list = list.filter((p) => brands.includes(p.brand));
    if (bands.length) {
      list = list.filter((p) =>
        bands.some((id) => {
          const b = PRICE_BANDS.find((x) => x.id === id);
          return p.price >= b.min && p.price <= b.max;
        })
      );
    }
    if (sizes.length) list = list.filter((p) => p.sizes.some((s) => sizes.includes(s)));
    if (colors.length) {
      list = list.filter((p) =>
        p.colors.some((c) => colors.some((cn) => c.name.toLowerCase().includes(cn.toLowerCase())))
      );
    }
    if (saleOnly) list = list.filter((p) => p.oldPrice);

    switch (sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "new": list.sort((a, b) => (b.badge === "new") - (a.badge === "new")); break;
      case "discount": list.sort((a, b) => discountPct(b) - discountPct(a)); break;
      case "rating": list.sort((a, b) => b.rating - a.rating); break;
      default: list.sort((a, b) => (b.badge === "best-seller") - (a.badge === "best-seller"));
    }
    return list;
  }, [PRODUCTS, cats, subcats, brands, bands, sizes, colors, saleOnly, sort]);

  const activeCount = cats.length + subcats.length + brands.length + bands.length + sizes.length + colors.length + (saleOnly ? 1 : 0);

  const FilterPanel = (
    <div className="text-sm">
      {!categorySlug && (
        <Section title="Category">
          <div className="space-y-2">
            {Object.entries(CATEGORY_META).map(([slug, meta]) => (
              <label key={slug} className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={cats.includes(slug)}
                  onChange={() => toggle(cats, setCats, slug)}
                  className="h-4 w-4 accent-red-700"
                />
                <span className="text-neutral-700">{meta.name}</span>
                <span className="ml-auto text-xs text-neutral-400">
                  {PRODUCTS.filter((p) => p.category === slug).length}
                </span>
              </label>
            ))}
          </div>
        </Section>
      )}

      {categorySlug && subOptions.length > 0 && (
        <Section title="Shoe Type">
          <div className="space-y-2">
            {subOptions.map((s) => (
              <label key={s} className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={subcats.includes(s)}
                  onChange={() => toggle(subcats, setSubcats, s)}
                  className="h-4 w-4 accent-red-700"
                />
                <span className="text-neutral-700">{s}</span>
              </label>
            ))}
          </div>
        </Section>
      )}

      <Section title="Brand">
        <div className="space-y-2">
          {BRANDS.map((b) => (
            <label key={b.slug} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={brands.includes(b.name)}
                onChange={() => toggle(brands, setBrands, b.name)}
                className="h-4 w-4 accent-red-700"
              />
              <span className="text-neutral-700">{b.name}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Price">
        <div className="space-y-2">
          {PRICE_BANDS.map((b) => (
            <label key={b.id} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={bands.includes(b.id)}
                onChange={() => toggle(bands, setBands, b.id)}
                className="h-4 w-4 accent-red-700"
              />
              <span className="text-neutral-700">{b.label}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Size (EU)">
        <div className="flex flex-wrap gap-2">
          {availableSizes.map((s) => (
            <button
              key={s}
              onClick={() => toggle(sizes, setSizes, s)}
              className={cx(
                "h-9 w-11 rounded border text-sm font-semibold transition",
                sizes.includes(s)
                  ? "border-red-700 bg-red-700 text-white"
                  : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Color">
        <div className="flex flex-wrap gap-2.5">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c.name}
              title={c.name}
              onClick={() => toggle(colors, setColors, c.name)}
              className={cx(
                "h-8 w-8 rounded-full border-2 transition",
                colors.includes(c.name) ? "border-red-700 ring-2 ring-red-200" : "border-neutral-300"
              )}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </Section>

      <Section title="Offers">
        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={saleOnly}
            onChange={(e) => setSaleOnly(e.target.checked)}
            className="h-4 w-4 accent-red-700"
          />
          <span className="text-neutral-700">On Sale Only</span>
        </label>
      </Section>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* breadcrumb + heading */}
      <nav className="mb-3 text-xs text-neutral-500">
        <a href="/" className="hover:text-red-700">Home</a>
        <span className="mx-1.5">/</span>
        <span>{title}</span>
      </nav>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {loaded ? `${filtered.length} styles found` : "Loading styles…"}
        </p>
      </div>

      <div className="flex gap-6">
        {/* sidebar */}
        <aside className="hidden w-64 shrink-0 self-start rounded-xl border border-neutral-200 bg-white px-5 py-2 lg:block">
          <div className="flex items-center justify-between border-b border-neutral-200 py-3">
            <span className="text-sm font-bold">Filters</span>
            {activeCount > 0 && (
              <button
                onClick={() => { setCats([]); setSubcats([]); setBrands([]); setBands([]); setSizes([]); setColors([]); setSaleOnly(false); }}
                className="text-xs font-semibold text-red-700 hover:underline"
              >
                Clear all ({activeCount})
              </button>
            )}
          </div>
          {FilterPanel}
        </aside>

        {/* main */}
        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              onClick={() => setShowFilters(true)}
              className="flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold lg:hidden"
            >
              Filters {activeCount > 0 && <span className="rounded-full bg-red-700 px-2 text-xs text-white">{activeCount}</span>}
            </button>
            <div className="ml-auto flex items-center gap-2">
              <label className="text-xs font-semibold text-neutral-500">Sort</label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-red-600"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {!loaded ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : PRODUCTS.length === 0 ? (
            /* live catalog is genuinely empty — not a filter problem */
            <CatalogEmpty note="There are no products in the store yet — the new collection is being curated. Please check back soon." />
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center">
              <p className="text-lg font-bold text-neutral-900">No shoes match your filters</p>
              <p className="mt-1 text-sm text-neutral-500">Try removing some filters to see more results.</p>
              <button
                onClick={() => { setCats([]); setSubcats([]); setBrands([]); setBands([]); setSizes([]); setColors([]); setSaleOnly(false); }}
                className="mt-4 rounded-full bg-red-700 px-5 py-2 text-sm font-bold text-white hover:bg-red-800"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* mobile filter drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-[80] lg:hidden" onClick={() => setShowFilters(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-base font-bold">Filters</span>
              <button onClick={() => setShowFilters(false)} className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm font-semibold">
                Done
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
