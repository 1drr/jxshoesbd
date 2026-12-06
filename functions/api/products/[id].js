import { json, err, requireAdmin, csrfOK, rowToProduct, productToRow } from "../_lib.js";

const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

function validate(p) {
  if (!p.name || typeof p.name !== "string" || p.name.trim().length < 2) return "Product name is required";
  if (!p.category) return "Invalid category";
  if (!p.subcategory) return "Invalid subcategory";
  if (!p.brand) return "Brand is required";
  if (!Number.isFinite(Number(p.price)) || Number(p.price) <= 0) return "Price must be a positive number";
  if (!Array.isArray(p.variants) || p.variants.length === 0) return "At least one color variant is required";
  return null;
}

export async function onRequestPut({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);

  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  let p;
  try { p = await request.json(); } catch { return err("Invalid body"); }
  const problem = validate(p);
  if (problem) return err(problem);

  p.slug = slugify(p.slug || p.name);
  const row = productToRow(p);
  try {
    const res = await env.DB.prepare(
      `UPDATE products SET slug=?, name=?, brand=?, category=?, subcategory=?, price=?, old_price=?, badge=?,
        rating=?, rating_count=?, sizes=?, colors=?, variants=?, images=?, description=?, features=?, active=?,
        sort_order=?, updated_at=datetime('now') WHERE id=?`
    ).bind(row.slug, row.name, row.brand, row.category, row.subcategory, row.price, row.old_price, row.badge,
      row.rating, row.rating_count, row.sizes, row.colors, row.variants, row.images, row.description, row.features,
      row.active, row.sort_order, id).run();
    if (!res.meta.changes) return err("Product not found", 404);
    const fresh = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
    return json({ ok: true, product: rowToProduct(fresh) });
  } catch (e) {
    return err("Update failed: " + (e?.message || e), 500);
  }
}

export async function onRequestDelete({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  const res = await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  if (!res.meta.changes) return err("Product not found", 404);
  return json({ ok: true });
}
