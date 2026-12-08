/*
 * selfhost-fonts.mjs — download the latin-subset woff2 files for Montserrat + Inter
 * from Google Fonts into public/fonts/ and write public/fonts/fonts.css with local
 * @font-face rules. Removes the runtime dependency on fonts.googleapis.com
 * (third-party CDN outage in the sandbox on 2026-12-08 proved the fragility).
 */
import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";

dns.setDefaultResultOrder("ipv4first"); /* sandbox has no IPv6 route to gstatic */

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
const CSS_URL =
  "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700&display=swap";
const OUT = "./public/fonts";
fs.mkdirSync(OUT, { recursive: true });

const css = await (await fetch(CSS_URL, { headers: { "User-Agent": UA } })).text();

/* keep only the latin blocks (the site is English; latin covers it) */
const blocks = [...css.matchAll(/\/\*\s*(\w[\w-]*)\s*\*\/\s*(@font-face\s*\{[^}]+\})/g)];
const latin = blocks.filter(([, subset]) => subset === "latin").map(([, , block]) => block);
console.log("font-face blocks:", blocks.length, "latin:", latin.length);

const outCss = [];
let n = 0;
for (const block of latin) {
  const url = /url\((https:[^)]+)\)/.exec(block)?.[1];
  if (!url) continue;
  const family = /font-family:\s*'([^']+)'/.exec(block)[1].replace(/\s+/g, "");
  const weight = /font-weight:\s*(\d+)/.exec(block)[1];
  const fname = `${family}-${weight}.woff2`;
  const buf = Buffer.from(await (await fetch(url, { headers: { "User-Agent": UA } })).arrayBuffer());
  fs.writeFileSync(path.join(OUT, fname), buf);
  outCss.push(block.replace(/\/\*[^*]*\*\//, "").replace(/url\(https:[^)]+\)/, `url(/fonts/${fname})`));
  n++;
  console.log("saved", fname, buf.length, "bytes");
}
fs.writeFileSync(path.join(OUT, "fonts.css"), outCss.join("\n") + "\n");
console.log("wrote fonts.css with", n, "faces");
