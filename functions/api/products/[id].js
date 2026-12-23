import { json, err, requireAdmin, csrfOK, rowToProduct, productToRow, logAdmin } from "../_lib.js";
import { slugify, uniqueSlug, validate } from "./_shared.js";

export async function onRequestPut({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);

  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  let p;
  try { p = await request.json(); } catch { return err("Invalid body"); }
  /* same validation as create (audit H3): category allowlist, slug regex, sizes, cover */
  const problem = validate(p);
  if (problem) return err(problem);

  p.slug = await uniqueSlug(env, slugify(p.slug || p.name), id);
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
    await logAdmin(env, "product.update", row.slug, row.name, request);
    const fresh = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
    return json({ ok: true, product: rowToProduct(fresh) });
  } catch (e) {
    if (String(e?.message || e).includes("UNIQUE")) return err("A product with this slug already exists", 409);
    return err("Update failed: " + (e?.message || e), 500);
  }
}

/* collect every /api/img/<key> referenced by a product row */
function imageKeys(row) {
  const keys = new Set();
  const pick = (arr) => {
    for (const u of arr || []) {
      const m = /^\/api\/img\/([a-z0-9][a-z0-9-]*\.(?:jpg|png|webp|gif|avif))$/i.exec(String(u));
      if (m) keys.add(m[1]);
    }
  };
  try { pick(JSON.parse(row.images || "[]")); } catch { /* ignore */ }
  try { for (const v of JSON.parse(row.variants || "[]")) pick(v.images); } catch { /* ignore */ }
  return [...keys];
}

/* keys are content-hash deduped across uploads — a file may also be referenced by
   other products. Build the set of keys still in use AFTER this row is gone so
   deletion never breaks another product's images. */
async function keysStillInUse(env, deletedId) {
  const rest = await env.DB.prepare("SELECT images, variants FROM products WHERE id != ?").bind(deletedId).all();
  const used = new Set();
  for (const r of rest.results || []) {
    for (const key of imageKeys(r)) used.add(key);
  }
  return used;
}

export async function onRequestDelete({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  const row = await env.DB.prepare("SELECT slug, name, images, variants FROM products WHERE id = ?").bind(id).first();
  if (!row) return err("Product not found", 404);
  const res = await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  /* best-effort R2 cleanup so deleted products don't leave orphan images (audit M8);
     skip keys that other products still reference (uploads are content-deduped) */
  let cleaned = 0;
  if (env.IMAGES) {
    const inUse = await keysStillInUse(env, id);
    for (const key of imageKeys(row)) {
      if (inUse.has(key)) continue;
      try { await env.IMAGES.delete(key); cleaned++; } catch { /* non-fatal */ }
    }
  }
  await logAdmin(env, "product.delete", row.slug, `${row.name} (${cleaned} image files removed)`, request);
  return json({ ok: true, imagesRemoved: cleaned });
}
