/*
 * Generate public/_routes.json for Cloudflare Pages.
 *
 * /product/* is routed through the functions/product/[slug].js gatekeeper on
 * EVERY slug (prerendered ones included): the function checks D1 and serves
 * the prerendered static page only while the product is active there — so an
 * admin delete 404s the page immediately, without a rebuild. Excluding the
 * prerendered slugs (the pre-2026-12-22 behavior) served them straight from
 * the bundle and deleted products kept rendering forever.
 * Run before build: node scripts/gen-routes.mjs
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* repo-relative paths — works from any checkout (was hardcoded to one sandbox path) */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const routes = {
  version: 1,
  include: ["/api/*", "/product/*", "/sitemap.xml"],
  exclude: [],
};

writeFileSync(path.join(ROOT, "public/_routes.json"), JSON.stringify(routes, null, 2) + "\n");
console.log("Wrote public/_routes.json — all /product/* slugs gated by the D1 function");
