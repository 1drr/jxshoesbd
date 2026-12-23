/* admin-responsive.mjs — verify the admin panel has zero horizontal overflow
 * across every section at 320 / 390 / 768 / 1280 / 1920 px, and capture the
 * 320px + 1920px states for visual review.
 * Usage: LOCAL_ADMIN_PW='…' NODE_PATH=$(npm root -g) node scripts/admin-responsive.mjs */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://127.0.0.1:3000";
const PW = process.env.LOCAL_ADMIN_PW;
if (!PW) { console.error("LOCAL_ADMIN_PW required"); process.exit(1); }

const SECTIONS = [
  ["Dashboard", "button:has-text('Dashboard')"],
  ["Products", "button:has-text('Products')"],
  ["AddProduct", "button:has-text('Add Product')"],
  ["Orders", "button:has-text('Orders')"],
  ["Customers", "button:has-text('Customers')"],
  ["Storefront", "button:has-text('Storefront')"],
  ["Pages", "button:has-text('Pages')"],
  ["Settings", "button:has-text('Settings')"],
];
const WIDTHS = [320, 390, 768, 1280, 1920];
const OUT = "/home/z/my-project/scripts/shots";

const browser = await chromium.launch();
for (const width of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForTimeout(600);
  await p.locator("#admin-pw").fill(PW);
  await p.locator("button:has-text('Sign In')").click();
  await p.waitForTimeout(1500);
  let bad = [];
  const openSection = async (sel) => {
    if (width < 768) {
      const burger = p.locator("button[aria-label='Open admin menu']");
      if (await burger.isVisible().catch(() => false)) await burger.click();
      await p.waitForTimeout(400);
    }
    await p.locator(sel).first().click();
    await p.waitForTimeout(900);
  };
  for (const [name, sel] of SECTIONS) {
    await openSection(sel);
    const ov = await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, 0));
    if (ov > 0) bad.push(`${name}:${ov}px`);
  }
  console.log(width + "px:", bad.length ? "OVERFLOW → " + bad.join(", ") : "all sections clean ✓");
  /* visual captures at the extremes */
  if (width === 320) {
    await openSection("button:has-text('Settings')");
    await p.screenshot({ path: `${OUT}/admin-320-settings.png` });
  }
  if (width === 1920) {
    await openSection("button:has-text('Dashboard')");
    await p.screenshot({ path: `${OUT}/admin-1920-dashboard.png` });
  }
  await ctx.close();
}
await browser.close();
console.log("done");
