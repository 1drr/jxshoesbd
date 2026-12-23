/* Shared product validation used by BOTH POST (create) and PUT (edit) — fixes the
   gap where PUT accepted categories/slugs/size-shapes POST would reject. */

export const SUBCATS = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals", "Loafers", "Boots"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes", "Flats"],
  boys: ["School Shoes", "Sneakers", "Casual Shoes", "Sports Shoes"],
  girls: ["School Shoes", "Sandals", "Sneakers"],
};

export const BADGES = [null, "new", "best-seller", "sale"];

export const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

/* Auto-slug (2026-12-23): the admin editor no longer shows a slug input, so slugs
   come from the product name. Pure non-ASCII names (e.g. Bengali) slugify to "" —
   fall back to product-<stamp>. Collisions (same name used twice) get -2, -3 …
   instead of the old 409 error a non-technical admin could not resolve.
   excludeId lets PUT keep its own slug unchanged. */
export async function uniqueSlug(env, base, excludeId) {
  const root = slugify(base) || `product-${Date.now().toString(36)}`;
  let candidate = root, n = 2;
  for (;;) {
    const stmt = excludeId
      ? env.DB.prepare("SELECT id FROM products WHERE slug = ? AND id != ?").bind(candidate, excludeId)
      : env.DB.prepare("SELECT id FROM products WHERE slug = ?").bind(candidate);
    if (!(await stmt.first())) return candidate;
    candidate = `${root}-${n++}`;
  }
}

export function validate(p) {
  if (!p.name || typeof p.name !== "string" || p.name.trim().length < 2) return "Product name is required";
  if (!p.category || !SUBCATS[p.category]) return "Invalid category";
  if (!p.subcategory || !SUBCATS[p.category].includes(p.subcategory)) return "Invalid subcategory for this category";
  if (!p.brand || typeof p.brand !== "string") return "Brand is required";
  if (!Number.isFinite(Number(p.price)) || Number(p.price) <= 0) return "Price must be a positive number";
  if (p.oldPrice && Number(p.oldPrice) <= Number(p.price)) return "Old price must be higher than price";
  if (p.badge !== undefined && p.badge !== null && p.badge !== "" && !BADGES.includes(p.badge)) return "Invalid badge";
  if (p.slug && !/^[a-z0-9-]+$/.test(p.slug)) return "Slug can only contain lowercase letters, numbers and hyphens";
  if (!Array.isArray(p.variants) || p.variants.length === 0) return "At least one color variant is required";
  let hasImages = false;
  for (const v of p.variants) {
    if (!v.colorName || typeof v.colorName !== "string") return "Each variant needs a color name";
    if (!Array.isArray(v.images) || v.images.length === 0) continue;
    if (v.images.some((u) => typeof u !== "string" || !/^(\/api\/img\/|[a-z0-9._~:/-]+)$/i.test(u))) return "Invalid image URL in variant images";
    hasImages = true;
  }
  /* cover presence: at least one variant must carry images, or storefront cards break (audit M7) */
  if (!hasImages) return "Upload at least one image (first variant image becomes the cover)";
  const sizes = Array.isArray(p.sizes) ? p.sizes : [];
  const anySize = sizes.length > 0 || p.variants.some((v) => Array.isArray(v.sizes) && v.sizes.length > 0);
  if (!anySize) return "Select at least one size";
  if (!Array.isArray(p.features)) p.features = [];
  return null;
}
