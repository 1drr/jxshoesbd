/*
 * Generate public/_routes.json so Cloudflare Pages serves the prerendered
 * /product/<slug> pages directly (fast + SEO), while only admin-created
 * slugs (D1-only) invoke functions/product/[slug].js for the redirect.
 * Run before build: node scripts/gen-routes.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync("/home/z/my-project/jxshoesbd/data/products.js", "utf8");
const slugs = [...src.matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]);

const routes = {
  version: 1,
  include: ["/api/*", "/product/*", "/sitemap.xml"],
  exclude: [...new Set(slugs)].map((s) => `/product/${s}`),
};

writeFileSync("/home/z/my-project/jxshoesbd/public/_routes.json", JSON.stringify(routes, null, 2) + "\n");
console.log(`Wrote public/_routes.json — exclude ${routes.exclude.length} prerendered slugs`);
