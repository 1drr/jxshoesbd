import { json, err, requireAdmin, csrfOK, rowToProduct, productToRow } from "../_lib.js";

const SUBCATS = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals", "Loafers", "Boots"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes", "Flats"],
  boys: ["School Shoes", "Sneakers", "Casual Shoes", "Sports Shoes"],
  girls: ["School Shoes", "Sandals", "Sneakers"],
};
const BADGES = [null, "new", "best-seller", "sale"];

export async function onRequestGet({ env, request }) {
  if (!env.DB) return json({ ok: true, products: [], categorySizes: {}, live: false });
  const url = new URL(request.url);
  const includeInactive = url.searchParams.get("all") === "1";
  let rows;
  if (includeInactive) {
    const { session, response } = await requireAdmin(request, env);
    if (response) return response;
    rows = await env.DB.prepare("SELECT * FROM products ORDER BY sort_order DESC, id DESC").all();
  } else {
    rows = await env.DB.prepare("SELECT * FROM products WHERE active = 1 ORDER BY sort_order DESC, id DESC").all();
  }
  let categorySizes = {};
  try {
    const s = await env.DB.prepare("SELECT value FROM settings WHERE key = 'categorySizes'").first();
    if (s?.value) categorySizes = JSON.parse(s.value);
  } catch { /* ignore */ }
  return json({ ok: true, live: true, products: rows.results.map(rowToProduct), categorySizes });
}

function validate(p) {
  if (!p.name || typeof p.name !== "string" || p.name.trim().length < 2) return "Product name is required";
  if (!p.category || !SUBCATS[p.category]) return "Invalid category";
  if (!p.subcategory || !SUBCATS[p.category].includes(p.subcategory)) return "Invalid subcategory for this category";
  if (!p.brand || typeof p.brand !== "string") return "Brand is required";
  if (!Number.isFinite(Number(p.price)) || Number(p.price) <= 0) return "Price must be a positive number";
  if (p.oldPrice && Number(p.oldPrice) <= Number(p.price)) return "Old price must be higher than price";
  if (p.slug && !/^[a-z0-9-]+$/.test(p.slug)) return "Slug can only contain lowercase letters, numbers and hyphens";
  if (!Array.isArray(p.variants) || p.variants.length === 0) return "At least one color variant is required";
  for (const v of p.variants) {
    if (!v.colorName) return "Each variant needs a color name";
    if (!Array.isArray(v.images) || v.images.length === 0) return `Variant "${v.colorName}" needs at least one image`;
  }
  if (!Array.isArray(p.sizes) || p.sizes.length === 0) return "Select at least one size";
  return null;
}

const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

export async function onRequestPost({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);

  let p;
  try { p = await request.json(); } catch { return err("Invalid body"); }
  const problem = validate(p);
  if (problem) return err(problem);

  p.slug = slugify(p.slug || p.name);
  const row = productToRow(p);
  try {
    const res = await env.DB.prepare(
      `INSERT INTO products (slug, name, brand, category, subcategory, price, old_price, badge, rating, rating_count,
        sizes, colors, variants, images, description, features, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(row.slug, row.name, row.brand, row.category, row.subcategory, row.price, row.old_price, row.badge,
      row.rating, row.rating_count, row.sizes, row.colors, row.variants, row.images, row.description, row.features,
      row.active, row.sort_order).run();
    return json({ ok: true, id: res.meta.last_row_id });
  } catch (e) {
    if (String(e?.message || e).includes("UNIQUE")) return err("A product with this slug already exists", 409);
    return err("Insert failed: " + (e?.message || e), 500);
  }
}

export { SUBCATS, BADGES };
