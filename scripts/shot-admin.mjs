/* shot-admin.mjs — screenshot the redesigned admin panel (login + every
 * section) at desktop and mobile widths for visual review.
 * Usage: LOCAL_ADMIN_PW='…' NODE_PATH=$(npm root -g) node scripts/shot-admin.mjs */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://127.0.0.1:3000";
const PW = process.env.LOCAL_ADMIN_PW;
if (!PW) { console.error("LOCAL_ADMIN_PW required"); process.exit(1); }
const OUT = "/home/z/my-project/scripts/shots";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();

/* login screen (before auth) */
await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/admin-login.png` });

/* sign in */
await page.locator("input[type='password']").fill(PW);
await page.locator("button:has-text('Sign In')").click();
await page.waitForTimeout(1500);

const sections = [
  ["Dashboard", "button:has-text('Dashboard')"],
  ["Products", "button:has-text('Products')"],
  ["Orders", "button:has-text('Orders')"],
  ["Customers", "button:has-text('Customers')"],
  ["Storefront", "button:has-text('Storefront')"],
  ["Pages", "button:has-text('Pages')"],
  ["Settings", "button:has-text('Settings')"],
];
for (const [name, sel] of sections) {
  await page.locator(sel).first().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/admin-${name.toLowerCase()}.png` });
}

/* mobile pass (fresh context, session persists via storage state? — no,
   admin cookie is in ctx; open a mobile page in the same context) */
const m = await ctx.newPage();
await m.setViewportSize({ width: 390, height: 844 });
await m.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
await m.waitForTimeout(1200);
await m.screenshot({ path: `${OUT}/admin-mobile-dashboard.png` });
/* open the drawer */
await m.locator("button[aria-label='Open admin menu']").click();
await m.waitForTimeout(500);
await m.screenshot({ path: `${OUT}/admin-mobile-drawer.png` });
/* products section on mobile */
await m.locator("button:has-text('Products')").first().click().catch(() => {});
await m.waitForTimeout(1200);
const ov = await m.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
console.log("admin mobile products overflow:", ov, "px");
await m.screenshot({ path: `${OUT}/admin-mobile-products.png` });

await browser.close();
console.log("saved admin screenshots to", OUT);
