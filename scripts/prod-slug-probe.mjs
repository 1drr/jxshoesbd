/*
 * prod-slug-probe.mjs — verify the auto-slug behavior on PRODUCTION
 * (2026-12-23 (e): the product forms no longer send a slug; the API derives
 * it from the name, dedups -2/-3…, and falls back to product-<stamp> for
 * non-ASCII-only names).
 *
 * Non-destructive: probe products are created with active:false (never visible
 * on the storefront), reference a phantom /api/img key (no R2 writes), and are
 * deleted at the end. The catalog is verified back to its pre-probe state.
 *
 * Usage: PROD_ADMIN_PW=<client password> node scripts/prod-slug-probe.mjs
 */
const BASE = process.env.BASE || "https://jxshoesbd.com";
const PW = process.env.PROD_ADMIN_PW;
if (!PW) { console.error("PROD_ADMIN_PW is required"); process.exit(1); }

let pass = 0, fail = 0;
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name} ${extra}`); }
};

const jar = [];
const H = { "Content-Type": "application/json", "Origin": BASE };
const call = async (path, opts = {}) => {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { ...H, "X-Admin-CSRF": "1", ...(opts.headers || {}), ...(jar.length ? { Cookie: jar.join("; ") } : {}) },
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) jar.push(setCookie.split(";")[0]);
  let body = null;
  try { body = await res.json(); } catch { /* non-JSON */ }
  return { status: res.status, body };
};

const mk = (name) => ({
  name, brand: "StepMax", category: "men", subcategory: "Sports Shoes",
  price: 1999, active: false, description: "slug probe", features: [], sizes: [40],
  variants: [{ colorName: "Black", colorHex: "#171717", images: ["/api/img/slug-probe-phantom.jpg"], sizes: [40] }],
});

console.log(`■ Production slug probe → ${BASE}`);
const login = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ password: PW }) });
check("login", login.status === 200 && login.body.ok, login.status);
const pre = await call("/api/products?all=1");
check("login + list works", pre.status === 200 && pre.body.ok, pre.status);

const a = await call("/api/products", { method: "POST", body: JSON.stringify(mk("Dedup Probe Runner")) });
const b = await call("/api/products", { method: "POST", body: JSON.stringify(mk("Dedup Probe Runner")) });
const c = await call("/api/products", { method: "POST", body: JSON.stringify(mk("বাংলা প্রোব জুতা")) });
check("no-slug POST → ok with slug from name", a.status === 200 && a.body.slug === "dedup-probe-runner", JSON.stringify(a.body));
check("same name again → -2 suffix (no 409)", b.status === 200 && b.body.slug === "dedup-probe-runner-2", JSON.stringify(b.body));
check("Bengali-only name → product-<stamp> fallback", c.status === 200 && /^product-/.test(c.body.slug || ""), JSON.stringify(c.body));

let renamedSlug = null;
if (b.body.id) {
  const cur = (await call("/api/products?all=1")).body.products.find((p) => p.id === b.body.id);
  const put = await call(`/api/products/${b.body.id}`, { method: "PUT", body: JSON.stringify({ ...cur, name: "Dedup Probe Renamed" }) });
  renamedSlug = put.body?.product?.slug;
}
check("rename keeps slug (URL stability)", renamedSlug === "dedup-probe-runner-2", JSON.stringify(renamedSlug));

/* cleanup: back to the pre-probe catalog state */
for (const r of [a, b, c]) if (r.body?.id) await call(`/api/products/${r.body.id}`, { method: "DELETE" });
const post = await call("/api/products?all=1");
const leftover = (post.body.products || []).filter((p) => /dedup-probe|বাংলা প্রোব/i.test(p.name + " " + p.slug));
check("cleanup: zero probe products remain", leftover.length === 0, JSON.stringify(leftover.map((p) => p.slug)));
check("catalog back to pre-probe count", (post.body.products || []).length === (pre.body.products || []).length);

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
