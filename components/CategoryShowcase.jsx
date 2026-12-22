import Link from "next/link";
import { CATEGORIES } from "@/data/products";
import { IconArrowRight } from "./Icons";

/*
 * CategoryShowcase — the "Shop by Category" tiles on the home page.
 *
 * One matched family of shoe icons (AI-generated in a single pass, sliced
 * and recolored by scripts/slice-icons.py): every icon is a charcoal
 * silhouette on a transparent background, so the tile's soft tinted panel
 * shows through the white cut details, and all icons share the same optical
 * height and left-facing profile. The accent hue changes per category.
 *
 * This replaced product-photo tiles, which read as four random pictures
 * instead of one deliberate set (client request, 2026-12-22; two hand-drawn
 * SVG drafts failed a blind recognition check before this generated set).
 */

const SHOWCASE = {
  men: {
    descriptor: "Formal & Casual",
    panel: "bg-stone-100",
    circle: "bg-stone-900/[0.05]",
  },
  women: {
    descriptor: "Heels & Sandals",
    panel: "bg-rose-50",
    circle: "bg-rose-400/10",
  },
  boys: {
    descriptor: "Sneakers & School",
    panel: "bg-sky-50",
    circle: "bg-sky-400/10",
  },
  girls: {
    descriptor: "Sandals & School",
    panel: "bg-amber-50",
    circle: "bg-amber-400/15",
  },
  babies: {
    descriptor: "Booties & Walkers",
    panel: "bg-emerald-50",
    circle: "bg-emerald-400/10",
  },
};

export default function CategoryShowcase() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {CATEGORIES.map((c, i) => {
        const s = SHOWCASE[c.slug];
        if (!s) return null;
        /* possessive: Men's / Women's but Girls' / Babies' (plural ends in s) */
        const possessive = c.name.endsWith("s") ? `${c.name}'` : `${c.name}'s`;
        return (
          <Link
            key={c.slug}
            href={`/shop/${c.slug}`}
            aria-label={`Shop ${possessive} shoes`}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_24px_48px_-20px_rgba(0,0,0,0.28)] ${
              i === CATEGORIES.length - 1 ? "col-span-2 sm:col-span-1" : ""
            }`}
          >
            {/* brand hover accent */}
            <span className="absolute inset-x-0 top-0 z-10 h-[3px] origin-left scale-x-0 bg-red-700 transition-transform duration-300 group-hover:scale-x-100" />

            {/* illustration panel — identical composition on every tile */}
            <div className={`relative flex h-32 items-center justify-center sm:h-36 ${s.panel}`}>
              <span className={`absolute -bottom-12 -right-10 h-44 w-44 rounded-full ${s.circle}`} aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element -- static export: no next/image */}
              <img
                src={`/img/categories/${c.slug}.png`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="relative h-[60px] w-auto transition-transform duration-500 group-hover:scale-[1.07] sm:h-[68px]"
              />
            </div>

            {/* label row */}
            <div className="flex flex-1 items-center justify-between gap-2.5 border-t border-neutral-100 bg-white px-4 py-3.5">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold uppercase tracking-tight text-neutral-950 sm:text-[15px]">
                  {c.name}
                </h3>
                <p className="mt-0.5 truncate text-[10.5px] font-semibold tracking-wide text-neutral-400">
                  {s.descriptor}
                </p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-white opacity-70 transition group-hover:opacity-100">
                <IconArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
