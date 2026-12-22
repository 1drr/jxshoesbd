/*
 * prod-customer-journey.mjs — end-to-end customer + admin acceptance test on
 * the REAL production domain (jxshoesbd.com), run in a real browser.
 *
 * Phase 1 ADMIN SETUP   : login with the client's admin password, upload an
 *                         image to R2, publish one test product.
 * Phase 2 GUEST JOURNEY  : storefront pages render clean → find the product
 *                         (home + search) → product page → size → Add to Bag
 *                         → cart → checkout → guest COD order → confirmation.
 * Phase 3 ACCOUNT FLOW   : register a customer account → login → checkout
 *                         prefilled → logged-in order → dashboard shows it.
 * Phase 4 ADMIN VERIFY   : browser login → every panel section renders
 *                         (Dashboard, Products, New Product, Orders, Customers,
 *                         Storefront, Pages, Settings) → orders present with
 *                         correct totals → status lifecycle → cleanup
 *                         (delete orders, customer, product; R2 image gone).
 *
 * Every page is monitored for console/page errors. All test data is removed;
 * the only residue is the admin_log audit trail (intended).
 *
 * Usage: PROD_ADMIN_PW='…' [PROD_BASE=https://jxshoesbd.com] \
 *        NODE_PATH=$(npm root -g) node scripts/prod-customer-journey.mjs
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = (process.env.PROD_BASE || "https://jxshoesbd.com").replace(/\/$/, "");
const PW = process.env.PROD_ADMIN_PW;
if (!PW) { console.error("usage: PROD_ADMIN_PW='…' node scripts/prod-customer-journey.mjs"); process.exit(1); }

const SLUG = "journey-test-runner";
const NAME = "Journey Test Runner";
const PHONE = `017${Date.now().toString().slice(-8)}`; /* unique per run, matches /^01\d{9}$/ */

let pass = 0, fail = 0; const failures = [];
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL  ${name} ${extra}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const errors = [];
const newCtx = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`[pageerror ${page.url()}] ` + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") {
      /* guest session checks legitimately 401 (/api/auth/session on account
         and checkout pages while logged out) — Chrome still logs the network
         line; ignore exactly that one, count everything else */
      const t = m.text();
      if (/Failed to load resource.*401/i.test(t)) return;
      errors.push(`[console ${page.url()}] ` + t);
    }
  });
  return { ctx, page };
};

/* ── Phase 1: admin setup (API, real password) ── */
console.log("■ PHASE 1 — ADMIN SETUP");
let productId = 0, imgKey = "";
{
  const { ctx, page } = await newCtx();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  const login = await page.evaluate(async (pw) => (await (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).ok), PW);
  check("admin login (real password)", login);

  const uploaded = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 320; c.height = 320;
    const g = c.getContext("2d");
    g.fillStyle = "#111827"; g.fillRect(0, 0, 320, 320);
    g.fillStyle = "#ec1e24"; g.font = "bold 26px sans-serif"; g.fillText("JOURNEY " + Date.now(), 10, 160);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgb(${Math.random()*255|0},${Math.random()*255|0},${Math.random()*255|0})`; g.fillRect(Math.random()*320|0, Math.random()*320|0, 7, 7); }
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const fd = new FormData();
    fd.append("files", new File([blob], "journey.png", { type: "image/png" }));
    const res = await fetch("/api/upload", { method: "POST", body: fd, headers: { "X-Admin-CSRF": "1" } });
    const d = await res.json();
    return d.ok ? d.uploaded[0] : { error: d.error };
  });
  imgKey = uploaded.key || "";
  check("image upload → R2", !!imgKey, JSON.stringify(uploaded).slice(0, 100));

  const create = await page.evaluate(async (payload) => {
    const r = await fetch("/api/products", { method: "POST", headers: { "X-Admin-CSRF": "1", "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    return { ok: r.ok, d: await r.json() };
  }, {
    slug: SLUG, name: NAME, brand: "StepMax", category: "men", subcategory: "Sports Shoes",
    price: 1899, oldPrice: 2299, badge: "new", rating: 4.6, ratingCount: 5, active: true,
    sizes: [40, 41, 42], variants: [{ colorName: "Journey Black", colorHex: "#111827", images: [uploaded.url], sizes: [40, 41, 42] }],
    description: "Temporary end-to-end journey product. Deleted by the same run.", features: ["E2E verified"],
  });
  productId = create.d?.id || 0;
  check("test product published via admin API", create.ok && productId > 0, JSON.stringify(create.d).slice(0, 100));
  await ctx.close();
}

/* ── Phase 2: guest customer journey (browser) ── */
console.log("\n■ PHASE 2 — GUEST JOURNEY (browser)");
let guestOrder = "";
{
  const { ctx, page } = await newCtx();
  await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
  check("home renders, test product visible instantly", (await page.locator("main").innerText()).toLowerCase().includes(NAME.toLowerCase()));

  /* header search dialog finds it */
  await page.locator("header button[aria-label='Search shoes, bags and more']").first().click();
  await page.waitForTimeout(500);
  await page.locator("input[aria-label='Search for products']").fill("Journey");
  await page.waitForTimeout(700);
  const hit = await page.locator(`div[role='dialog'] a[href*='${SLUG}']`).count();
  check("header search finds the new product", hit >= 1, `${hit}`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  /* product page (D1-only slug → 302 → client renderer) */
  const r = await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  check("product page opens (302 → live renderer)", r.status() === 200 && (await page.locator("h1").first().innerText()).toLowerCase().includes(NAME.toLowerCase()));

  /* add to bag with a size */
  await page.locator("button", { hasText: /^41$/ }).first().click();
  await page.locator("button:has-text('Add to Bag')").click();
  await page.waitForTimeout(600);
  const badge = await page.locator("a[aria-label='Cart'] span").textContent().catch(() => "");
  check("add to bag → cart badge 1", badge.trim() === "1", badge);

  /* cart → checkout */
  await page.goto(BASE + "/cart", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  const cartText = await page.locator("main").innerText();
  check("cart shows the product + subtotal Tk 1,899", cartText.toLowerCase().includes(NAME.toLowerCase()) && cartText.includes("1,899"), "");

  await page.goto(BASE + "/checkout", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  await page.locator("input[placeholder='e.g. Rahim Ahmed']").fill("Guest Journey Buyer");
  await page.locator("input[placeholder='01XXXXXXXXX']").fill(PHONE);
  await page.locator("textarea").fill("House 12, Road 5, Dhanmondi, Dhaka");
  await page.locator("button:has-text('Place Order')").click();
  await page.waitForSelector("h1:has-text('Order Placed')", { timeout: 20000 });
  guestOrder = ((await page.getByText(/JX-\d+-[A-Z0-9]+/).first().textContent()).match(/JX-\d+-[A-Z0-9]+/))?.[0] || "";
  /* subtotal 1899 < freeOver 2000 → dhaka shipping 60 → total 1959 */
  const confText = await page.locator("main").innerText();
  check("guest order placed, totals correct (1,899 + 60 = 1,959)", !!guestOrder && confText.includes("1,959"), guestOrder);
  await ctx.close();
}

/* ── Phase 3: registered customer account flow ── */
console.log("\n■ PHASE 3 — CUSTOMER ACCOUNT FLOW");
let accountOrder = "";
{
  const { ctx, page } = await newCtx();
  await page.goto(BASE + "/register", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(600);
  await page.locator("input[placeholder='e.g. Rahim Ahmed']").fill("Account Journey Buyer");
  await page.locator("input[placeholder='you@example.com']").fill(`journey.${Date.now().toString(36)}@example.com`);
  await page.locator("input[placeholder='01XXXXXXXXX']").fill(PHONE);
  const pwds = page.locator("input[type='password']");
  await pwds.nth(0).fill("Journey-Pass-22");
  await pwds.nth(1).fill("Journey-Pass-22");
  await page.locator("input[type='checkbox']").check();
  await page.locator("button:has-text('Create My Account')").click();
  await page.waitForURL("**/account", { timeout: 15000 });
  await page.waitForTimeout(900);
  check("register → account dashboard", await page.locator("text=Account Journey Buyer").first().isVisible());

  /* buy as a logged-in customer (checkout prefilled from profile) */
  await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.locator("button", { hasText: /^42$/ }).first().click();
  await page.locator("button:has-text('Buy Now')").click();
  await page.waitForURL("**/checkout", { timeout: 15000 });
  await page.waitForTimeout(800);
  const prefilled = await page.locator("input[placeholder='e.g. Rahim Ahmed']").inputValue();
  check("checkout prefilled from account profile", prefilled === "Account Journey Buyer", prefilled);
  await page.locator("textarea").fill("Road 7, Banani, Dhaka");
  await page.locator("button:has-text('Place Order')").click();
  await page.waitForSelector("h1:has-text('Order Placed')", { timeout: 20000 });
  accountOrder = ((await page.getByText(/JX-\d+-[A-Z0-9]+/).first().textContent()).match(/JX-\d+-[A-Z0-9]+/))?.[0] || "";
  check("logged-in customer order placed", !!accountOrder, accountOrder);

  await page.goto(BASE + "/account", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  const dash = await page.locator("main").innerText();
  check("account dashboard lists the order", dash.includes(accountOrder), accountOrder);
  await ctx.close();
}

/* ── Phase 4: admin verification + full panel walkthrough + cleanup ── */
console.log("\n■ PHASE 4 — ADMIN PANEL WALKTHROUGH + CLEANUP");
{
  const { ctx, page } = await newCtx();
  await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  await page.locator("input[type='password']").fill(PW);
  await page.locator("button:has-text('Sign In')").click();
  await page.waitForTimeout(1500);

  /* Dashboard */
  const dash = await page.locator("main").innerText();
  check("admin dashboard renders (revenue + orders + chart)", /Tk/.test(dash) && await page.locator("table").first().isVisible().catch(() => false));

  /* every section renders (labels: Products, Orders, Customers, Storefront,
     Pages & Menu, Settings — substring matching covers the long labels) */
  for (const section of ["Products", "Orders", "Customers", "Storefront", "Pages", "Settings"]) {
    await page.locator(`button:has-text('${section}')`).first().click();
    await page.waitForTimeout(1100);
    const ok = await page.locator("main").innerText().then((t) => t.length > 40).catch(() => false);
    check(`admin section renders: ${section}`, ok);
  }

  /* Add Product editor opens via the panel nav (deep link /admin/new-product) */
  await page.locator("button:has-text('Add Product')").first().click();
  await page.waitForTimeout(1300);
  const editorOk = page.url().includes("/admin/new-product")
    && (await page.locator("h2:has-text('Add New Product')").first().isVisible().catch(() => false));
  check("admin section renders: Add Product (editor)", editorOk, page.url());

  /* Orders: both journey orders present, lifecycle, then delete */
  await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.locator("button:has-text('Orders')").first().click();
  await page.waitForTimeout(1300);
  check("orders list shows both journey orders", await page.locator(`text=${guestOrder}`).first().isVisible() && await page.locator(`text=${accountOrder}`).first().isVisible());

  const row = page.locator("tr", { hasText: guestOrder });
  await row.locator("button:has-text('View')").click();
  await page.waitForTimeout(700);
  const drawer = await page.locator("main").innerText();
  check("order drawer shows items + totals", drawer.includes("1,899") && drawer.includes("1,959"));
  for (const btn of ["Confirm order", "Mark shipped", "Mark delivered"]) {
    await page.locator(`button:has-text('${btn}')`).click().catch(() => {});
    await page.waitForTimeout(900);
  }
  check("status lifecycle pending→delivered works", await page.locator("span:has-text('Delivered')").first().isVisible().catch(() => false));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  /* delete both orders via API (session cookie is in this browser) */
  const deleted = await page.evaluate(async (orders) => {
    const d = await (await fetch("/api/orders")).json();
    let n = 0;
    for (const o of d.orders || []) {
      if (orders.includes(o.order_no)) {
        const r = await fetch(`/api/orders/${o.id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } });
        if (r.ok) n++;
      }
    }
    return n;
  }, [guestOrder, accountOrder]);
  check("both test orders deleted", deleted === 2, `${deleted}/2`);

  /* Customers: journey customer row → delete (API takes ?id=) */
  await page.locator("button:has-text('Customers')").first().click();
  await page.waitForTimeout(1300);
  await page.locator("input[placeholder*='Search by name']").fill("Journey Buyer");
  await page.waitForTimeout(500);
  const custRows = await page.locator("table tbody tr").count();
  check("customers section lists the journey buyer", custRows >= 1, `${custRows} rows`);
  if (custRows >= 1) {
    const r = await page.evaluate(async (phone) => {
      const d = await (await fetch("/api/customers")).json();
      const c = (d.customers || []).find((x) => x.phone === phone);
      if (!c) return false;
      return (await fetch(`/api/customers?id=${c.id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } })).ok;
    }, PHONE);
    check("journey customer deleted", r);
  }

  /* Products: delete the test product (R2 cleanup follows) */
  await page.locator("button:has-text('Products')").first().click();
  await page.waitForTimeout(1200);
  const gone = await page.evaluate(async (id) => {
    const r = await fetch(`/api/products/${id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } });
    return (await r.json());
  }, productId);
  check("test product deleted (+ R2 image removed)", gone.ok === true && gone.imagesRemoved >= 1, JSON.stringify(gone));
  await page.waitForTimeout(600);
  const catalog = await page.evaluate(async (slug) => {
    const d = await (await fetch("/api/products")).json();
    return { live: d.live, count: d.products.length, still: d.products.some((p) => p.slug === slug) };
  }, SLUG);
  check("catalog back to its pre-test state (live, no journey product)", catalog.live === true && !catalog.still, JSON.stringify(catalog));
  await ctx.close();
}

console.log(`\n■ console/page errors overall: ${errors.length}`);
errors.slice(0, 5).forEach((e) => console.log("  " + e.slice(0, 160)));
console.log(`\n======== PROD CUSTOMER JOURNEY: ${pass} passed, ${fail} failed ========`);
if (failures.length) { console.log("FAILED:", failures.join(" · ")); process.exit(1); }
await browser.close();
