import { json, err, requireAdmin, csrfOK, rowToProduct, productToRow, logAdmin } from "../_lib.js";
import { SUBCATS, BADGES, slugify, uniqueSlug, validate } from "./_shared.js";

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

export async function onRequestPost({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);

  let p;
  try { p = await request.json(); } catch { return err("Invalid body"); }
  const problem = validate(p);
  if (problem) return err(problem);

  p.slug = await uniqueSlug(env, slugify(p.slug || p.name));
  const row = productToRow(p);
  try {
    const res = await env.DB.prepare(
      `INSERT INTO products (slug, name, brand, category, subcategory, price, old_price, badge, rating, rating_count,
        sizes, colors, variants, images, description, features, active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(row.slug, row.name, row.brand, row.category, row.subcategory, row.price, row.old_price, row.badge,
      row.rating, row.rating_count, row.sizes, row.colors, row.variants, row.images, row.description, row.features,
      row.active, row.sort_order).run();
    await logAdmin(env, "product.create", row.slug, row.name, request);
    return json({ ok: true, id: res.meta.last_row_id, slug: row.slug });
  } catch (e) {
    if (String(e?.message || e).includes("UNIQUE")) return err("A product with this slug already exists", 409);
    return err("Insert failed: " + (e?.message || e), 500);
  }
}

export { SUBCATS, BADGES };
