/*
 * seed-prep.mjs — prepare the local preview environment from the live production catalog.
 * 1. GET https://jxshoesbd.pages.dev/api/products  (public, active products with R2 image keys)
 * 2. Download every unique /api/img/<key> into /tmp/seed-imgs (for local-R2 upload via /api/upload)
 *    and the product-level cover images into public/img/products/ (for the static fallback catalog)
 * 3. Write /tmp/d1-seed.sql (products + settings rows) for `wrangler d1 execute --local`
 * 4. Rewrite data/products.js image URLs: CDN -> /img/products/<key> (mapped by slug+index)
 */
import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://jxshoesbd.pages.dev";
const IMG_TMP = "/tmp/seed-imgs"  /* scratch dir; downloads live prod images */;
const PUB_IMG = "./public/img/products";
fs.mkdirSync(IMG_TMP, { recursive: true });
fs.mkdirSync(PUB_IMG, { recursive: true });

const catalog = await (await fetch(`${ORIGIN}/api/products`)).json();
const products = catalog.products;
console.log("prod products:", products.length);

// collect all unique image keys across variants + product images
const keyRe = /^\/api\/img\/([A-Za-z0-9][A-Za-z0-9-]*\.(?:jpg|jpeg|png|webp|gif|avif))$/;
const keys = new Set();
for (const p of products) {
  for (const u of p.images || []) {
    const m = keyRe.exec(u);
    if (m) keys.add(m[1]);
  }
  for (const v of p.variants || []) for (const u of v.images || []) {
    const m = keyRe.exec(u);
    if (m) keys.add(m[1]);
  }
}
console.log("unique R2 keys:", keys.size);

// download each key once
let fail = 0;
for (const key of keys) {
  const dst = path.join(IMG_TMP, key);
  if (fs.existsSync(dst) && fs.statSync(dst).size > 0) continue;
  const res = await fetch(`${ORIGIN}/api/img/${key}`);
  if (!res.ok) { console.log("FAIL", key, res.status); fail++; continue; }
  fs.writeFileSync(dst, Buffer.from(await res.arrayBuffer()));
}
console.log("downloaded to /tmp/seed-imgs, failures:", fail);

// category tile images: use each category's first product cover
const catImg = {};
for (const p of products) if (!catImg[p.category] && p.images?.[0]) catImg[p.category] = p.images[0];
console.log("category tiles:", catImg);

// copy product-level cover images into public/img/products (static fallback + prerendered pages)
const staticSrc = fs.readFileSync("./data/products.js", "utf8");
const slugs = [...staticSrc.matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const mapping = {}; // slug -> [local url, ...]
for (const slug of slugs) {
  const live = bySlug[slug];
  if (!live) { console.log("WARN: static slug not in prod:", slug); mapping[slug] = null; continue; }
  mapping[slug] = (live.images || []).map((u) => {
    const key = keyRe.exec(u)?.[1];
    return key ? `/img/products/${key}` : u;
  });
  for (const u of live.images || []) {
    const key = keyRe.exec(u)?.[1];
    if (!key) continue;
    const src = path.join(IMG_TMP, key);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(PUB_IMG, key));
  }
}
// download category tile images too
for (const [cat, url] of Object.entries(catImg)) {
  const key = keyRe.exec(url)?.[1];
  if (key && fs.existsSync(path.join(IMG_TMP, key))) fs.copyFileSync(path.join(IMG_TMP, key), path.join(PUB_IMG, key));
}
console.log("public/img/products files:", fs.readdirSync(PUB_IMG).length);

// rewrite data/products.js: product images arrays + CATEGORIES tiles
let out = staticSrc;
for (const [slug, urls] of Object.entries(mapping)) {
  if (!urls) continue;
  const prod = bySlug[slug];
  // replace the images: [ ... ] block inside this product's P({...}) — match the block right after this slug
  const slugAt = out.indexOf(`slug: "${slug}"`);
  if (slugAt < 0) continue;
  const imgAt = out.indexOf("images: [", slugAt);
  const endAt = out.indexOf("]", imgAt);
  if (imgAt < 0 || endAt < 0) continue;
  out = out.slice(0, imgAt) + "images: [" + urls.map((u) => `"${u}"`).join(", ") + out.slice(endAt);
}
// category tiles
const tileFor = (cat) => {
  const key = keyRe.exec(catImg[cat] || "")?.[1];
  return key ? `/img/products/${key}` : catImg[cat];
};
out = out.replace(/(slug: "men", name: "Men", img: `)[^`]+(`)/, `$1${tileFor("men")}$2`);
out = out.replace(/(slug: "women", name: "Women", img: `)[^`]+(`)/, `$1${tileFor("women")}$2`);
out = out.replace(/(slug: "boys", name: "Boys", img: `)[^`]+(`)/, `$1${tileFor("boys")}$2`);
out = out.replace(/(slug: "girls", name: "Girls", img: `)[^`]+(`)/, `$1${tileFor("girls")}$2`);
out = out.replace(`const CDN = "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt";\n`, "");
fs.writeFileSync("./data/products.js", out);
console.log("data/products.js rewritten; leftover CDN refs:", (out.match(/z-cdn\.chatglm\.cn/g) || []).length);

// D1 seed SQL: products + settings (shipping + categorySizes from prod)
const q = (s) => s === null || s === undefined ? "NULL" : `'${String(s).replace(/'/g, "''")}'`;
const lines = ["BEGIN TRANSACTION;"];
for (const p of products) {
  const r = {
    slug: p.slug, name: p.name, brand: p.brand, category: p.category, subcategory: p.subcategory,
    price: p.price, old_price: p.oldPrice ?? null, badge: p.badge ?? null,
    rating: p.rating ?? 4.2, rating_count: p.ratingCount ?? 0,
    sizes: JSON.stringify(p.sizes || []), colors: JSON.stringify(p.colors || []),
    variants: JSON.stringify(p.variants || []), images: JSON.stringify(p.images || []),
    description: p.description || "", features: JSON.stringify(p.features || []),
    active: p.active === false ? 0 : 1, sort_order: p.sortOrder ?? 0,
  };
  lines.push(
    `INSERT INTO products (slug,name,brand,category,subcategory,price,old_price,badge,rating,rating_count,sizes,colors,variants,images,description,features,active,sort_order) VALUES (${q(r.slug)},${q(r.name)},${q(r.brand)},${q(r.category)},${q(r.subcategory)},${r.price},${q(r.old_price)},${q(r.badge)},${r.rating},${r.rating_count},${q(r.sizes)},${q(r.colors)},${q(r.variants)},${q(r.images)},${q(r.description)},${q(r.features)},${r.active},${r.sort_order});`
  );
}
const config = await (await fetch(`${ORIGIN}/api/config`)).json();
if (config?.shipping) lines.push(`INSERT INTO settings (key,value) VALUES ('shipping',${q(JSON.stringify(config.shipping))}) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`);
if (catalog.categorySizes && Object.keys(catalog.categorySizes).length) {
  lines.push(`INSERT INTO settings (key,value) VALUES ('categorySizes',${q(JSON.stringify(catalog.categorySizes))}) ON CONFLICT(key) DO UPDATE SET value=excluded.value;`);
}
lines.push("COMMIT;");
fs.writeFileSync("/tmp/d1-seed.sql", lines.join("\n") + "\n");
console.log("seed sql written:", lines.length, "statements");
