/*
 * verify-hero.mjs — scripted hero checks (recreated 2026-12-08; see docs/design/sections/home-hero.md)
 * Usage: NODE_PATH=<global node_modules> node scripts/verify-hero.mjs <out-dir> [--slides N]
 *   - opens http://localhost:3000/ at the standard viewport set
 *   - asserts: zero horizontal overflow, hero bottom == viewport bottom (±2px) at scroll 0
 *   - screenshots each viewport into <out-dir>
 *   - with --slides N: advances N-1 slides via ArrowRight and screenshots each (mobile 390 + desktop 1280)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const outDir = process.argv[2] || "/tmp/hero-verify";
const slideArg = process.argv.indexOf("--slides");
const slideCount = slideArg > -1 ? Number(process.argv[slideArg + 1]) : 1;
fs.mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: "320", width: 320, height: 700 },
  { name: "390", width: 390, height: 844 },
  { name: "360x640-shortphone", width: 360, height: 640 }, /* client's bug report 2026-12-08: head cut on short portrait phones */
  { name: "844x390-landscape", width: 844, height: 390 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 800 },
  { name: "1440", width: 1440, height: 900 },
];

const results = [];
let browser = await chromium.launch();

for (const vp of VIEWPORTS) {
  /* goto retry: after long slide-stepping sequences the chromium instance can
     stop serving new navigations (observed 2026-12-08 with 7 viewports × 11
     slides); relaunching the browser on failure keeps the run deterministic */
  let page;
  for (let attempt = 1; ; attempt++) {
    page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    try {
      /* dev server keeps HMR websockets open → networkidle never fires; use load + settle */
      await page.goto("http://localhost:3000/", { waitUntil: "load", timeout: 30000 });
      break;
    } catch (e) {
      console.log(`${vp.name}: goto attempt ${attempt} failed (${String(e.message).split("\n")[0]})`);
      await page.close().catch(() => {});
      if (attempt >= 3) throw e;
      await browser.close().catch(() => {});
      browser = await chromium.launch();
    }
  }
  await page.waitForTimeout(2500); /* fonts + entrance animation + lazy hero fetch */

  const probe = await page.evaluate(() => {
    const hero = document.querySelector('[aria-roledescription="carousel"]');
    const r = hero?.getBoundingClientRect();
    return {
      overflowX: Math.max(document.documentElement.scrollWidth - window.innerWidth, 0),
      heroBottom: r ? Math.round(r.bottom) : null,
      viewportH: window.innerHeight,
      slides: document.querySelectorAll('[aria-roledescription="slide"]').length,
      firstImgLoaded: (() => { const im = document.querySelector('[aria-roledescription="slide"] img'); return im ? im.complete && im.naturalWidth > 0 : false; })(),
    };
  });
  const foldOk = probe.heroBottom != null && Math.abs(probe.heroBottom - probe.viewportH) <= 2;
  results.push({ viewport: vp.name, ...probe, foldOk });
  await page.screenshot({ path: path.join(outDir, `${vp.name}.png`) });

  if (vp.name === "390" || vp.name === "1280") {
    /* park the mouse inside the hero → onMouseEnter pauses autoplay, so the
       key-driven steps below are deterministic */
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await page.waitForTimeout(150);
    for (let i = 1; i < slideCount; i++) {
      /* the section handles keydown but isn't focusable: focus the active
         slide's primary CTA first, then ArrowRight bubbles to the section */
      await page.locator('[aria-roledescription="carousel"] a').first().focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(950); /* 700ms track transition + settle */
      await page.screenshot({ path: path.join(outDir, `${vp.name}-slide${i + 1}.png`) });
    }
    const idxProbe = await page.evaluate(() => {
      const track = document.querySelector('[aria-roledescription="carousel"] .flex[style*="translate"]');
      return track ? track.style.transform : null;
    });
    console.log(`${vp.name}: track transform after ${slideCount - 1} steps →`, idxProbe);
  }
  await page.close();
}

await browser.close();
console.table(results.map(({ viewport, overflowX, heroBottom, viewportH, slides, firstImgLoaded, foldOk }) => ({ viewport, overflowX, heroBottom, viewportH, slides, firstImgLoaded, foldOk })));
const bad = results.filter((r) => r.overflowX > 0 || !r.foldOk || r.slides < 1 || !r.firstImgLoaded);
console.log(bad.length ? `FAIL: ${bad.map((b) => b.viewport).join(", ")}` : `ALL-OK (${results.length} viewports, ${results[0].slides} slides)`);
process.exit(bad.length ? 1 : 0);
