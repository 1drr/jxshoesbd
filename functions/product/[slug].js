/*
 * Pretty URLs for admin-created products.
 * Static prerendered /product/<slug> pages are served directly by Cloudflare
 * Pages (static assets take priority). For slugs that only exist in D1
 * (created after the last build), this Function redirects to the live
 * client-side product page, which renders any catalog item.
 */
export async function onRequestGet({ request, env, params }) {
  const slug = String(params.slug || "");
  if (env.DB && /^[a-z0-9-]+$/.test(slug)) {
    try {
      const row = await env.DB.prepare("SELECT id FROM products WHERE slug = ? AND active = 1").bind(slug).first();
      if (row) {
        const target = new URL(`/product?slug=${encodeURIComponent(slug)}`, request.url);
        return Response.redirect(target.toString(), 302);
      }
    } catch { /* fall through to 404 asset */ }
  }
  return env.ASSETS.fetch(new URL("/404.html", request.url).toString());
}
