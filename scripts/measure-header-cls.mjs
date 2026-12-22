/*
 * measure-header-cls.mjs — quantify the header blink/jump the client reported.
 * Measures (desktop 1280px, where the shrink-on-scroll effect is active):
 *   1. layout-shift entries during page load (CLS + sources)
 *   2. header geometry at scroll steps around the 140px shrink threshold
 *   3. how many layout shifts the header subtree causes while scrolling
 *      down past the threshold and back up across it (the suspected jump)
 * Usage: NODE_PATH=$(npm root -g) node scripts/measure-header-cls.mjs [url]
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://127.0.0.1:3000";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();

await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });

/* collect layout-shift entries with their sources (run in page) */
await page.evaluate(() => {
  window.__shifts = [];
  const po = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (!e.hadRecentInput) {
        window.__shifts.push({
          value: e.value,
          sources: (e.sources || []).slice(0, 3).map((s) => {
            const el = s.node || (s.currentRect && s.node);
            let desc = "unknown";
            try {
              const n = s.node;
              if (n && n.nodeName) {
                desc = n.nodeName.toLowerCase() + (n.className && typeof n.className === "string" ? "." + n.className.split(" ").slice(0, 3).join(".") : "");
                const h = n.closest ? n.closest("header") : null;
                if (h) desc += " [IN HEADER]";
              }
            } catch { /* detached */ }
            return desc;
          }),
        });
      }
    }
  });
  po.observe({ type: "layout-shift", buffered: true });
});

/* wait for load + catalog fetch to settle (the site's own animations settle) */
await page.waitForTimeout(2500);

const loadShifts = await page.evaluate(() => window.__shifts);
const loadCLS = loadShifts.reduce((a, s) => a + s.value, 0);
console.log("── LOAD PHASE ──");
console.log("CLS (no recent input):", loadCLS.toFixed(6));
for (const s of loadShifts.slice(0, 6)) console.log("  shift", s.value.toFixed(6), "→", s.sources.join(" | ").slice(0, 140));

/* header geometry at scroll steps */
async function headerAt(y) {
  await page.evaluate((yy) => window.scrollTo(0, yy), y);
  await page.waitForTimeout(350); /* let React state + paint settle */
  return page.evaluate(() => {
    const h = document.querySelector("header");
    const r = h.getBoundingClientRect();
    const strip = h.firstElementChild.getBoundingClientRect();
    return { scrollY: Math.round(window.scrollY), headerBottom: Math.round(r.bottom), stripVisible: strip.height > 1, stripH: Math.round(strip.height) };
  });
}
console.log("\n── SCROLL STEPS (down, then up) ──");
const steps = [0, 100, 139, 141, 160, 400, 200, 141, 139, 100, 0];
let prev = null;
for (const y of steps) {
  const m = await headerAt(y);
  const delta = prev ? m.headerBottom - prev.headerBottom : 0;
  console.log(`scrollY=${m.scrollY}  headerBottom=${m.headerBottom}  strip=${m.stripVisible ? "visible" : "HIDDEN"}  Δbottom=${delta >= 0 ? "+" : ""}${delta}`);
  prev = m;
}

/* count shifts caused purely by the shrink toggle: bounce around 140 */
console.log("\n── BOUNDARY BOUNCE (scroll 138↔142 x5) ──");
await page.evaluate(() => { window.__shifts = []; });
for (let i = 0; i < 5; i++) {
  await page.evaluate(() => window.scrollTo(0, 142));
  await page.waitForTimeout(120);
  await page.evaluate(() => window.scrollTo(0, 138));
  await page.waitForTimeout(120);
}
await page.waitForTimeout(400);
const bounce = await page.evaluate(() => window.__shifts);
console.log("layout shifts while bouncing the threshold:", bounce.length, "| CLS:", bounce.reduce((a, s) => a + s.value, 0).toFixed(6));
for (const s of bounce.slice(0, 6)) console.log("  shift", s.value.toFixed(6), "→", s.sources.join(" | ").slice(0, 140));

await browser.close();
