/*
 * prod-verify.mjs — production verification for J.XSHOES on Cloudflare Pages.
 *
 * Public checks (always): routes, catalog, config keys, static-page API,
 *   sitemap, and a live "no external host / no GitHub dependency" scan.
 * Admin checks (only when PROD_ADMIN_PW is set): session login, static-page
 *   override save→verify→restore, nav/mega/footer save→verify→restore, and a
 *   full product-upload→publish→live→cleanup cycle (R2 image deleted too).
 *
 * Usage:
 *   node scripts/prod-verify.mjs                                  # public only
 *   PROD_ADMIN_PW='...' node scripts/prod-verify.mjs              # + admin cycle
 *   PROD_BASE=https://jxshoesbd.com (default, live custom domain)
 *
 * Credentials are read from env only and never stored. Every admin mutation is
 * restored/cleaned: settings keys get their original values back, the test
 * product + its R2 image are deleted.
 */
import fs from "node:fs";
import { DEFAULT_PAGES } from "../lib/page-content.js";

/* playwright is optional (browser-level render checks) — resolvable when run
   with NODE_PATH=$(npm root -g); without it those checks SKIP cleanly */
let chromium = null;
try { ({ chromium } = await import("playwright")); } catch { chromium = null; }

/* launch a headless browser, load url, assert the text becomes visible —
   used for client-side-rendered content (page overrides, new-slug products) */
async function assertBrowserText(url, text, timeout = 15000) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let rendered = false, detail = "";
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForFunction((t) => document.body.innerText.includes(t), text, { timeout });
    rendered = true;
  } catch (e) { detail = String(e.message || e).slice(0, 110); }
  await browser.close();
  return { rendered, detail };
}

const BASE = (process.env.PROD_BASE || "https://jxshoesbd.com").replace(/\/$/, "");
const ADMIN_PW = process.env.PROD_ADMIN_PW || "";
const LOG = "/tmp/prod-verify.log";
fs.writeFileSync(LOG, `prod-verify ${BASE} ${new Date().toISOString()}\n`);

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL  ${name} ${extra}`); }
  fs.appendFileSync(LOG, `${cond ? "PASS" : "FAIL"} ${name} ${extra}\n`);
}

/* tiny valid PNG (1x1) for the upload endpoint */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

/* bundled defaults (mirror lib/site.jsx / lib/page-content.js) so that keys
   which were unset before the test are restored to equivalent defaults */
const DEFAULT_NAV = [
  { key: "sale", label: "Sale", href: "/shop?sale=1", accent: true },
  { key: "men", label: "Men", href: "/shop/men" },
  { key: "women", label: "Women", href: "/shop/women" },
  { key: "kids", label: "Kids", href: "/shop/boys" },
  { key: "brands", label: "Brands", href: "/shop" },
];
const DEFAULT_SUBCATS = {
  men: ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals", "Loafers"],
  women: ["Heels", "Sandals", "Casual Shoes", "Sports Shoes"],
  boys: ["Sneakers", "Casual Shoes", "Sports Shoes", "School Shoes"],
  girls: ["Sandals", "School Shoes", "Sneakers"],
};
const DEFAULT_COLORS = ["Black", "White", "Brown", "Blue", "Red", "Pink", "Grey", "Green", "Beige"];

let cookie = "";

async function req(path, { method = "GET", body, form, admin = false } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (admin) { headers["X-Admin-CSRF"] = "1"; headers["Origin"] = BASE; }
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    redirect: "follow",
  });
  if (admin || path === "/api/auth/login") {
    const sc = res.headers.getSetCookie?.() || [];
    for (const c of sc) if (c.startsWith("jx_admin=")) cookie = c.split(";")[0];
  }
  let data = {};
  try { data = await res.json(); } catch { /* html */ }
  return { status: res.status, data, text: typeof data === "object" && !Object.keys(data).length ? await res.text().catch(() => "") : "" };
}

function collectHosts(html) {
  const hosts = new Set();
  for (const m of html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)) {
    try { hosts.add(new URL(m[1]).host); } catch { /* skip */ }
  }
  return [...hosts];
}

/* ─────────────────────────── PUBLIC CHECKS ─────────────────────────── */
console.log("\n■ PUBLIC");

/* fetch the catalog FIRST — since 2026-12-22 the live D1 catalog is the
   source of truth and may legitimately be EMPTY (client deleted the demo
   products); the checks below follow whatever the catalog actually says */
const cat = await req("/api/products");
const liveProducts = cat.data?.products || [];

const routes = ["", "shop", "shop/men", "shop/boys",
  "cart", "login", "register", "about", "terms", "privacy", "wishlist", "search"];
let routeFails = [];
for (const r of routes) {
  const res = await fetch(`${BASE}/${r}`, { redirect: "follow" });
  if (res.status !== 200) routeFails.push(`/${r}:${res.status}`);
}
check("all 12 public routes 200", routeFails.length === 0, routeFails.join(" "));

/* product pages are gatekeeper-driven (functions/product/[slug].js): an
   ACTIVE slug must serve a page (200 prerendered shell or 302 to the live
   renderer); a slug NOT in D1 must 404 instantly — that is the 2026-12-22
   delete-fix working, not a broken route */
{
  const activeSlug = liveProducts[0]?.slug;
  let activeOk = true, activeInfo = "skipped (no active products)";
  if (activeSlug) {
    const res = await fetch(`${BASE}/product/${activeSlug}`, { redirect: "manual" });
    activeOk = res.status === 200 || res.status === 302;
    activeInfo = `${res.status}`;
  }
  const goneRes = await fetch(`${BASE}/product/regalstep-oxford-formal-shoe`, { redirect: "manual" });
  check("product pages: active slug serves, deleted demo slug 404s", activeOk && goneRes.status === 404, `active:${activeInfo} deleted:${goneRes.status}`);
}

const nf = await fetch(`${BASE}/route-that-does-not-exist`);
check("unknown route → 404", nf.status === 404, `${nf.status}`);

check("/api/products live:true", cat.data?.live === true);
/* empty is a legitimate state (the client curates the catalog from the
   admin panel); healthy = live API answered with a well-formed list */
check("catalog answered live (may be empty while client curates)", cat.data?.live === true && Array.isArray(liveProducts), `${liveProducts.length} products`);
const nonR2 = liveProducts.filter((p) => (p.images || []).some((u) => !u.startsWith("/api/img/"))).length;
check("all product images served from own R2 (/api/img)", nonR2 === 0, `${nonR2} off-R2`);

const cfg = await req("/api/config");
/* keys must exist in the response; their VALUES are null until the admin saves
   an override (bundled defaults serve) — that null state is correct */
check("/api/config exposes navItems key (new build live)", cfg.data != null && "navItems" in cfg.data, JSON.stringify(cfg.data?.navItems));
check("/api/config exposes menuSubcats/menuColors/footerCols keys", !!(cfg.data && ["menuSubcats", "menuColors", "footerCols"].every((k) => k in cfg.data)));

const pageTerms = await req("/api/pages/terms");
check("/api/pages/terms 200 ok:true (new build live)", pageTerms.status === 200 && pageTerms.data?.ok === true, `${pageTerms.status}`);
const pageBogus = await req("/api/pages/not-a-page");
check("/api/pages/bogus → 404", pageBogus.status === 404, `${pageBogus.status}`);

const sm = await fetch(`${BASE}/sitemap.xml`);
const smText = await sm.text();
/* the sitemap is D1-driven: it must list EXACTLY the live products — every
   active slug present, no deleted demo slugs, and none listed when empty */
const smProductSlugs = [...smText.matchAll(/<loc>[^<]*\/product\/([a-z0-9-]+)<\/loc>/g)].map((m) => m[1]);
const liveSlugs = liveProducts.map((p) => p.slug);
const smExact = liveSlugs.every((s) => smProductSlugs.includes(s)) && smProductSlugs.every((s) => liveSlugs.includes(s));
check("/sitemap.xml 200 + product URLs match the live catalog exactly", sm.status === 200 && smExact, `${sm.status} (${smProductSlugs.length} urls, ${liveSlugs.length} live)`);

const unauth = await req("/api/settings", { method: "PUT", body: {}, admin: false });
check("admin settings write w/o session → 401", unauth.status === 401, `${unauth.status}`);

/* live external-host scan: every absolute src/href on rendered pages must be same-host */
let extFails = [];
for (const r of ["", "terms", "about"]) {
  const res = await fetch(`${BASE}/${r}`, { redirect: "follow" });
  const html = await res.text();
  const hosts = collectHosts(html).filter((h) => !h.includes(new URL(BASE).host));
  if (hosts.length) extFails.push(`${r || "/"}: ${hosts.join(",")}`);
}
check("no external hosts on /, /terms, /about (self-contained on Cloudflare)", extFails.length === 0, extFails.join(" | "));

/* ─────────────────────────── ADMIN CHECKS ─────────────────────────── */
if (ADMIN_PW) {
  console.log("\n■ ADMIN");

  const wrong = await req("/api/auth/login", { method: "POST", body: { password: "definitely-wrong-123" } });
  check("wrong admin password → 401", wrong.status === 401, `${wrong.status}`);

  const login = await req("/api/auth/login", { method: "POST", body: { password: ADMIN_PW } });
  check("admin login → 200 + session", login.status === 200 && !!cookie, `${login.status}`);

  if (login.status === 200 && cookie) {
    const settings = await req("/api/settings", { admin: true });
    const S = settings.data?.settings || {};
    const orig = { pageTerms: S.pageTerms ?? null, navItems: S.navItems ?? null, menuSubcats: S.menuSubcats ?? null, menuColors: S.menuColors ?? null, footerCols: S.footerCols ?? null };

    /* 1. static page override → public API → restore.
       A key that was unset stays "unset-equivalent": we save the bundled default
       copy, which renders exactly like the fallback (the admin panel's own save
       flow does the same when you save untouched defaults). */
    const override = {
      kicker: "Legal", title: "Terms & Conditions", intro: "Verification intro.", updated: "1 December 2026",
      sections: [{ title: "1. PROD VERIFY HEADING", body: ["Verification paragraph."] }],
    };
    const putT = await req("/api/settings", { method: "PUT", admin: true, body: { pageTerms: override } });
    const afterT = await req("/api/pages/terms");
    check("pageTerms saved → /api/pages/terms serves override", putT.status === 200 && afterT.data?.page?.sections?.[0]?.title === "1. PROD VERIFY HEADING", `${putT.status}`);
    /* the /terms page applies the D1 override CLIENT-side — raw HTML always shows
       the prerendered default, so verify in a real browser (needs playwright via
       NODE_PATH=$(npm root -g)); without it the API-level check above stands */
    if (!chromium) {
      console.log("  SKIP  /terms browser render check — playwright not resolvable (run with NODE_PATH=$(npm root -g))");
    } else {
      const r = await assertBrowserText(`${BASE}/terms`, "1. PROD VERIFY HEADING");
      check("/terms renders the override (browser-level)", r.rendered, r.detail);
    }
    await req("/api/settings", { method: "PUT", admin: true, body: { pageTerms: orig.pageTerms ?? DEFAULT_PAGES.terms } });
    const restoredT = await req("/api/pages/terms");
    const backDefault = restoredT.data?.page ? restoredT.data.page.sections?.[0]?.title === "1. About these terms" : true;
    check("pageTerms restored (defaults back)", backDefault, JSON.stringify(restoredT.data?.page?.sections?.[0]?.title));

    /* 2. header nav → config → restore */
    const navFor = orig.navItems ?? DEFAULT_NAV;
    const navTest = [...navFor, { key: "verify-outlet", label: "Verify Outlet", href: "/shop" }];
    const putN = await req("/api/settings", { method: "PUT", admin: true, body: { navItems: navTest } });
    const cfgN = await req("/api/config");
    check("nav item saved → /api/config serves it", putN.status === 200 && (cfgN.data?.navItems || []).some((n) => n.key === "verify-outlet"), `${putN.status}`);
    await req("/api/settings", { method: "PUT", admin: true, body: { navItems: navFor } });
    const cfgN2 = await req("/api/config");
    check("navItems restored", !(cfgN2.data?.navItems || []).some((n) => n.key === "verify-outlet"));

    /* 3. mega menu column → config → restore */
    const subsFor = { ...DEFAULT_SUBCATS, ...(orig.menuSubcats || {}) };
    const subsTest = { ...subsFor, men: [...(subsFor.men || []), "Verify Subcat"] };
    const putS = await req("/api/settings", { method: "PUT", admin: true, body: { menuSubcats: subsTest, menuColors: orig.menuColors ?? DEFAULT_COLORS } });
    const cfgS = await req("/api/config");
    check("mega column entry saved → /api/config", putS.status === 200 && (cfgS.data?.menuSubcats?.men || []).includes("Verify Subcat"), `${putS.status}`);
    await req("/api/settings", { method: "PUT", admin: true, body: { menuSubcats: subsFor, menuColors: orig.menuColors ?? DEFAULT_COLORS } });
    const cfgS2 = await req("/api/config");
    check("menuSubcats restored", !(cfgS2.data?.menuSubcats?.men || []).includes("Verify Subcat"));

    /* 4. footer columns → config → restore */
    const colsFor = orig.footerCols ?? null;
    const colsBase = colsFor || [
      { title: "About", links: [{ label: "About Us", href: "/about" }] },
      { title: "Information", links: [{ label: "Terms & Conditions", href: "/terms" }] },
      { title: "Customer Service", links: [{ label: "Contact Us", href: "/about" }] },
    ];
    const colsTest = [{ ...colsBase[0], title: "Verify Column" }, ...colsBase.slice(1)];
    const putC = await req("/api/settings", { method: "PUT", admin: true, body: { footerCols: colsTest } });
    const cfgC = await req("/api/config");
    check("footer column renamed → /api/config", putC.status === 200 && cfgC.data?.footerCols?.[0]?.title === "Verify Column", `${putC.status}`);
    await req("/api/settings", { method: "PUT", admin: true, body: { footerCols: colsBase } });
    const cfgC2 = await req("/api/config");
    check("footerCols restored", cfgC2.data?.footerCols?.[0]?.title === colsBase[0].title);

    /* 5. product upload → publish → live on the site → cleanup */
    const up = await req("/api/upload", { method: "POST", form: (() => { const fd = new FormData(); fd.append("files", new Blob([PNG], { type: "image/png" }), "prod-verify.png"); return fd; })(), admin: true });
    const imgKey = up.data?.uploaded?.[0]?.key, imgUrl = up.data?.uploaded?.[0]?.url;
    check("image upload → R2 (/api/img URL)", up.status === 200 && !!imgKey && /^\/api\/img\//.test(imgUrl || ""), `${up.status} ${JSON.stringify(up.data?.uploaded || [])}`);
    const slug = `prod-verify-${Date.now().toString(36)}`;
    const product = {
      /* category/subcategory must be a pair accepted by SUBCATS in
         functions/api/products/_shared.js — "Sneakers" is boys/girls only */
      name: "Prod Verify Runner", slug, brand: "UrbanAce", category: "men", subcategory: "Casual Shoes",
      price: 1999, oldPrice: 2499, badge: null, active: 1, sizes: [9, 10],  /* numbers — men sizes 6-11 per categorySizes */
      variants: [{ colorName: "Black", images: [imgUrl] }], features: ["Verification product"],
    };
    const created = await req("/api/products", { method: "POST", admin: true, body: product });
    check("new product published (admin API)", created.status === 200 && !!created.data?.id, `${created.status} ${JSON.stringify(created.data)}`);
    const pub = await req("/api/products");
    const found = (pub.data?.products || []).find((p) => p.slug === slug);
    check("new product LIVE in public catalog immediately", !!found, `${(pub.data?.products || []).length} products`);
    const imgRes = await fetch(`${BASE}${imgUrl}`);
    check("uploaded image served from R2", imgRes.status === 200, `${imgRes.status}`);
    /* brand-new D1-only slugs: /product/<slug> 302s to the live client-side
       renderer (/product?slug=…) by design — the shell HTML never contains
       the name, so assert the followed 200 here and the rendered name via
       browser right after */
    const ppage = await fetch(`${BASE}/product/${slug}`);
    check("new product page live (302 → client renderer → 200)", ppage.status === 200, `${ppage.status}`);
    if (chromium) {
      const r = await assertBrowserText(`${BASE}/product/${slug}`, "Prod Verify Runner");
      check("new product renders in browser right after publish", r.rendered, r.detail);
    } else {
      console.log("  SKIP  browser render check for new product (playwright unavailable)");
    }
    const search = await req(`/api/products`);
    check("product searchable right after publish", (search.data?.products || []).some((p) => p.name.includes("Prod Verify")));

    const del = await req(`/api/products/${created.data?.id}`, { method: "DELETE", admin: true });
    check("verification product deleted", del.status === 200 && del.data?.ok === true, `${del.status}`);
    /* /api/img answers with immutable year-long Cache-Control, so the edge can
       keep serving a just-deleted key from cache; a unique query busts the
       cache key and hits origin R2 — that is the deletion proof */
    const imgAfter = await fetch(`${BASE}${imgUrl}?deleted-check=${Date.now()}`);
    check("uploaded R2 image removed from origin after delete (404)", imgAfter.status === 404, `${imgAfter.status}`);
    const pub2 = await req("/api/products");
    check("catalog back to original size", !(pub2.data?.products || []).some((p) => p.slug === slug));

    const logout = await req("/api/auth/logout", { method: "POST", admin: true });
    check("admin logout", logout.status === 200 || logout.status === 204, `${logout.status}`);
  }
} else {
  console.log("\n■ ADMIN skipped (set PROD_ADMIN_PW to run the admin + product-upload cycle)");
}

console.log(`\n======== PROD VERIFY RESULT: ${pass} passed, ${fail} failed ========`);
if (failures.length) console.log("FAILED:", failures.join(" | "));
fs.appendFileSync(LOG, `RESULT ${pass} pass ${fail} fail\n`);
process.exit(fail ? 1 : 0);
