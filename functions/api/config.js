import { json } from "./_lib.js";

/* Public storefront config (audit G-2/G-3/G-4/G-5): everything the storefront
   renders that is admin-controlled but not product data. Only whitelisted,
   non-sensitive keys are exposed — the full settings map stays admin-only
   (/api/settings). Static fallbacks live in the components themselves, so a
   missing key here never breaks the page. */
const DEFAULTS = {
  shipping: { dhaka: 60, outside: 120, freeOver: 2000 },
  promos: null,       // string[] | null → component fallback
  brands: null,       // {slug,name,tagline}[] | null
  heroSlides: null,   // {id,image,alt,accent,chip,title,sub,ctas}[] | null
  footer: null,       // {hotline,hours,email,address} | null
  navItems: null,     // {key,label,href,accent}[] | null
  menuSubcats: null,  // {men,women,boys,girls: string[]} | null
  menuColors: null,   // string[] | null
  footerCols: null,   // {title,links:{label,href}[]}[] | null
};

export async function onRequestGet({ env }) {
  const out = { ok: true, ...DEFAULTS };
  try {
    const rows = await env.DB.prepare(
      "SELECT key, value FROM settings WHERE key IN ('shipping','promos','brands','heroSlides','footer','navItems','menuSubcats','menuColors','footerCols')"
    ).all();
    for (const r of rows.results || []) {
      try {
        const v = JSON.parse(r.value);
        if (r.key === "shipping" && v && Number.isFinite(v.dhaka) && Number.isFinite(v.outside) && Number.isFinite(v.freeOver)) {
          out.shipping = { dhaka: v.dhaka, outside: v.outside, freeOver: v.freeOver };
        } else if (r.key !== "shipping") {
          out[r.key] = v;
        }
      } catch { /* skip malformed */ }
    }
  } catch { /* demo mode / DB not bound → defaults */ }
  return json(out);
}
