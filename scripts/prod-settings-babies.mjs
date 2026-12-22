/*
 * prod-settings-babies.mjs — merge the Babies category into the SAVED
 * production settings rows (menuSubcats, categorySizes). Both rows exist in
 * production D1 with the pre-Babies values, so the new code defaults never
 * apply — this reads the current values, adds the babies entries, and PUTs
 * them back through the admin API (audited in admin_log like any admin save).
 *
 * Usage: PROD_ADMIN_PW='…' [PROD_BASE=https://jxshoesbd.com] \
 *        node scripts/prod-settings-babies.mjs
 */
const BASE = (process.env.PROD_BASE || "https://jxshoesbd.com").replace(/\/$/, "");
const PW = process.env.PROD_ADMIN_PW;
if (!PW) { console.error("usage: PROD_ADMIN_PW='…' node scripts/prod-settings-babies.mjs"); process.exit(1); }

let cookie = "";
async function req(path, { method = "GET", body } = {}) {
  const headers = { "X-Admin-CSRF": "1", Origin: BASE };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (path === "/api/auth/login") {
    for (const c of res.headers.getSetCookie?.() || []) if (c.startsWith("jx_admin=")) cookie = c.split(";")[0];
  }
  let data = {};
  try { data = await res.json(); } catch { /* html */ }
  if (!res.ok || data.ok === false) throw new Error(`${path}: ${res.status} ${data.error || ""}`);
  return data;
}

/* sign in */
await req("/api/auth/login", { method: "POST", body: { password: PW } });
console.log("signed in");

const { settings } = await req("/api/settings");

/* menuSubcats: keep the client's saved lists, add the babies column */
const subcats = { ...settings.menuSubcats };
if (!subcats.babies) {
  subcats.babies = ["Booties", "Soft-sole Shoes", "First Walkers"];
  await req("/api/settings", { method: "PUT", body: { menuSubcats: subcats } });
  console.log("menuSubcats + babies saved:", JSON.stringify(Object.keys(subcats)));
} else {
  console.log("menuSubcats already has babies");
}

/* categorySizes: keep the client's EU charts, add babies EU 15–22 */
const sizes = { ...settings.categorySizes };
if (!sizes.babies) {
  sizes.babies = Array.from({ length: 8 }, (_, i) => 15 + i);
  await req("/api/settings", { method: "PUT", body: { categorySizes: sizes } });
  console.log("categorySizes + babies saved:", JSON.stringify(sizes.babies));
} else {
  console.log("categorySizes already has babies");
}

/* verify through the public config the storefront actually serves */
const cfg = await (await fetch(BASE + "/api/config")).json();
const sub = cfg.menuSubcats || {};
console.log("public /api/config menuSubcats keys:", Object.keys(sub).join(", "));
console.log("babies column live:", JSON.stringify(sub.babies));
console.log("footer (default, unsaved = real store):", JSON.stringify(cfg.footer?.hotline));
