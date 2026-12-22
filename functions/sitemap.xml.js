/* Dynamic sitemap.xml — static pages, category pages + every active product
   slug from D1. */
const BASE = "https://jxshoesbd.com";

export async function onRequestGet({ env }) {
  const paths = ["", "/shop", "/shop/men", "/shop/women", "/shop/boys", "/shop/girls", "/shop/babies", "/about", "/privacy", "/terms", "/login", "/register"];
  const today = new Date().toISOString().slice(0, 10);
  const urls = paths.map(
    (p) => `<url><loc>${BASE}${p || "/"}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${p === "" ? "1.0" : "0.7"}</priority></url>`
  );
  if (env.DB) {
    try {
      const rows = await env.DB.prepare("SELECT slug, updated_at FROM products WHERE active = 1 ORDER BY id DESC").all();
      for (const r of rows.results) {
        const mod = (r.updated_at || today).replace(" ", "T") + "Z";
        urls.push(`<url><loc>${BASE}/product/${r.slug}</loc><lastmod>${mod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
      }
    } catch { /* serve the static part if the DB hiccups */ }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
