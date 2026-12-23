/*
 * e2e-jx.mjs — full functional audit of J.XSHOES running under `wrangler pages dev`
 * (static export + Pages Functions + local D1 + local R2).
 * Covers: storefront journeys, customer accounts, and EVERY admin panel section.
 * Run: NODE_PATH=$(npm root -g) LOCAL_ADMIN_PW=... node e2e-jx.mjs
 */
import fs from "node:fs";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const PW_ADMIN = process.env.LOCAL_ADMIN_PW;
const SHOTS = "/tmp/e2e-shots";
fs.mkdirSync(SHOTS, { recursive: true });

const FONT_BLOCK = (ctx) => ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());

let pass = 0, fail = 0;
const failures = [];
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL  ${name} ${extra}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* unique PNG bytes via canvas (real image for magic-byte checks, never deduped) */
async function uniquePng(page, label) {
  const dataUrl = await page.evaluate((text) => {
    const c = document.createElement("canvas");
    c.width = 320; c.height = 320;
    const g = c.getContext("2d");
    g.fillStyle = "#ec1e24"; g.fillRect(0, 0, 320, 320);
    g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.fillText(text, 20, 160);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgb(${Math.random()*255|0},${Math.random()*255|0},${Math.random()*255|0})`; g.fillRect(Math.random()*300|0, Math.random()*300|0, 6, 6); }
    return c.toDataURL("image/png");
  }, label);
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

const browser = await chromium.launch();
const errors = [];

/* ──────────────────────────── STOREFRONT ──────────────────────────── */
console.log("\n■ STOREFRONT");
{
  /* fresh slate for the per-IP order throttle (5 orders / 10 min) — the suite
     itself posts 3 orders per run, so back-to-back runs would trip it */
  try {
    /* also remove leftover "(Copy)" drafts from crashed earlier runs — a stale
       hidden copy in row 1 breaks the a3 toggle checks */
    execSync("npx wrangler d1 execute jxshoes-db --local --command \"DELETE FROM order_attempts; DELETE FROM login_attempts; DELETE FROM products WHERE name LIKE '%(Copy)%'\"", { cwd: ".", stdio: "ignore" });
  } catch { /* local only */ }
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  FONT_BLOCK(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("storefront pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("storefront console: " + m.text()); });

  // s1 home
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2500);
  const slides = await page.locator('[aria-roledescription="slide"]').count();
  check("s1 home loads with 11 hero slides", slides === 11, `got ${slides}`);
  const live = await page.evaluate(async () => (await (await fetch("/api/products")).json()).live);
  check("s1 catalog live:true (D1)", live === true);
  const brokenImgs = await page.evaluate(() => [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0 && i.src.startsWith(location.origin)).length);
  check("s1 no broken local images on home", brokenImgs === 0, `${brokenImgs} broken`);
  const overflow = await page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
  check("s1 no horizontal overflow 1280", overflow === 0, `${overflow}px`);
  await page.screenshot({ path: SHOTS + "/home-1280.png" });

  // s2 search dialog
  await page.keyboard.press("/");
  await page.waitForTimeout(300);
  await page.keyboard.type("sneaker");
  await page.waitForTimeout(400);
  const results = await page.locator('[role="dialog"] ul li').count();
  check("s2 search dialog live results", results > 0, `${results}`);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/search?q=sneaker");
  await page.waitForTimeout(1200);
  const searchCount = await page.locator("main .grid a, main div.grid a").count();
  check("s2 search results page renders", searchCount > 0, `${searchCount}`);

  // s3 mega menu
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.hover("nav a:has-text('Men')");
  await page.waitForTimeout(400);
  const megaVisible = await page.locator("text=Formal Shoes").first().isVisible();
  check("s3 mega menu opens on hover", megaVisible);
  await page.locator('[role="dialog"], a:has-text("Formal Shoes")').first().click();
  await page.waitForTimeout(800);
  await page.mouse.move(600, 600); // pointer off the nav — close the mega panel

  // s3b kids mega menu carries the Babies column (added 2026-12-22)
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.hover("nav a:has-text('Kids')");
  await page.waitForTimeout(400);
  const babiesCol = await page.locator("text=Booties").first().isVisible().catch(() => false);
  check("s3b kids mega menu has Babies column", babiesCol);
  await page.mouse.move(600, 600); // pointer off the nav — close the mega panel

  // s3c home category tiles: all five, icons loaded (2026-12-22 redesign)
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  {
    const tiles = page.locator("section a[aria-label^='Shop ']");
    const n = await tiles.count();
    let iconsOk = true, babiesTile = false;
    for (let i = 0; i < n; i++) {
      const t = tiles.nth(i);
      const img = t.locator("img");
      if (!(await img.count())) { iconsOk = false; break; }
      if ((await t.getAttribute("aria-label")).startsWith("Shop Babies'")) babiesTile = true;
    }
    check("s3c category tiles: 5 tiles with icons (incl. Babies)", n === 5 && iconsOk && babiesTile, `${n} tiles`);
    const babiesImg = await page.evaluate(async () => {
      const r = await fetch("/img/categories/babies.png");
      return r.status;
    });
    check("s3c babies icon asset serves", babiesImg === 200, String(babiesImg));
  }

  // s3d hero: the modest heels-studio slide (2026-12-22 (d) client complaint
  // replacement) renders; the removed campaign-heels model photo is gone
  {
    const homeHtml = await page.content();
    check("s3d heels-studio hero slide serves", homeHtml.includes("/hero/heels-studio-wide.jpg"));
    check("s3d campaign-heels model photo removed", !homeHtml.includes("campaign-heels"));
    const img = await page.evaluate(async () => (await fetch("/hero/heels-studio-wide.jpg")).status);
    check("s3d heels-studio image asset 200", img === 200, `${img}`);
  }

  // s4 shop filters
  await page.goto(BASE + "/shop", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  const total0 = await page.locator("main .grid > div").count();
  check("s4 /shop renders catalog", total0 >= 30, `${total0}`);
  await page.locator("label:has-text('RegalStep') input").check();
  await page.waitForTimeout(500);
  const regal = await page.locator("main .grid > div").count();
  check("s4 brand filter narrows (RegalStep)", regal > 0 && regal < total0, `${regal}`);
  /* prod catalog drifts as the client edits products — resolve a brand that
     actually has discounted items so filter stacking is really exercised */
  const stackBrand = await page.evaluate(async () => {
    const ps = (await (await fetch("/api/products")).json()).products.filter((p) => p.oldPrice);
    return ps.length ? ps[0].brand : null;
  });
  await page.locator("label:has-text('RegalStep') input").uncheck();
  await page.waitForTimeout(400);
  if (stackBrand) await page.locator(`label:has-text('${stackBrand}') input`).check();
  await page.waitForTimeout(600);
  await page.locator("label:has-text('On Sale Only') input").check();
  await page.waitForTimeout(600);
  const sale = await page.locator("main .grid > div").count();
  const expectedStack = await page.evaluate(async (b) => (await (await fetch("/api/products")).json()).products.filter((p) => p.oldPrice && p.brand === b).length, stackBrand);
  check("s4 sale filter stacks (brand ∩ sale)", !!stackBrand && expectedStack > 0 && sale === expectedStack, `got ${sale}, expected ${expectedStack} (${stackBrand})`);
  const expectedSale = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.filter((p) => p.oldPrice).length);
  await page.goto(BASE + "/shop?sale=1", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  check("s4 /shop?sale=1 shows only discounted", (await page.locator("main .grid > div").count()) === expectedSale);

  // s5 product page + add to cart (stepmax-air-runner exists in BOTH the static
  // catalog and the live D1 — prod-only slugs 409 on /api/orders)
  await page.goto(BASE + "/product/stepmax-air-runner", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1000);
  check("s5 static product page renders", await page.locator("h1:has-text('StepMax Air Runner')").isVisible());
  const sizeBtn = page.locator("button", { hasText: /^9$/ }).first();
  await sizeBtn.click();
  await page.locator("button:has-text('Add to Bag')").click();
  await page.waitForTimeout(400);
  const cartCount = await page.locator("a[aria-label='Cart'] span").textContent().catch(() => "0");
  check("s5 add to bag → cart badge 1", cartCount.trim() === "1", cartCount);
  await page.screenshot({ path: SHOTS + "/product-1280.png" });

  // s6 cart
  await page.goto(BASE + "/cart", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  check("s6 cart shows product", await page.locator("text=StepMax Air Runner").first().isVisible());
  const sub1 = await page.locator("dd:has-text('Tk')").first().textContent();
  check("s6 subtotal Tk 2,999", sub1.includes("2,999"), sub1);
  await page.locator("button:has-text('+')").first().click();
  await page.waitForTimeout(500);
  const summary = await page.locator("aside.h-fit").textContent();
  check("s6 qty+ → subtotal 5,998", summary.includes("5,998"));
  check("s6 free delivery applied over 2,000", summary.includes("FREE"));

  // s7 checkout — REAL order through the API
  await page.goto(BASE + "/checkout", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  await page.locator("input[placeholder='e.g. Rahim Ahmed']").fill("Rahim Ahmed");
  await page.locator("input[placeholder='01XXXXXXXXX']").fill("01712345678");
  await page.locator("textarea").fill("House 12, Road 5, Dhanmondi");
  await page.locator("button:has-text('Place Order')").click();
  await page.waitForSelector("h1:has-text('Order Placed')", { timeout: 15000 });
  const orderNo = (await page.getByText(/JX-\d+-[A-Z0-9]+/).first().textContent()).match(/JX-\d+-[A-Z0-9]+/)?.[0];
  check("s7 real order placed via API", !!orderNo, orderNo || "");
  await page.screenshot({ path: SHOTS + "/checkout-done.png" });
  globalThis.order1 = orderNo;

  // s10 404 (last in this context: a deliberate 404 navigation logs a console 404,
  // so clear the error buffer after it)
  const r404 = await page.goto(BASE + "/definitely-not-a-page", { waitUntil: "domcontentloaded", timeout: 60000 });
  check("s10 unknown route → 404 page", r404.status() === 404 && await page.locator("text=Page Not Found").isVisible());
  errors.length = 0;

  // s11 sitemap (count must track the live catalog, which the client edits)
  const sm = await page.evaluate(async () => (await (await fetch("/sitemap.xml")).text()));
  const activeForSitemap = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.length);
  check("s11 sitemap lists product URLs", (sm.match(/\/product\//g) || []).length === activeForSitemap, `sitemap ${(sm.match(/\/product\//g) || []).length}, active ${activeForSitemap}`);

  // s13 console errors on storefront (clean routes only)
  check("s13 no console/page errors on storefront", errors.length === 0, errors.slice(0, 2).join(" | "));

  // ── mobile pass 390 ──
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  FONT_BLOCK(mctx);
  const mp = await mctx.newPage();
  mp.on("pageerror", (e) => errors.push("mobile pageerror: " + e.message));
  for (const route of ["/", "/shop", "/shop/babies", "/product/stepmax-air-runner", "/cart", "/admin"]) {
    await mp.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 60000 });
    await mp.waitForTimeout(1500);
    const ov = await mp.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
    check(`m-resp no overflow 390 ${route}`, ov === 0, `${ov}px`);
  }
  await mp.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await mp.waitForTimeout(2000);
  await mp.screenshot({ path: SHOTS + "/home-390.png" });
  await mctx.close();

  // ── customer account journey (s8) ──
  const actx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  FONT_BLOCK(actx);
  const ap = await actx.newPage();
  ap.on("pageerror", (e) => errors.push("account pageerror: " + e.message));
  /* unique email per run — the suite must be re-runnable against the same D1
     (a fixed email would fail register on the second run: already exists) */
  const custEmail = `nusrat.e2e.${Date.now().toString(36)}@example.com`;
  await ap.goto(BASE + "/register", { waitUntil: "domcontentloaded", timeout: 60000 });
  await ap.locator("input[placeholder='e.g. Rahim Ahmed']").fill("Nusrat Jahan");
  await ap.locator("input[placeholder='you@example.com']").fill(custEmail);
  await ap.locator("input[placeholder='01XXXXXXXXX']").fill("01912345678");
  const pwds = ap.locator("input[type='password']");
  await pwds.nth(0).fill("secret6");
  await pwds.nth(1).fill("secret6");
  await ap.locator("input[type='checkbox']").check();
  await ap.locator("button:has-text('Create My Account')").click();
  await ap.waitForURL("**/account", { timeout: 10000 });
  await ap.waitForTimeout(800);
  check("s8 register → real session dashboard", await ap.locator("h1:has-text('Hello, Nusrat')").isVisible());
  const sess = await ap.evaluate(async () => (await (await fetch("/api/auth/session")).json()));
  check("s8 session endpoint returns user, no hash", sess.user?.email === custEmail && !JSON.stringify(sess).includes("password_hash"));

  // logged-in order
  await ap.goto(BASE + "/product/velora-classic-pump-heel", { waitUntil: "domcontentloaded", timeout: 60000 });
  await ap.waitForTimeout(800);
  await ap.locator("button", { hasText: /^5$/ }).first().click();
  await ap.locator("button:has-text('Buy Now')").click();
  await ap.waitForURL("**/checkout");
  await ap.waitForTimeout(600);
  const addr = ap.locator("input[placeholder='e.g. Rahim Ahmed']");
  check("s8 checkout prefilled from profile", (await addr.inputValue()) === "Nusrat Jahan");
  await ap.locator("textarea").fill("Flat B2, Road 3, Uttara");
  await ap.locator("button:has-text('Place Order')").click();
  await ap.waitForSelector("h1:has-text('Order Placed')", { timeout: 15000 });
  globalThis.order2 = (await ap.locator("text=JX-").first().textContent()).match(/JX-\d+-[A-Z0-9]+/)?.[0];
  check("s8 logged-in order placed", !!globalThis.order2);

  // my-orders reflects it
  await ap.goto(BASE + "/account", { waitUntil: "domcontentloaded", timeout: 60000 });
  await ap.waitForTimeout(1200);
  check("s8 dashboard lists order", await ap.locator(`text=${globalThis.order2}`).first().isVisible());

  // profile + password change
  await ap.goto(BASE + "/account/profile", { waitUntil: "domcontentloaded", timeout: 60000 });
  await ap.locator("select").nth(1).selectOption("Sylhet");
  await ap.locator("button:has-text('Save Changes')").click();
  await ap.waitForTimeout(800);
  check("s8 profile save → success", await ap.locator("text=Profile updated successfully").isVisible());
  const pwSection = ap.locator("section:has-text('Change Password')");
  await pwSection.locator("input").nth(0).fill("secret6");
  await pwSection.locator("input").nth(1).fill("secret7x");
  await pwSection.locator("input").nth(2).fill("secret7x");
  await pwSection.locator("button:has-text('Update Password')").click();
  await ap.waitForTimeout(800);
  check("s8 password change ok", await ap.locator("text=Password changed successfully").isVisible());
  await ap.locator("button:has-text('Sign Out')").click();
  await ap.waitForTimeout(800);
  await ap.goto(BASE + "/login", { waitUntil: "domcontentloaded", timeout: 60000 });
  await sleep(1200); /* let React hydrate before submitting */
  await ap.locator("input[type='email']").fill(custEmail);
  await ap.locator("input[type='password']").fill("secret6");
  await ap.locator("button:has-text('Sign In')").click();
  await sleep(1500);
  check("s8 old password rejected after change", await ap.locator("text=Incorrect email or password").isVisible());
  await ap.locator("input[type='password']").fill("secret7x");
  await ap.locator("button:has-text('Sign In')").click();
  await ap.waitForURL("**/account", { timeout: 20000 }).catch(async () => {
    /* one retry — hydration under load can swallow the first submit */
    await ap.locator("button:has-text('Sign In')").click().catch(() => {});
    await ap.waitForURL("**/account", { timeout: 20000 });
  });
  check("s8 new password accepted", true);
  await actx.close();

  // s9 wishlist
  {
    const wctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  FONT_BLOCK(wctx);
    const wp = await wctx.newPage();
    await wp.goto(BASE + "/shop", { waitUntil: "domcontentloaded", timeout: 60000 });
    await wp.waitForTimeout(1200);
    await wp.locator("button[aria-label='Add to wishlist']").first().click();
    await wp.goto(BASE + "/wishlist", { waitUntil: "domcontentloaded", timeout: 60000 });
    await wp.waitForTimeout(800);
    check("s9 wishlist persists + renders", await wp.locator("h1:has-text('My Wishlist (1 items)')").isVisible());
    await wctx.close();
  }
  await ctx.close();
}

/* ──────────────────────────── ADMIN PANEL ──────────────────────────── */
console.log("\n■ ADMIN PANEL");
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  FONT_BLOCK(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("admin pageerror: " + e.message));

  // a1 login
  await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(800);
  check("a1 login gate shown", await page.locator("text=Admin Panel").isVisible());
  await page.locator("#admin-pw").fill("wrong-pass-1");
  await page.locator("button:has-text('Sign In')").click();
  await page.waitForTimeout(600);
  check("a1 wrong password rejected", await page.locator("text=Incorrect password").isVisible());
  await page.locator("#admin-pw").fill(PW_ADMIN);
  await page.locator("button:has-text('Sign In')").click();
  await page.waitForSelector("text=Dashboard", { timeout: 10000 });
  await page.waitForTimeout(1200);
  check("a1 login → dashboard", await page.locator("h2:has-text('Dashboard')").isVisible());
  await page.screenshot({ path: SHOTS + "/admin-dashboard.png" });

  // a2 dashboard
  const dashText = await page.locator("main").textContent();
  const activeCount = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.length);
  /* the "Needs action" card renders the count in its own <p> sub — reading
     main.textContent concatenates it with the pending count ("1832 live…") */
  const liveProductsLine = await page.locator("p:has-text('live products')").first().textContent();
  check("a2 active products count matches live catalog", liveProductsLine?.trim() === `${activeCount} live products · pending orders`, `got "${liveProductsLine?.trim()}", expected ${activeCount}`);
  check("a2 revenue + orders present", dashText.toLowerCase().includes("revenue") && dashText.includes("Tk"));
  const bars = await page.locator("div.flex.h-36 > div").count();
  check("a2 7-day chart zero-filled bars", bars === 7, `${bars}`);
  check("a2 recent orders table has rows", (await page.locator("table tbody tr").count()) > 0);

  // a3 products list + filters + toggle
  await page.locator("button:has-text('Products')").first().click();
  await page.waitForTimeout(1200);
  const rows0 = await page.locator("table tbody tr").count();
  const allCount = await page.evaluate(async () => (await (await fetch("/api/products?all=1")).json()).products.length);
  check("a3 products table (all incl. hidden)", rows0 === allCount, `${rows0} vs ${allCount}`);
  await page.screenshot({ path: SHOTS + "/admin-products.png" });
  await page.locator("input[placeholder='Search products…']").fill("Velora Stiletto");
  await page.waitForTimeout(400);
  const rowsQ = await page.locator("table tbody tr").count();
  check("a3 search filters products", rowsQ === 1, `${rowsQ}`);
  await page.locator("input[placeholder='Search products…']").fill("");
  await page.waitForTimeout(300);
  // toggle Live→Hidden on first row, verify storefront no longer lists it
  const firstSlug = await page.locator("table tbody tr").first().locator("td").nth(0).textContent();
  const slugMatch = firstSlug.match(/([a-z0-9-]+)$/)?.[0];
  await page.locator("table tbody tr").first().locator("button:has-text('Live')").click();
  await page.waitForTimeout(1000);
  const pub = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.map((p) => p.slug));
  check("a3 toggle Live→Hidden removes from storefront", !pub.includes(slugMatch), slugMatch);
  await page.locator("table tbody tr").first().locator("button:has-text('Hidden')").click();
  await page.waitForTimeout(1000);
  const pub2 = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.map((p) => p.slug));
  check("a3 toggle back restores product", pub2.includes(slugMatch));

  /* a3d (2026-12-22): deleting a PRERENDERED demo product must 404 its page
     instantly (the D1 gatekeeper) — the old behavior served the stale static
     page forever. The row is POSTed back right after so later checks see it. */
  {
    const delSlug = "tinytoes-girls-everyday-sandal";
    const res = await page.evaluate(async (slug) => {
      const row = (await (await fetch("/api/products?all=1")).json()).products.find((p) => p.slug === slug);
      if (!row) return { error: "row missing" };
      const before = (await (await fetch("/api/products")).json()).products.length;
      const del = await fetch(`/api/products/${row.id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } });
      const after = (await (await fetch("/api/products")).json());
      const page404 = (await fetch(`/product/${slug}`, { redirect: "manual" })).status;
      const sitemap = await (await fetch("/sitemap.xml")).text();
      const back = await fetch("/api/products", { method: "POST", headers: { "X-Admin-CSRF": "1", "Content-Type": "application/json" }, body: JSON.stringify(row) });
      return { delOk: del.ok, before, after: after.products.length, live: after.live, page404, inSitemap: sitemap.includes(`/product/${slug}<`), restored: back.ok };
    }, delSlug);
    check("a3d deleted prerendered product → instant 404 + catalog/sitemap update + restore",
      res.delOk && res.after === res.before - 1 && res.live === true && res.page404 === 404 && !res.inSitemap && res.restored,
      JSON.stringify(res));
  }

  // a4 edit product price (restore value read live — prod price may drift)
  const basePrice = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.find((p) => p.slug === "stepmax-air-runner")?.price);
  await page.locator("input[placeholder='Search products…']").fill("StepMax Air");
  await page.waitForTimeout(400);
  await page.locator("table tbody tr").first().locator("button:has-text('Edit')").click();
  await page.waitForTimeout(600);
  const priceInput = page.locator("label:has-text('Price (Tk) *') input");
  await priceInput.fill("3599");
  /* clear the discount anchor, else the server rejects: old price must stay > price */
  await page.locator("label:has-text('Old price (Tk)') input").fill("");
  await page.locator("button:has-text('Save changes')").click();
  await page.waitForTimeout(1200);
  const pubPrice = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.find((p) => p.slug === "stepmax-air-runner")?.price);
  check("a4 edit price persists to storefront", pubPrice === 3599, `${pubPrice}`);
  // restore
  await page.locator("table tbody tr").first().locator("button:has-text('Edit')").click();
  await page.waitForTimeout(500);
  await page.locator("label:has-text('Price (Tk) *') input").fill(String(basePrice));
  await page.locator("label:has-text('Old price (Tk)') input").fill("3499");
  await page.locator("button:has-text('Save changes')").click();
  await page.waitForTimeout(1000);

  // a5 duplicate
  await page.locator("input[placeholder='Search products…']").fill("StepMax Air");
  await page.waitForTimeout(400);
  await page.locator("table tbody tr").first().locator("button[aria-label^='Duplicate']").click();
  await page.waitForTimeout(1500);
  await page.locator("input[placeholder='Search products…']").fill("(Copy)");
  await page.waitForTimeout(400);
  check("a5 duplicate created (hidden draft)", (await page.locator("table tbody tr").count()) === 1);
  await page.locator("table tbody tr").first().locator("button[aria-label^='Delete']").click();
  await page.waitForTimeout(400);
  await page.locator('div[role="dialog"] button:has-text("Delete")').click(); // confirm dialog
  await page.waitForTimeout(1200);
  check("a5 duplicate deleted", (await page.locator("td:has-text('(Copy)')").count()) === 0);

  // a6 Add Product (full journey with upload)
  await page.locator("button:has-text('Add Product')").first().click();
  await page.waitForTimeout(1000);
  check("a6 editor has no manual slug field (auto from name)", (await page.locator("label:has-text('URL slug')").count()) === 0);
  await page.locator("input[placeholder='e.g. RegalStep Oxford Formal Shoe']").fill("Audit Test Runner Sneaker");
  /* exact text: has-text('Men') would also hit the sidebar "Pages & Menu" (substring) */
  await page.locator("button", { hasText: /^Men$/ }).click();
  await page.locator("label:has-text('Price (Tk) *') input").fill("2450");
  await page.locator("label:has-text('Old price (Tk)') input").fill("2999");
  /* sizes come from the live category chart (men: 36–44 after the 2026-12-09 update) */
  await page.locator("button", { hasText: /^40$/ }).first().click();
  await page.locator("button", { hasText: /^41$/ }).first().click();
  const png = await uniquePng(page, "AUDIT-TEST");
  const fileInput = page.locator("input[type='file']").first();
  await fileInput.setInputFiles({ name: "audit-cover.png", mimeType: "image/png", buffer: png });
  await page.waitForTimeout(2000);
  check("a6 upload lands in editor (COVER badge)", await page.locator("span:has-text('COVER')").first().isVisible());
  await page.screenshot({ path: SHOTS + "/admin-new-product.png" });
  await page.locator("button:has-text('Publish product')").click();
  await page.waitForSelector("text=is live on the storefront", { timeout: 15000 });
  check("a6 publish → success banner", await page.locator("text=is live on the storefront").isVisible());
  const newSlug = "audit-test-runner-sneaker";
  // storefront sees it; D1-only slug redirect works
  const pub3 = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.map((p) => p.slug));
  check("a6 new product live in catalog", pub3.includes(newSlug));
  const redirect = await page.request.get(`${BASE}/product/${newSlug}`, { maxRedirects: 0 });
  check("a6 /product/<new-slug> → 302 to query page", redirect.status() === 302 && (redirect.headers().location || "").includes("/product?slug="), `${redirect.status()}`);
  const qPage = await ctx.newPage();
  await qPage.goto(`${BASE}/product?slug=${newSlug}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await qPage.waitForTimeout(1200);
  check("a6 D1-only product renders on query page", await qPage.locator("h1:has-text('Audit Test Runner')").isVisible());
  // gallery image served from local R2
  const imgOk = await qPage.evaluate(() => { const i = document.querySelector("img"); return i && i.complete && i.naturalWidth > 0; });
  check("a6 uploaded image served from R2", !!imgOk);
  await qPage.close();

  // a6b: delete the audit product via UI → storefront gone + its unique R2 image removed
  await page.locator("button:has-text('Products')").first().click();
  await page.waitForTimeout(1000);
  await page.locator("input[placeholder='Search products…']").fill("Audit Test Runner");
  await page.waitForTimeout(400);
  const auditImgKey = await page.evaluate(async (slug) => {
    const d = await (await fetch("/api/products?all=1")).json();
    const p = d.products.find((x) => x.slug === slug);
    return p ? (p.variants?.[0]?.images?.[0] || "").replace("/api/img/", "") : null;
  }, newSlug);
  await page.locator("table tbody tr").first().locator("button[aria-label^='Delete']").click();
  await page.waitForTimeout(300);
  await page.locator('div[role="dialog"] button:has-text("Delete")').click();
  await page.waitForTimeout(1200);
  check("a6b audit product deleted from list", (await page.locator("td:has-text('Audit Test Runner')").count()) === 0);
  const pub4 = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.map((p) => p.slug));
  check("a6b audit product gone from storefront", !pub4.includes(newSlug));
  const imgAfter = await page.evaluate(async (key) => (await fetch(`/api/img/${key}`)).status, auditImgKey);
  check("a6b product image removed from R2 (404)", imgAfter === 404, `${imgAfter} for ${auditImgKey}`);

  // a6c: auto-slug rules (2026-12-23: slug input removed from the editor)
  const slugProbe = await page.evaluate(async () => {
    const H = { "Content-Type": "application/json", "X-Admin-CSRF": "1" };
    const seeded = (await (await fetch("/api/products")).json()).products[0];
    const img = seeded?.variants?.[0]?.images?.[0];
    const mk = (name) => ({ name, brand: "StepMax", category: "men", subcategory: "Sports Shoes",
      price: 1999, active: true, description: "slug probe", features: [], sizes: [40],
      variants: [{ colorName: "Black", colorHex: "#171717", images: img ? [img] : [], sizes: [40] }] });
    const post = (name) => fetch("/api/products", { method: "POST", headers: H, body: JSON.stringify(mk(name)) }).then((r) => r.json());
    const a = await post("Dedup Probe Runner");
    const b = await post("Dedup Probe Runner");
    const c = await post("বাংলা প্রোব জুতা");
    const list = (await (await fetch("/api/products?all=1")).json()).products;
    const byId = Object.fromEntries(list.map((p) => [p.id, p]));
    /* rename the -2 probe through the API: slug must stay put (URL stability) */
    let renamedSlug = null;
    if (b.ok && byId[b.id]) {
      const put = await (await fetch(`/api/products/${b.id}`, { method: "PUT", headers: H,
        body: JSON.stringify({ ...byId[b.id], name: "Dedup Probe Renamed" }) })).json();
      renamedSlug = put.ok ? put.product?.slug : `PUT ${put.error || ""}`;
    }
    for (const r of [a, b, c]) if (r.ok) await fetch(`/api/products/${r.id}`, { method: "DELETE", headers: H });
    return { first: a.ok ? byId[a.id]?.slug : `POST ${a.error}`,
            second: b.ok ? byId[b.id]?.slug : `POST ${b.error}`,
            bengali: c.ok ? byId[c.id]?.slug : `POST ${c.error}`,
            renamedSlug };
  });
  check("a6c no-slug POST → slug from name", slugProbe.first === "dedup-probe-runner", JSON.stringify(slugProbe.first));
  check("a6c same name again → -2 suffix (no 409)", slugProbe.second === "dedup-probe-runner-2", JSON.stringify(slugProbe.second));
  check("a6c Bengali-only name → product-<stamp> fallback", /^product-/.test(slugProbe.bengali || ""), JSON.stringify(slugProbe.bengali));
  check("a6c rename keeps slug (URL stability)", slugProbe.renamedSlug === "dedup-probe-runner-2", JSON.stringify(slugProbe.renamedSlug));

  // a8 orders
  await page.locator("button:has-text('Orders')").first().click();
  await page.waitForTimeout(1200);
  const orderRows = await page.locator("table tbody tr").count();
  check("a8 orders list shows placed orders", orderRows >= 2, `${orderRows}`);
  check("a8 both real orders present", await page.locator(`text=${globalThis.order1}`).first().isVisible() && await page.locator(`text=${globalThis.order2}`).first().isVisible());
  // status lifecycle on order1: pending → confirmed → shipped → delivered
  const row1 = page.locator("tr", { hasText: globalThis.order1 });
  await row1.locator("button[aria-label^='View'], button:has-text('View')").first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: SHOTS + "/admin-order-drawer.png" });
  for (const [btn, label] of [["Confirm order", "confirmed"], ["Mark shipped", "shipped"], ["Mark delivered", "delivered"]]) {
    await page.locator(`button:has-text('${btn}')`).click();
    await page.waitForTimeout(900);
  }
  check("a8 lifecycle pending→delivered", await page.locator("span:has-text('Delivered')").first().isVisible());
  check("a8 final status has no further actions", await page.locator("text=This order is final").isVisible());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);

  // a8b: invalid transition via direct API (delivered is final)
  const oid = await page.evaluate(async (no) => {
    const d = await (await fetch("/api/orders")).json();
    return d.orders.find((o) => o.order_no === no)?.id;
  }, globalThis.order1);
  const bad = await page.evaluate(async (id) => {
    const r = await fetch(`/api/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json", "X-Admin-CSRF": "1" }, body: JSON.stringify({ status: "pending" }) });
    return r.status;
  }, oid);
  check("a8 server rejects invalid transition (409)", bad === 409, `${bad}`);

  // throwaway order for delete + customer tests (via API)
  const throwNo = await page.evaluate(async () => {
    const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer: { name: "Temp Buyer", phone: "01611111111", address: "Test Street 1", city: "Dhaka" }, payment: "cod", items: [{ slug: "stepmax-air-runner", qty: 1, size: "9", color: "Blue" }] }) });
    return (await r.json()).orderNo;
  });
  check("a8b throwaway order placed", !!throwNo, throwNo || "");
  await page.reload(); await page.waitForTimeout(1200);

  // a9 customers
  await page.locator("button:has-text('Customers')").first().click();
  await page.waitForTimeout(1200);
  check("a9 customers listed after orders", await page.locator("text=Rahim Ahmed").first().isVisible());
  await page.locator("input[placeholder*='Search by name']").fill("Temp Buyer");
  await page.waitForTimeout(400);
  const tempRows = await page.locator("table tbody tr").count();
  check("a9 customer search narrows", tempRows === 1, `${tempRows}`);
  if (tempRows === 1) {
    await page.locator("table tbody tr").first().locator("button:has-text('Delete')").click();
    await page.waitForTimeout(300);
    await page.locator('div[role="dialog"] button:has-text("Delete")').click();
    await page.waitForTimeout(1000);
  }
  check("a9 customer deleted", await page.locator("text=No customers match your search.").isVisible());
  await page.screenshot({ path: SHOTS + "/admin-customers.png" });

  // delete the throwaway order
  await page.locator("button:has-text('Orders')").first().click();
  await page.waitForTimeout(1000);
  if (throwNo) {
    const throwRow = page.locator("tr", { hasText: throwNo });
    await throwRow.locator("button[aria-label^='View'], button:has-text('View')").first().click();
    await page.waitForTimeout(500);
    await page.locator("button:has-text('Delete order permanently')").click();
    await page.waitForTimeout(300);
    await page.locator('div[role="dialog"] button:has-text("Delete")').click();
    await page.waitForTimeout(1000);
    check("a8b throwaway order deleted", (await page.locator(`tr:has-text('${throwNo}')`).count()) === 0);
  }

  // a10 settings
  await page.locator("button:has-text('Settings')").first().click();
  await page.waitForTimeout(1200);
  const sizeInput = page.locator("input[placeholder='Add size']").first(); /* DOM order: men card first */
  await sizeInput.fill("5.5");
  await sizeInput.locator("xpath=..").locator("button:has-text('Add')").click();
  await page.waitForTimeout(300);
  check("a10 size 5.5 added", await page.locator("span", { hasText: /^5\.5/ }).first().isVisible());
  // invalid shipping (freeOver 0) rejected client+server
  await page.locator("label:has-text('Free shipping over (Tk)') input").fill("0");
  await page.locator("button:has-text('Save settings')").click();
  await page.waitForTimeout(600);
  check("a10 freeOver 0 rejected", await page.locator("text=Free-shipping threshold must be between").first().isVisible());
  await page.locator("label:has-text('Free shipping over (Tk)') input").fill("2000");
  await page.locator("label:has-text('Inside Dhaka (Tk)') input").fill("70");
  await page.locator("button:has-text('Save settings')").click();
  await page.waitForTimeout(1000);
  check("a10 settings saved indicator", await page.locator("text=Saved — live on the storefront.").isVisible());
  const cfg = await page.evaluate(async () => (await (await fetch("/api/config")).json()).shipping);
  check("a10 /api/config reflects new fee", cfg.dhaka === 70 && cfg.freeOver === 2000, JSON.stringify(cfg));
  await page.locator("label:has-text('Inside Dhaka (Tk)') input").fill("60");
  await page.locator("button:has-text('Save settings')").click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + "/admin-settings.png" });

  // a11 storefront content admin
  await page.locator("button:has-text('Storefront')").first().click();
  await page.waitForTimeout(1200);
  const slideCards = await page.locator("p:has-text('Hero slide')").count();
  check("a11 hero editor loads bundled 11 slides", slideCards === 11, `${slideCards}`);
  const firstTitle = page.locator("textarea").first();
  await firstTitle.fill("AUDIT HERO\nCHECK");
  await page.locator("button:has-text('Save hero')").click();
  await page.waitForTimeout(1200);
  const homeTitle = await page.evaluate(async () => {
    const d = await (await fetch("/api/config")).json();
    return d.heroSlides?.[0]?.title;
  });
  check("a11 hero save with 11 slides works (cap fixed) + D1 override", homeTitle === "AUDIT HERO\nCHECK", JSON.stringify(homeTitle));
  // promo ticker
  const promoInput = page.locator("input[aria-label='Promo message 1']");
  await promoInput.fill("AUDIT TICKER MESSAGE ONE");
  await page.locator("button:has-text('Save ticker')").click();
  await page.waitForTimeout(1200);
  // brands: add + save
  await page.locator("button:has-text('+ Add brand')").click();
  const brandRow = page.locator("div.grid:has(input[placeholder='UrbanAce'])").last();
  await brandRow.locator("input").nth(0).fill("TestBrand");
  await brandRow.locator("input").nth(1).fill("testbrand");
  await page.locator("button:has-text('Save brands')").click();
  await page.waitForTimeout(1200);
  // footer
  await page.locator("label:has-text('Hotline *') input").fill("09612-999999");
  await page.locator("button", { hasText: /^Save footer$/ }).click(); // exact: "Save footer columns" lives on the same card list
  await page.waitForTimeout(1200);
  const cfg2 = await page.evaluate(async () => (await (await fetch("/api/config")).json()));
  check("a11 promos live", (cfg2.promos || [])[0] === "AUDIT TICKER MESSAGE ONE");
  check("a11 brands live", (cfg2.brands || []).some((b) => b.name === "TestBrand"));
  check("a11 footer live", cfg2.footer?.hotline === "09612-999999");

  // a11-footerCols: footer link columns (audit follow-up)
  await page.locator("input[aria-label='Column 1 title']").fill("Company");
  await page.locator("button:has-text('Save footer columns')").click();
  await page.waitForTimeout(1200);
  const colsCfg = await page.evaluate(async () => (await (await fetch("/api/config")).json()).footerCols);
  check("a11 footer column renamed → /api/config", colsCfg?.[0]?.title === "Company", JSON.stringify(colsCfg?.map((c) => c.title)));
  await page.locator("input[aria-label='Column 1 title']").fill("About");
  await page.locator("button:has-text('Save footer columns')").click();
  await page.waitForTimeout(800);
  const hctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  FONT_BLOCK(hctx);
  const hp = await hctx.newPage();
  await hp.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await hp.waitForTimeout(2000);
  const homeText = await hp.locator("body").textContent();
  check("a11 storefront renders D1 hero title", homeText.includes("AUDIT HERO"));
  check("a11 storefront renders D1 ticker + footer", homeText.includes("AUDIT TICKER MESSAGE ONE") && homeText.includes("09612-999999"));
  await hp.close();
  await hctx.close();
  await page.screenshot({ path: SHOTS + "/admin-storefront.png" });

  // a11b Pages & Menu (audit follow-up): static pages + nav + mega columns
  await page.locator("button:has-text('Pages & Menu')").first().click();
  await page.waitForTimeout(1200);
  // header navigation: add an item, save, verify /api/config
  await page.locator("button:has-text('+ Add nav item')").click();
  await page.locator("input[aria-label='Nav item 6 label']").fill("Outlet");
  await page.locator("input[aria-label='Nav item 6 link']").fill("/shop?sale=1");
  await page.locator("button:has-text('Save navigation')").click();
  await page.waitForTimeout(1200);
  let navCfg = await page.evaluate(async () => (await (await fetch("/api/config")).json()).navItems);
  check("a11b nav item added → /api/config", Array.isArray(navCfg) && navCfg.some((n) => n.label === "Outlet" && n.key === "outlet"), JSON.stringify(navCfg?.map((n) => n.label)));
  // mega menu columns: append a Men subcategory, save both keys with one button
  const menBox = page.locator("textarea[aria-label='men subcategories']");
  const menVal = await menBox.inputValue();
  await menBox.fill(menVal + "\nAudit Subcat");
  await page.locator("button:has-text('Save menu columns')").click();
  await page.waitForTimeout(1200);
  const subsCfg = await page.evaluate(async () => (await (await fetch("/api/config")).json()).menuSubcats);
  check("a11b mega column entry live", (subsCfg?.men || []).includes("Audit Subcat"), JSON.stringify(subsCfg?.men));
  // terms page: edit section 1 title via UI → public API serves the override
  await page.locator("input[aria-label='terms section 1 title']").fill("1. AUDIT TERMS SECTION");
  await page.locator("button:has-text('Save terms page')").click();
  await page.waitForTimeout(1200);
  const termsApi = await page.evaluate(async () => (await (await fetch("/api/pages/terms")).json()).page);
  check("a11b /api/pages/terms serves saved override", termsApi?.sections?.[0]?.title === "1. AUDIT TERMS SECTION", JSON.stringify(termsApi?.sections?.[0]?.title));
  // about page: change first stat via UI → public API serves the override
  await page.locator("input[aria-label='Stat 1 value']").fill("13+");
  await page.locator("button:has-text('Save about page')").click();
  await page.waitForTimeout(1200);
  const aboutApi = await page.evaluate(async () => (await (await fetch("/api/pages/about")).json()).page);
  check("a11b /api/pages/about serves saved override", aboutApi?.stats?.[0]?.value === "13+", JSON.stringify(aboutApi?.stats?.[0]));
  await page.screenshot({ path: SHOTS + "/admin-pages.png" });

  // storefront renders the D1 page overrides + new nav item (fresh context)
  const vctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  FONT_BLOCK(vctx);
  const vp = await vctx.newPage();
  vp.on("pageerror", (e) => errors.push("pages pageerror: " + e.message));
  await vp.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await vp.waitForTimeout(2000);
  check("a11b storefront header shows new nav item", await vp.locator("nav a:has-text('Outlet')").first().isVisible());
  await vp.goto(BASE + "/terms", { waitUntil: "domcontentloaded", timeout: 60000 });
  await vp.waitForTimeout(2000);
  check("a11b /terms renders D1 override", await vp.locator("text=1. AUDIT TERMS SECTION").first().isVisible());
  await vp.goto(BASE + "/about", { waitUntil: "domcontentloaded", timeout: 60000 });
  await vp.waitForTimeout(2000);
  check("a11b /about renders D1 override", (await vp.locator("body").textContent()).includes("13+"));
  await vp.goto(BASE + "/privacy", { waitUntil: "domcontentloaded", timeout: 60000 });
  await vp.waitForTimeout(2000);
  check("a11b /privacy still renders bundled default", await vp.locator("text=Cookies and local storage").first().isVisible());
  const ovOverflow = await vp.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
  check("a11b /terms no horizontal overflow 1280", ovOverflow === 0, `${ovOverflow}px`);
  await vp.close();
  await vctx.close();

  // a11c negative validation + guards
  const neg = await page.evaluate(async () => {
    const put = (body) => fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", "X-Admin-CSRF": "1", Origin: location.origin }, body: JSON.stringify(body) });
    return [
      await put({ navItems: [{ key: "x", label: "X", href: "javascript:alert(1)" }] }).then((r) => r.status),
      await put({ footerCols: Array.from({ length: 5 }, (_, i) => ({ title: "C" + i, links: [{ label: "L", href: "/shop" }] })) }).then((r) => r.status),
      await put({ pageTerms: { title: "T", sections: [] } }).then((r) => r.status),
      await put({ menuSubcats: { men: Array.from({ length: 13 }, (_, i) => "S" + i) } }).then((r) => r.status),
    ];
  });
  check("a11c invalid page/menu payloads rejected (400)", neg.every((s) => s === 400), JSON.stringify(neg));
  const bogus = await page.evaluate(async () => (await fetch("/api/pages/bogus")).status);
  check("a11c unknown /api/pages slug → 404", bogus === 404, `${bogus}`);

  // a11c restore demo-clean content
  await page.locator("button:has-text('Storefront')").first().click();
  await page.waitForTimeout(1200);
  await page.locator("label:has-text('Hotline *') input").fill("01607-118509");
  await page.locator("button", { hasText: /^Save footer$/ }).click();
  await page.waitForTimeout(1000);
  await page.locator("button:has-text('Pages')").first().click();
  await page.waitForTimeout(1000);
  await page.locator("input[aria-label='terms section 1 title']").fill("1. About these terms");
  await page.locator("button:has-text('Save terms page')").click();
  await page.waitForTimeout(1000);
  await page.locator("input[aria-label='Stat 1 value']").fill("12+");
  await page.locator("button:has-text('Save about page')").click();
  await page.waitForTimeout(1000);
  await page.locator("textarea[aria-label='men subcategories']").fill(menVal);
  await page.locator("button:has-text('Save menu columns')").click();
  await page.waitForTimeout(1000);
  await page.locator("button[title='Remove nav item']").last().click();
  await page.locator("button:has-text('Save navigation')").click();
  await page.waitForTimeout(1200);
  navCfg = await page.evaluate(async () => (await (await fetch("/api/config")).json()).navItems);
  check("a11c nav restored to 5 default items", Array.isArray(navCfg) && navCfg.length === 5 && !navCfg.some((n) => n.label === "Outlet"), `${navCfg?.length}`);
  const termsRest = await page.evaluate(async () => (await (await fetch("/api/pages/terms")).json()).page);
  check("a11c terms override restored", termsRest?.sections?.[0]?.title === "1. About these terms", JSON.stringify(termsRest?.sections?.[0]?.title));

  // a14 CSRF guard (session valid, header missing)
  const csrfStatus = await page.evaluate(async () => {
    const r = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", Origin: location.origin }, body: JSON.stringify({ shipping: { dhaka: 60, outside: 120, freeOver: 2000 } }) });
    return r.status;
  });
  check("a14 mutating without CSRF header → 403", csrfStatus === 403, `${csrfStatus}`);

  // a15 upload guards
  const txt = await page.evaluate(async () => {
    const fd = new FormData();
    fd.append("files", new Blob(["this is not an image at all"], { type: "image/jpeg" }), "fake.jpg");
    const r = await fetch("/api/upload", { method: "POST", headers: { "X-Admin-CSRF": "1" }, body: fd });
    return r.status;
  });
  check("a15 fake image rejected 415", txt === 415, `${txt}`);
  const big = await page.evaluate(async () => {
    const fd = new FormData();
    fd.append("files", new Blob([new Uint8Array(6 * 1024 * 1024).fill(0x89)], { type: "image/png" }), "big.png");
    const r = await fetch("/api/upload", { method: "POST", headers: { "X-Admin-CSRF": "1" }, body: fd });
    return r.status;
  });
  check("a15 >5MB rejected 413", big === 413, `${big}`);

  // a12 401-recovery: expire session, then a save attempt shows Login
  await ctx.clearCookies();
  await page.locator("button:has-text('Storefront')").first().click(); // a11c left us on Pages & Menu
  await page.waitForTimeout(800);
  await page.locator("button", { hasText: /^Save footer$/ }).click().catch(() => {});
  await page.waitForTimeout(800);
  check("a12 expired session → login view, section kept", await page.locator("text=Sign in to manage your store").isVisible());

  // a19 login rate limit (5 failures / 15 min)
  execSync("npx wrangler d1 execute jxshoes-db --local --command 'DELETE FROM login_attempts' 2>/dev/null", { cwd: ".", stdio: "ignore" });
  let limited = false;
  for (let i = 0; i < 6; i++) {
    const st = await page.evaluate(async () => {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "nope" }) });
      return r.status;
    });
    if (st === 429) { limited = true; break; }
  }
  check("a19 login rate limit kicks in (429)", limited);
  execSync("npx wrangler d1 execute jxshoes-db --local --command 'DELETE FROM login_attempts' 2>/dev/null", { cwd: ".", stdio: "ignore" });

  /* a16 admin password change (2026-12-22 (d)): rules, auth, rotation, D1 hash */
  {
    // sign back in (a12 expired the session)
    const loginStatus = await page.evaluate(async (pw) => {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      return r.status;
    }, PW_ADMIN);
    check("a16 re-login before password test", loginStatus === 200, `${loginStatus}`);

    const chpw = (body, withCsrf = true) => page.evaluate(async ({ body, withCsrf }) => {
      const headers = { "Content-Type": "application/json" };
      if (withCsrf) headers["X-Admin-CSRF"] = "1";
      const r = await fetch("/api/auth/change-password", { method: "POST", headers, body: JSON.stringify(body) });
      let data = {};
      try { data = await r.json(); } catch { /* html */ }
      return { status: r.status, error: data.error || "" };
    }, { body, withCsrf });

    check("a16 change-password without CSRF → 403", (await chpw({ currentPassword: PW_ADMIN, newPassword: "New-Pass-123" }, false)).status === 403);
    check("a16 wrong current password → 401", (await chpw({ currentPassword: "totally-wrong-9", newPassword: "New-Pass-123" })).status === 401);
    check("a16 short new password (<6) → 400", (await chpw({ currentPassword: PW_ADMIN, newPassword: "ab12" })).status === 400);
    check("a16 new password without a number → 400", (await chpw({ currentPassword: PW_ADMIN, newPassword: "abcdefgh" })).status === 400);
    check("a16 same as current → 400", (await chpw({ currentPassword: PW_ADMIN, newPassword: PW_ADMIN })).status === 400);

    const okChange = await chpw({ currentPassword: PW_ADMIN, newPassword: "Audit-Pass-2026" });
    check("a16 valid change → 200", okChange.status === 200, okChange.error);

    const oldLogin = await page.evaluate(async (pw) => (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).status, PW_ADMIN);
    const newLogin = await page.evaluate(async (pw) => (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).status, "Audit-Pass-2026");
    check("a16 old password rejected after change", oldLogin === 401, `${oldLogin}`);
    check("a16 new password accepted (D1 hash live)", newLogin === 200, `${newLogin}`);

    // restore the original password so the rest of the suite + prod-verify keep working
    const restore = await chpw({ currentPassword: "Audit-Pass-2026", newPassword: PW_ADMIN });
    check("a16 password restored", restore.status === 200, restore.error);
    const reLogin = await page.evaluate(async (pw) => (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).status, PW_ADMIN);
    check("a16 original password works again", reLogin === 200, `${reLogin}`);
  }

  /* a17 hero image delete → R2 storage cleanup (2026-12-22 (d)): removing a
     slide (or its image) from the saved heroSlides must delete the uploaded
     file from storage immediately */
  {
    const up = await page.evaluate(async () => {
      // a real 8x8 PNG via canvas (the /api/upload guards reject fake bytes)
      const c = document.createElement("canvas");
      c.width = c.height = 8;
      const g = c.getContext("2d");
      g.fillStyle = "#e63946";
      g.fillRect(0, 0, 8, 8);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      const fd = new FormData();
      fd.append("files", blob, "hero-cleanup-test.png");
      const r = await fetch("/api/upload", { method: "POST", headers: { "X-Admin-CSRF": "1" }, body: fd });
      return (await r.json()).uploaded?.[0];
    });
    check("a17 hero test image uploaded", !!up?.url, JSON.stringify(up));

    if (up?.url) {
      const cfg0 = await page.evaluate(async () => (await (await fetch("/api/config")).json()));
      const slides = cfg0.heroSlides || [];
      const withTest = [...slides, { id: "cleanup-test", image: up.url, alt: "cleanup test", title: "Cleanup Test", sub: "temporary", accent: "#e63946", ctas: [{ label: "Shop", href: "/shop" }] }];
      const save1 = await page.evaluate(async (slides) => {
        const r = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", "X-Admin-CSRF": "1" }, body: JSON.stringify({ heroSlides: slides }) });
        return r.status;
      }, withTest);
      check("a17 hero slide with R2 image saved", save1 === 200, `${save1}`);
      const live = await page.evaluate(async (u) => (await fetch(u)).status, up.url);
      check("a17 image serves while the slide is live", live === 200, `${live}`);

      const save2 = await page.evaluate(async (slides) => {
        const r = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", "X-Admin-CSRF": "1" }, body: JSON.stringify({ heroSlides: slides }) });
        return r.status;
      }, slides);
      check("a17 slide removed + saved", save2 === 200, `${save2}`);
      const gone = await page.evaluate(async (u) => (await fetch(u)).status, up.url);
      check("a17 removed hero image deleted from storage (404)", gone === 404, `${gone}`);
    }
  }

  // a18 admin mobile drawer
  const mctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  FONT_BLOCK(mctx2);
  const mp2 = await mctx2.newPage();
  await mp2.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
  await mp2.waitForTimeout(1000);
  await mp2.locator("#admin-pw").fill(PW_ADMIN);
  await mp2.locator("button:has-text('Sign In')").click();
  await mp2.waitForTimeout(1500);
  await mp2.locator("button[aria-label='Open admin menu']").click();
  await mp2.waitForTimeout(400);
  check("a18 admin mobile drawer opens", await mp2.locator("text=J.XSHOES Admin").isVisible());
  await mp2.screenshot({ path: SHOTS + "/admin-390.png" });
  await mctx2.close();

  // a16 unauth guards via API (clear the session the password tests restored)
  await ctx.clearCookies();
  const guards = await page.evaluate(async () => {
    const st = async (p, o = {}) => (await fetch(p, o)).status;
    return [
      await st("/api/settings"),
      await st("/api/stats"),
      await st("/api/customers"),
      await st("/api/products?all=1"),
      await st("/api/auth/my-orders"),
    ];
  });
  check("a16 protected endpoints 401 unauth", guards.every((s) => s === 401), JSON.stringify(guards));

  await ctx.close();
}

/* rate limit on public orders — isolated, last */
console.log("\n■ PUBLIC ORDER RATE LIMIT");
{
  execSync("npx wrangler d1 execute jxshoes-db --local --command 'DELETE FROM order_attempts' 2>/dev/null", { cwd: ".", stdio: "ignore" });
  const ctx = await browser.newContext();
  FONT_BLOCK(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  const statuses = [];
  for (let i = 0; i < 7; i++) {
    const st = await page.evaluate(async () => {
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer: { name: "RL Test", phone: "01555555555", address: "Rate Limit Lane 1", city: "Dhaka" }, payment: "cod", items: [{ slug: "stepmax-air-runner", qty: 1, size: "9", color: "Blue" }] }) });
      return r.status;
    });
    statuses.push(st);
    if (st === 429) break;
  }
  check("public order rate limit 5/10min → 429", statuses[5] === 429, JSON.stringify(statuses));
  // cleanup rate-limit orders
  execSync("npx wrangler d1 execute jxshoes-db --local --command \"DELETE FROM orders WHERE customer_name='RL Test'; DELETE FROM customers WHERE name='RL Test'; DELETE FROM order_attempts;\" 2>/dev/null", { cwd: ".", stdio: "ignore" });
  await ctx.close();
}

/* s14 (2026-12-22): a legitimately EMPTY live catalog (client deleted every
   demo product) must render honest empty states everywhere — never fall back
   to the bundled demo catalog, which was the original bug. Runs last so the
   earlier checks keep their data; restores the catalog afterwards. */
console.log("\n■ EMPTY LIVE CATALOG (2026-12-22 fix regression)");
{
  const ctx = await browser.newContext();
  FONT_BLOCK(ctx);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  const login = await page.evaluate(async (pw) => (await (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).ok), PW_ADMIN);
  const snapshot = login ? await page.evaluate(async () => (await (await fetch("/api/products?all=1")).json()).products) : null;
  await page.evaluate(async (rows) => { for (const r of rows) await fetch(`/api/products/${r.id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } }); }, snapshot || []);
  await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
  const homeText = await page.evaluate(() => document.body.innerText);
  /* .uppercase renders "NEW COLLECTION COMING SOON" — compare case-insensitively */
  const homeLow = homeText.toLowerCase();
  check("s14 home empty state, zero demo products",
    homeLow.includes("new collection coming soon") && !homeText.includes("RegalStep") && !homeText.includes("StepMax"),
    "demo leak or missing empty state");
  await page.goto(BASE + "/shop", { waitUntil: "networkidle", timeout: 60000 });
  const shopText = await page.evaluate(() => document.body.innerText);
  check("s14 /shop empty state (not the filter-mismatch message)",
    shopText.includes("no products in the store yet") && !shopText.includes("No shoes match your filters"), "");
  const apiCount = await page.evaluate(async () => (await (await fetch("/api/products"))).json());
  check("s14 api live-empty (0 products, live:true)", apiCount.products.length === 0 && apiCount.live === true, `count ${apiCount.products.length}, live ${apiCount.live}`);
  const restored = await page.evaluate(async (rows) => {
    let n = 0;
    for (const r of rows) {
      const res = await fetch("/api/products", { method: "POST", headers: { "X-Admin-CSRF": "1", "Content-Type": "application/json" }, body: JSON.stringify(r) });
      if (res.ok) n++;
    }
    return n;
  }, snapshot || []);
  const finalCount = await page.evaluate(async () => (await (await fetch("/api/products")).json()).products.length);
  check("s14 catalog restored", !!snapshot && restored === snapshot.length && finalCount === snapshot.length, `${restored}/${snapshot?.length}, final ${finalCount}`);
  await ctx.close();
}

await browser.close();
console.log(`\n■ console/page errors overall: ${errors.length}`);
errors.slice(0, 5).forEach((e) => console.log("  " + e.slice(0, 160)));
console.log(`\n======== E2E RESULT: ${pass} passed, ${fail} failed ========`);
if (failures.length) { console.log("FAILED:", failures.join(" · ")); process.exit(1); }
