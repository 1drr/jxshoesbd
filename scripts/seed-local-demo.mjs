/*
 * seed-local-demo.mjs — seed the LOCAL D1 (wrangler pages dev) from the bundled
 * demo catalog in data/products.js + the client's settings baseline.
 *
 * Why this exists (2026-12-22): scripts/seed-prep.mjs seeded local D1 from the
 * PRODUCTION catalog, but production D1 is now legitimately empty (the client
 * deleted every demo product through the admin panel) — so local environments
 * need a self-contained seed for e2e runs. The demo catalog is identical to
 * what production had before the client's deletions (ids preserved from the
 * 2026-12-08 migration), so e2e expectations (e.g. stepmax-air-runner) hold.
 *
 * Usage:
 *   node scripts/seed-local-demo.mjs /tmp/d1-demo-seed.sql
 *   npx wrangler d1 execute jxshoes-db --local --file /tmp/d1-demo-seed.sql
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] || "/tmp/d1-demo-seed.sql";

/* data/products.js is ESM without package "type":"module" — evaluate it as a
   CommonJS module after stripping the export keywords (it has no imports),
   then hand the top-level names to module.exports. */
const src = fs.readFileSync(path.join(ROOT, "data/products.js"), "utf8")
  .replace(/^export\s+/gm, "")
  .concat("\n;module.exports = { PRODUCTS, BRANDS, CATEGORIES, CATEGORY_META, getProduct, discountPct };\n");
const mod = { exports: {} };
new Function("module", "exports", src)(mod, mod.exports);
const { PRODUCTS } = mod.exports;

const esc = (s) => String(s).replace(/'/g, "''");
const J = (v) => `'${esc(JSON.stringify(v))}'`;

const rows = PRODUCTS.map((p) => {
  /* the admin API requires ≥1 variant per product (validate() in
     functions/api/products/_shared.js) — synthesize one per color when the
     bundled demo entry only carries a colors list, so every seeded row can be
     edited/toggled from the admin panel like real production rows. */
  const rawVariants = p.variants?.length
    ? p.variants
    : (p.colors || []).map((c) => ({ colorName: c.name, colorHex: c.hex, images: p.images || [], sizes: p.sizes || [] }));
  const variants = rawVariants.map((v) => ({
    colorName: v.colorName, colorHex: v.colorHex, images: v.images || [], sizes: v.sizes || [],
  }));
  const colors = variants.length ? variants.map((v) => ({ name: v.colorName, hex: v.colorHex })) : p.colors || [];
  const images = p.images && p.images.length ? p.images : (variants.find((v) => v.images.length)?.images || []);
  return `(${p.id}, '${esc(p.slug)}', '${esc(p.name)}', '${esc(p.brand)}', '${esc(p.category)}', '${esc(p.subcategory)}', ${Math.round(p.price)}, ${p.oldPrice ? Math.round(p.oldPrice) : "NULL"}, ${p.badge ? `'${esc(p.badge)}'` : "NULL"}, ${Number(p.rating) || 4.2}, ${Math.round(p.ratingCount) || 0}, ${J(p.sizes || [])}, ${J(colors)}, ${J(variants)}, ${J(images)}, '${esc(p.description || "")}', ${J(p.features || [])}, ${p.active === false ? 0 : 1}, ${Math.round(p.sortOrder) || 0})`;
});

/* settings baseline: the client's EU size ranges (2026-12-09; babies added
   2026-12-22) + shipping */
const settings = {
  categorySizes: { men: [36, 37, 38, 39, 40, 41, 42, 43, 44], women: [35, 36, 37, 38, 39, 40, 41, 42, 43, 44], boys: Array.from({ length: 26 }, (_, i) => 15 + i), girls: Array.from({ length: 22 }, (_, i) => 15 + i), babies: Array.from({ length: 8 }, (_, i) => 15 + i) },
  shipping: { dhaka: 60, outside: 120, freeOver: 2000 },
};

const sql = `-- local demo seed (generated, do not edit) — ${PRODUCTS.length} products + settings
DELETE FROM products;
${`INSERT INTO products (id, slug, name, brand, category, subcategory, price, old_price, badge, rating, rating_count, sizes, colors, variants, images, description, features, active, sort_order) VALUES\n${rows.join(",\n")};`}
DELETE FROM settings WHERE key IN ('categorySizes','shipping');
INSERT INTO settings (key, value) VALUES
 ('categorySizes', '${esc(JSON.stringify(settings.categorySizes))}'),
 ('shipping', '${esc(JSON.stringify(settings.shipping))}');
`;

fs.writeFileSync(OUT, sql);
console.log(`Wrote ${OUT} — ${PRODUCTS.length} products, categorySizes (client EU ranges) + shipping`);
