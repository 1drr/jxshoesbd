/*
 * setup-pages-project.mjs — one-time setup of the Pages project on the NEW
 * Cloudflare account: create project `jxshoesbd-com`, set production+preview
 * env vars (SESSION_SECRET generated here, ADMIN_HASH computed here from the
 * admin password via env) and the D1 binding. Secrets are never printed in
 * full. Idempotent: re-running only re-applies config.
 *
 * Usage: CF_API_TOKEN=… CF_ACCOUNT_ID=… NEW_DATABASE_ID=… ADMIN_PASSWORD=… \
 *        node setup-pages-project.mjs
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";

const TOK = process.env.CF_API_TOKEN, ACC = process.env.CF_ACCOUNT_ID, DB = process.env.NEW_DATABASE_ID;
const PW = process.env.ADMIN_PASSWORD;
if (!TOK || !ACC || !DB || !PW) { console.error("usage: CF_API_TOKEN=… CF_ACCOUNT_ID=… NEW_DATABASE_ID=… ADMIN_PASSWORD=… node setup-pages-project.mjs"); process.exit(1); }

function api(path, method = "GET", data = null) {
  const cmd = ["curl", "-s", "-X", method, "-H", `Authorization: Bearer ${TOK}`, "-H", "Content-Type: application/json"];
  if (data !== null) cmd.push("-d", JSON.stringify(data));
  cmd.push(`https://api.cloudflare.com/client/v4${path}`);
  const out = execFileSync("curl", cmd.slice(1), { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(out);
}

/* 1. secrets: ADMIN_HASH (pbkdf2:100000:salt:hash — matches functions/api/_lib.js verifyPassword) */
const salt = crypto.randomBytes(16);
const hash = crypto.pbkdf2Sync(PW, salt, 100000, 32, "sha256");
const ADMIN_HASH = `pbkdf2:100000:${salt.toString("base64url")}:${hash.toString("base64url")}`;
const SESSION_SECRET = crypto.randomBytes(32).toString("hex");
console.log("ADMIN_HASH:", ADMIN_HASH.slice(0, 22) + "…", "| SESSION_SECRET: <32-byte hex generated>");

/* 2. create project (ignore "already exists") */
const env_vars = {
  ADMIN_HASH: { type: "secret_text", value: ADMIN_HASH },
  SESSION_SECRET: { type: "secret_text", value: SESSION_SECRET },
};
const d1_databases = { DB: { id: DB } };
/* API shape: r2_buckets use {name} (not wrangler.toml's {bucket_name}) — confirmed
   against the old account's project GET */
const r2_buckets = { IMAGES: { name: "jxshoes-assets" } };
let created = api(`/accounts/${ACC}/pages/projects`, "POST", { name: "jxshoesbd-com", production_branch: "main" });
if (!created.success && !JSON.stringify(created.errors).includes("already exists")) {
  console.error("project create failed:", JSON.stringify(created.errors)); process.exit(1);
}
console.log("project create:", created.success ? "created" : "already exists — continuing");

/* 3. PATCH deployment_configs (production + preview) — env vars + D1 + R2 together */
const patched = api(`/accounts/${ACC}/pages/projects/jxshoesbd-com`, "PATCH", {
  deployment_configs: { production: { env_vars, d1_databases, r2_buckets }, preview: { env_vars, d1_databases, r2_buckets } },
});
if (!patched.success) { console.error("config PATCH failed:", JSON.stringify(patched.errors)); process.exit(1); }

/* 4. confirm */
const proj = api(`/accounts/${ACC}/pages/projects/jxshoesbd-com`).result;
const prod = proj.deployment_configs?.production || {};
console.log("project:", proj.name, "| production_branch:", proj.production_branch);
console.log("production env vars:", Object.keys(prod.env_vars || {}));
console.log("production d1:", JSON.stringify(prod.d1_databases || {}));
console.log("production r2:", JSON.stringify(prod.r2_buckets || {}));
const ok = (prod.env_vars?.ADMIN_HASH?.type === "secret_text")
  && prod.d1_databases?.DB?.id === DB
  && prod.r2_buckets?.IMAGES?.name === "jxshoes-assets";
console.log(ok ? "setup verified ✓" : "SETUP INCOMPLETE — check above");
process.exit(ok ? 0 : 1);
