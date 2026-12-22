/*
 * /product/<slug> gatekeeper (2026-12-22 rewrite).
 *
 * D1 is the source of truth for what the storefront serves, so EVERY
 * /product/* request passes through here (no _routes.json exclusions):
 *   - slug active in D1 + prerendered static page exists → serve that page
 *     (fast + SEO shell; ProductDetail hydrates to live D1 data client-side);
 *   - slug active in D1 but created after the last build (no static page) →
 *     redirect to the live client-side product page;
 *   - slug NOT in D1 (deleted or inactive) → 404 immediately — an admin
 *     delete must remove the page from the live site without a rebuild.
 * On a D1 hiccup we fail open (serve the static page / redirect) so the store
 * stays up; the storefront catalog itself never falls back to demo data.
 */
export async function onRequestGet({ request, env, params }) {
  const slug = String(params.slug || "");
  const url = new URL(request.url);
  const live = new URL(`/product?slug=${encodeURIComponent(slug)}`, url);

  if (!/^[a-z0-9-]+$/.test(slug)) return notFound(env, url);

  if (env.DB) {
    try {
      const row = await env.DB.prepare("SELECT id FROM products WHERE slug = ? AND active = 1").bind(slug).first();
      if (!row) return notFound(env, url);
    } catch {
      /* DB hiccup: fail open below — the shell still hydrates to live data */
    }
  }

  /* serve the prerendered page when this build has one */
  if (env.ASSETS) {
    try {
      const asset = await env.ASSETS.fetch(url.toString());
      if (asset && asset.status === 200) return asset;
    } catch { /* fall through to the redirect */ }
  }

  /* no prerendered page (admin-created slug or missing asset) → live query page */
  return Response.redirect(live.toString(), 302);
}

async function notFound(env, url) {
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "strict-origin-when-cross-origin" };
  if (env.ASSETS) {
    try {
      const page = await env.ASSETS.fetch(new URL("/404.html", url).toString());
      if (page && page.status === 200) return new Response(page.body, { status: 404, headers });
    } catch { /* fall through */ }
  }
  return new Response("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
