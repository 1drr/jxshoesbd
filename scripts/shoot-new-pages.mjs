/* shoot-new-pages.mjs — screenshots of the admin Pages & Menu section and the
   storefront pages that now render admin-controlled content. Run with the
   preview server up: NODE_PATH=$(npm root -g) LOCAL_ADMIN_PW=... node scripts/shoot-new-pages.mjs */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const SHOTS = "/tmp/e2e-shots";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const page = await ctx.newPage();

// storefront /terms + /about (bundled defaults render, D1 override swaps in)
for (const [route, name] of [["/terms", "terms-page"], ["/about", "about-page"]]) {
  await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
  console.log("shot", name);
}

// admin Pages & Menu section
await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(1000);
await page.locator("#admin-pw").fill(process.env.LOCAL_ADMIN_PW || "");
await page.locator("button:has-text('Sign In')").click();
await page.waitForTimeout(1500);
await page.locator("button:has-text('Pages & Menu')").first().click();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${SHOTS}/pages-menu-top.png` });
await page.locator("text=About page").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${SHOTS}/pages-menu-about.png` });
console.log("shot pages-menu");

await browser.close();
