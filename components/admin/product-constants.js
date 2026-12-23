/* Shared constants + helpers for product management (admin) */

export const BRANDS = ["UrbanAce", "RegalStep", "StepMax", "CloudWalk", "Velora", "TinyToes"];

export const CATEGORIES = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals", "Loafers", "Boots"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes", "Flats"],
  boys: ["School Shoes", "Sneakers", "Casual Shoes", "Sports Shoes"],
  girls: ["School Shoes", "Sandals", "Sneakers"],
  babies: ["Booties", "Soft-sole Shoes", "First Walkers", "Baby Sandals"],
};

export const CAT_LABEL = { men: "Men", women: "Women", boys: "Boys", girls: "Girls", babies: "Babies" };

export const BADGES = [
  { value: "", label: "No badge" },
  { value: "new", label: "New" },
  { value: "best-seller", label: "Best Seller" },
  { value: "sale", label: "Sale" },
];

export const PRESET_COLORS = [
  { name: "Black", hex: "#171717" }, { name: "White", hex: "#f5f5f5" }, { name: "Brown", hex: "#6b3f23" },
  { name: "Blue", hex: "#1e3a8a" }, { name: "Navy", hex: "#16224a" }, { name: "Red", hex: "#ec1e24" },
  { name: "Pink", hex: "#f9a8d4" }, { name: "Grey", hex: "#6b7280" }, { name: "Green", hex: "#556b2f" },
  { name: "Beige", hex: "#d9c8a9" }, { name: "Tan", hex: "#b98a5e" }, { name: "Olive", hex: "#808000" },
];

export const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

export function emptyProduct() {
  return {
    slug: "", name: "", brand: BRANDS[0], category: "men", subcategory: CATEGORIES.men[0],
    price: "", oldPrice: "", badge: "", active: true, rating: 4.5, ratingCount: 0, sortOrder: 0,
    description: "", features: [], sizes: [],
    variants: [{ colorName: "Black", colorHex: "#171717", images: [], sizes: [] }],
  };
}

/* Build the API payload from form state (same shape used by ProductsAdmin editor).
   Slug: new products send none — the API derives it from the name and dedups
   (-2, -3 …). Edits and duplicates send their existing slug so URLs stay stable. */
export function buildPayload(p) {
  return {
    ...p,
    slug: p.slug ? slugify(p.slug) : undefined,
    price: Number(p.price),
    oldPrice: p.oldPrice ? Number(p.oldPrice) : undefined,
    sortOrder: Math.round(Number(p.sortOrder) || 0),
    features: (p.features || []).filter(Boolean),
    variants: p.variants.map((v) => ({ ...v, sizes: v.sizes && v.sizes.length ? v.sizes : p.sizes })),
    sizes: p.sizes?.length ? p.sizes : [...new Set(p.variants.flatMap((v) => v.sizes || []))],
    images: p.variants[0]?.images || [],
    colors: p.variants.map((v) => ({ name: v.colorName, hex: v.colorHex })),
  };
}

/* Client-side readiness checks for the publish checklist */
export function productChecks(p) {
  const cover = p.variants?.[0]?.images?.[0];
  const anySize = (p.sizes?.length || 0) > 0 || (p.variants || []).some((v) => v.sizes?.length);
  const discount = p.oldPrice && Number(p.oldPrice) > Number(p.price)
    ? Math.round((1 - Number(p.price) / Number(p.oldPrice)) * 100)
    : 0;
  return {
    name: p.name?.trim().length >= 2,
    price: Number(p.price) > 0,
    image: !!cover,
    sizes: anySize,
    description: (p.description || "").trim().length > 20,
    discount,
  };
}
