/*
 * prod-page-live.mjs — real-browser check that a (brand-new, D1-only) product
 * renders on the live client-side product page after the /product/<slug> →
 * /product?slug=… redirect. What a real visitor sees.
 *
 * Usage: NODE_PATH=$(npm root -g) node scripts/prod-page-live.mjs <slug> [base]
 */
import { chromium } from "playwright";

const slug = process.argv[2];
const base = (process.argv[3] || "https://jxshoesbd.pages.dev").replace(/\/$/, "");
if (!slug) { console.error("usage: prod-page-live.mjs <slug> [base]"); process.exit(2); }

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${base}/product?slug=${encodeURIComponent(slug)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector("h1", { timeout: 20000 });
await page.waitForTimeout(1000);

const body = await page.textContent("body");
const name = "D1 Pipeline Verify Runner";
console.log("URL:", page.url());
console.log("title:", await page.title());
console.log("rendered name visible:", body.includes(name));
console.log("price visible:", /1,999|1999/.test(body));
console.log("R2 image on page:", (await page.locator('img[src^="/api/img/"]').count()) > 0);
console.log("page errors:", errors.length ? errors.join(" | ") : "none");
await browser.close();
process.exit(body.includes(name) && errors.length === 0 ? 0 : 1);
