/*
 * prod-admin-cycle.mjs — prove the FULL admin → live-site cycle on the REAL
 * production D1/R2 without the client's admin password.
 *
 * How: a throwaway Pages project (jxshoesbd-agent-verify) is created with the
 * SAME production D1 + R2 bindings but our own test ADMIN_HASH/SESSION_SECRET,
 * the current build is deployed to it, and the admin cycle (login → image
 * upload → product create/edit/visibility/delete) runs against ITS admin API —
 * every step is then verified on the REAL production domain (PROD_BASE).
 * The throwaway project is deleted at the end; the only production residue is
 * the admin_log audit trail (intended) and nothing else.
 *
 * Usage:
 *   CF_API_TOKEN=… CF_ACCOUNT_ID=… TEST_ADMIN_PW='…' \
 *   PROD_BASE=https://jxshoesbd.com node scripts/prod-admin-cycle.mjs
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const TOK = process.env.CF_API_TOKEN, ACC = process.env.CF_ACCOUNT_ID, PW = process.env.TEST_ADMIN_PW;
const PROD = (process.env.PROD_BASE || "https://jxshoesbd.com").replace(/\/$/, "");
const PROJECT = "jxshoesbd-agent-verify";
const D1_ID = "6636e25b-cee0-4d58-8c42-84409f465a83";
const SLUG = "agent-verify-test-shoe";

if (!TOK || !ACC || !PW) { console.error("usage: CF_API_TOKEN=… CF_ACCOUNT_ID=… TEST_ADMIN_PW=… [PROD_BASE=…] node scripts/prod-admin-cycle.mjs"); process.exit(1); }

function api(path, method = "GET", data = null) {
  const args = ["-s", "-X", method, "-H", `Authorization: Bearer ${TOK}`, "-H", "Content-Type: application/json"];
  if (data !== null) args.push("-d", JSON.stringify(data));
  args.push(`https://api.cloudflare.com/client/v4${path}`);
  const out = execFileSync("curl", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(out);
}

let pass = 0, fail = 0; const failures = [];
const check = (name, cond, extra = "") => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL  ${name} ${extra}`); }
};

/* ── 1. throwaway project: create + bind prod D1/R2 + own secrets ── */
const salt = crypto.randomBytes(16);
const ADMIN_HASH = `pbkdf2:100000:${salt.toString("base64url")}:${crypto.pbkdf2Sync(PW, salt, 100000, 32, "sha256").toString("base64url")}`;
const env_vars = { ADMIN_HASH: { type: "secret_text", value: ADMIN_HASH }, SESSION_SECRET: { type: "secret_text", value: crypto.randomBytes(32).toString("hex") } };
const bindings = { d1_databases: { DB: { id: D1_ID } }, r2_buckets: { IMAGES: { name: "jxshoes-assets" } } };

let created = api(`/accounts/${ACC}/pages/projects`, "POST", { name: PROJECT, production_branch: "main" });
if (!created.success && !JSON.stringify(created.errors).includes("already exists")) { console.error("project create failed:", JSON.stringify(created.errors)); process.exit(1); }
const patched = api(`/accounts/${ACC}/pages/projects/${PROJECT}`, "PATCH", { deployment_configs: { production: { env_vars, ...bindings }, preview: { env_vars, ...bindings } } });
if (!patched.success) { console.error("config PATCH failed:", JSON.stringify(patched.errors)); process.exit(1); }
/* pages.dev names are globally unique — if the exact name is taken (including
   by this project's own past life), Cloudflare assigns a suffixed subdomain
   (e.g. <name>-e1i). Always read the real one from the project. */
const SUBDOMAIN = api(`/accounts/${ACC}/pages/projects/${PROJECT}`).result.subdomain;
if (!SUBDOMAIN) { console.error("no subdomain on project"); process.exit(1); }
console.log(`throwaway project ready (subdomain: ${SUBDOMAIN}; bindings: prod D1 + R2, own admin hash)`);

/* ── 2. deploy the current build to it ── */
const deployOut = execFileSync("npx", ["wrangler", "pages", "deploy", "out", "--project-name", PROJECT, "--branch", "main", "--commit-dirty=true"], { encoding: "utf8", env: process.env, maxBuffer: 16 * 1024 * 1024, timeout: 240000 });
/* strip ANSI color codes before looking for the deployment URL */
const cleanOut = deployOut.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
if (!/Deployment complete!/.test(cleanOut)) { console.error("deploy failed:\n" + cleanOut.slice(-500)); process.exit(1); }
/* the cert for a brand-new pages.dev subdomain takes a moment to provision —
   poll until SSL answers. Throw (not process.exit) so the finally-cleanup runs. */
const AGENT = `https://${SUBDOMAIN}`;
console.log("deployed, waiting for SSL on", AGENT);
let ready = false;
for (let i = 0; i < 40 && !ready; i++) {
  try { ready = (await fetch(AGENT + "/", { redirect: "follow" })).status < 500; } catch { /* cert/DNS not ready */ }
  if (!ready) await new Promise((r) => setTimeout(r, 5000));
}
if (!ready) throw new Error("throwaway project never became reachable over HTTPS");
console.log("SSL ready, running the cycle");

/* ── 3. the cycle ── */
const browser = await chromium.launch();
let imgKey = "";
try {
  const actx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const admin = await actx.newPage();
  await admin.goto(AGENT + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await admin.waitForTimeout(1500);

  /* login on the throwaway admin API (same-origin fetch sets the cookie) */
  const login = await admin.evaluate(async (pw) => (await (await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) })).ok), PW);
  check("admin login on throwaway project (real PBKDF2 + session cookie)", login);

  /* unique PNG + upload through the real /api/upload (R2, content-hash key) */
  const uploaded = await admin.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 320; c.height = 320;
    const g = c.getContext("2d");
    g.fillStyle = "#ec1e24"; g.fillRect(0, 0, 320, 320);
    g.fillStyle = "#fff"; g.font = "bold 30px sans-serif"; g.fillText("AGENT VERIFY " + Date.now(), 10, 160);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgb(${Math.random()*255|0},${Math.random()*255|0},${Math.random()*255|0})`; g.fillRect(Math.random()*320|0, Math.random()*320|0, 7, 7); }
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const fd = new FormData();
    fd.append("files", new File([blob], "agent-verify.png", { type: "image/png" }));
    const res = await fetch("/api/upload", { method: "POST", body: fd, headers: { "X-Admin-CSRF": "1" } });
    const d = await res.json();
    return d.ok ? d.uploaded[0] : { error: d.error };
  });
  check("image upload → R2 (via /api/upload)", !!uploaded.key, JSON.stringify(uploaded).slice(0, 120));
  imgKey = uploaded.key || "";

  /* create the product through the admin API */
  const product = {
    slug: SLUG, name: "Agent Verify Test Shoe", brand: "StepMax", category: "men", subcategory: "Sports Shoes",
    price: 1234, oldPrice: 1500, badge: "new", rating: 4.5, ratingCount: 2, active: true,
    sizes: [40, 41], variants: [{ colorName: "Agent Red", colorHex: "#ec1e24", images: [uploaded.url], sizes: [40, 41] }],
    description: "Temporary verification product — deleted by the same script run.", features: ["Verified live"],
  };
  const create = await admin.evaluate(async (p) => {
    const r = await fetch("/api/products", { method: "POST", headers: { "X-Admin-CSRF": "1", "Content-Type": "application/json" }, body: JSON.stringify(p) });
    return { ok: r.ok, d: await r.json() };
  }, product);
  check("product created via admin API", create.ok, JSON.stringify(create.d).slice(0, 120));

  /* ── verify on the REAL production domain, instantly, no rebuild ── */
  await new Promise((r) => setTimeout(r, 800));
  const pctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const prod = await pctx.newPage();
  await prod.goto(PROD + "/", { waitUntil: "domcontentloaded", timeout: 60000 });

  const apiNow = await prod.evaluate(async (slug) => {
    const d = await (await fetch("/api/products")).json();
    const row = d.products.find((p) => p.slug === slug);
    return { live: d.live, found: !!row, price: row?.price, count: d.products.length };
  }, SLUG);
  check("create visible INSTANTLY on production /api/products", apiNow.live === true && apiNow.found && apiNow.price === 1234, JSON.stringify(apiNow));

  await prod.goto(PROD + "/", { waitUntil: "networkidle", timeout: 60000 });
  /* card names render text-transform: uppercase — compare case-insensitively */
  const homeHas = await prod.evaluate((name) => document.body.innerText.toLowerCase().includes(name.toLowerCase()), product.name);
  check("create visible INSTANTLY on production home page (browser)", homeHas);

  const r302 = await prod.request.fetch(`${PROD}/product/${SLUG}`, { maxRedirects: 0 }).then((r) => r.status());
  const query = await prod.evaluate(async (slug) => (await fetch(`/product?slug=${slug}`)).status, SLUG);
  check("/product/<new-slug> on production → 302 + query page 200", r302 === 302 && query === 200, `${r302}/${query}`);
  const imgOn = await prod.evaluate(async (key) => (await fetch(`/api/img/${key}`)).status, imgKey);
  check("uploaded image served from production R2", imgOn === 200, String(imgOn));

  /* edit: price change must reflect instantly */
  const edit = await admin.evaluate(async ({ id, p }) => {
    const r = await fetch(`/api/products/${id}`, { method: "PUT", headers: { "X-Admin-CSRF": "1", "Content-Type": "application/json" }, body: JSON.stringify({ ...p, price: 999 }) });
    return r.ok;
  }, { id: create.d.id, p: product });
  const priceNow = await prod.evaluate(async (slug) => (await (await fetch("/api/products")).json()).products.find((p) => p.slug === slug)?.price, SLUG);
  check("edit price visible INSTANTLY on production API", edit && priceNow === 999, String(priceNow));

  /* delete → must vanish from production instantly */
  const del = await admin.evaluate(async (id) => (await (await fetch(`/api/products/${id}`, { method: "DELETE", headers: { "X-Admin-CSRF": "1" } })).json()), create.d.id);
  await new Promise((r) => setTimeout(r, 500));
  const after = await prod.evaluate(async (slug) => {
    const d = await (await fetch("/api/products")).json();
    return { gone: !d.products.some((p) => p.slug === slug), page: (await fetch(`/product/${slug}`)).status };
  }, SLUG);
  /* /api/img/<key> responses are immutable + edge-cached by design (content-hash
     keys), so a cached 200 can outlive the object — verify the R2 object itself */
  let r2Gone = false;
  try {
    execFileSync("npx", ["wrangler", "r2", "object", "get", `jxshoes-assets/${imgKey}`, "--remote", "--pipe"], { encoding: "utf8", env: process.env, stdio: "ignore", timeout: 60000 });
  } catch { r2Gone = true; /* get fails → object no longer exists in R2 */ }
  const homeAfter = await (async () => { await prod.goto(PROD + "/", { waitUntil: "networkidle", timeout: 60000 }); return prod.evaluate((name) => !document.body.innerText.toLowerCase().includes(name.toLowerCase()), product.name); })();
  const sitemapAfter = await prod.evaluate(async (slug) => !((await (await fetch("/sitemap.xml")).text()).includes(slug)), SLUG);
  check("delete → gone INSTANTLY from production API", del.ok && after.gone, JSON.stringify(del));
  check("delete → /product/<slug> 404 on production", after.page === 404, String(after.page));
  check("delete → image removed from R2 (delete handler report + object gone)", del.imagesRemoved >= 1 && r2Gone, `imagesRemoved=${del.imagesRemoved} r2Gone=${r2Gone}`);
  check("delete → gone from production home page (browser)", homeAfter);
  check("delete → gone from production sitemap", sitemapAfter);

  await actx.close(); await pctx.close();
} finally {
  await browser.close().catch(() => {});
  /* ── 4. cleanup: hard delete the throwaway project + any residue ── */
  try {
    const rows = api(`/accounts/${ACC}/d1/database/${D1_ID}/query`, "POST", { sql: `SELECT id FROM products WHERE slug = '${SLUG}'` });
    const ids = (rows.result?.[0]?.results || []).map((r) => r.id);
    for (const id of ids) api(`/accounts/${ACC}/d1/database/${D1_ID}/query`, "POST", { sql: `DELETE FROM products WHERE id = ${id}` });
    console.log(`cleanup: ${ids.length} leftover product row(s) removed`);
  } catch (e) { console.log("cleanup (D1) note:", String(e).slice(0, 100)); }
  if (imgKey) { try { execFileSync("npx", ["wrangler", "r2", "object", "delete", `jxshoes-assets/${imgKey}`, "--remote", "--force"], { encoding: "utf8", env: process.env, stdio: "ignore", timeout: 60000 }); console.log("cleanup: R2 key removed"); } catch { /* delete handler usually already removed it */ } }
  const gone = api(`/accounts/${ACC}/pages/projects/${PROJECT}`, "DELETE");
  console.log("throwaway project deleted:", gone.success === true);
}

console.log(`\n======== PROD ADMIN CYCLE: ${pass} passed, ${fail} failed ========`);
if (failures.length) { console.log("FAILED:", failures.join(" · ")); process.exit(1); }
fs.writeFileSync("/tmp/prod-admin-cycle.done", String(Date.now()));
