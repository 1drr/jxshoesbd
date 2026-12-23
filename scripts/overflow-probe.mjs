/* overflow-probe.mjs — at a given width, open an admin section and list the
 * elements whose right edge crosses the viewport (the overflow culprits).
 * Usage: LOCAL_ADMIN_PW='…' NODE_PATH=$(npm root -g) node scripts/overflow-probe.mjs 320 Dashboard */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://127.0.0.1:3000";
const PW = process.env.LOCAL_ADMIN_PW;
const WIDTH = Number(process.argv[2] || 320);
const SECTION = process.argv[3] || "Dashboard";
if (!PW) { console.error("LOCAL_ADMIN_PW required"); process.exit(1); }

const SEL = {
  Dashboard: "button:has-text('Dashboard')",
  Storefront: "button:has-text('Storefront')",
  Pages: "button:has-text('Pages')",
  Products: "button:has-text('Products')",
}[SECTION];
if (!SEL) { console.error("unknown section"); process.exit(1); }

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
await p.goto(BASE + "/admin", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForTimeout(500);
await p.locator("#admin-pw").fill(PW);
await p.locator("button:has-text('Sign In')").click();
await p.waitForTimeout(1500);
if (WIDTH < 768) {
  await p.locator("button[aria-label='Open admin menu']").click();
  await p.waitForTimeout(400);
}
await p.locator(SEL).first().click();
await p.waitForTimeout(1200);

const culprits = await p.evaluate(() => {
  const vw = innerWidth;
  const out = [];
  const chain = [];
  for (const el of document.querySelectorAll("main *")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw + 1 && el.children.length === 0) {
      /* full ancestor chain with widths — find who is wide */
      let a = el.parentElement, hops = 0, chain = [];
      while (a && a !== document.body && hops < 14) {
        const ar = a.getBoundingClientRect();
        chain.push(`${a.tagName}.${String(a.className).split(" ")[0]}(${Math.round(ar.width)}${ar.right > vw + 1 ? "!" : ""})`);
        a = a.parentElement; hops++;
      }
      out.push(`${el.tagName}"${(el.textContent || "").trim().slice(0, 20)}" ← ${chain.join(" < ")}`);
    }
  }
  return { scrollW: document.documentElement.scrollWidth, list: [...new Set(out)].slice(0, 8) };
});
console.log(`section=${SECTION} @${WIDTH}px scrollWidth=${culprits.scrollW}`);
for (const c of culprits.list) console.log("  " + c);
await browser.close();
