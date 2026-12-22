/* shot.mjs — quick visual helper: screenshot the category tiles section at
 * desktop + mobile widths. Usage: NODE_PATH=$(npm root -g) node scripts/shot.mjs [url] */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const URL = process.argv[2] || "http://127.0.0.1:3000/";
const OUT = "/home/z/my-project/scripts/shots";

const browser = await chromium.launch();
for (const [name, vp] of [["1280", { width: 1280, height: 900 }], ["390", { width: 390, height: 844 }]]) {
  const p = await browser.newPage({ viewport: vp });
  await p.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
  const el = await p.$('h2:has-text("Shop by Category")');
  if (el) await el.evaluate((e) => e.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}/tiles-${name}.png` });
  /* zoomed individual tiles for icon review (desktop context only) */
  if (name === "1280") {
    const tiles = await p.$$('section a[aria-label^="Shop"]');
    let i = 0;
    for (const t of tiles) {
      await t.screenshot({ path: `${OUT}/icon-${i++}.png` });
    }
    console.log(`saved ${i} tile closeups`);
  }
  await p.close();
}
await browser.close();
console.log(`saved ${OUT}/tiles-1280.png + tiles-390.png from ${URL}`);
