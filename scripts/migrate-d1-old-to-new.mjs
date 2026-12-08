/*
 * migrate-d1-old-to-new.mjs — one-shot data migration for the account move.
 * Dumps products / settings / orders from the OLD account's remote D1 via the
 * D1 REST API (explicit account + database id — immune to wrangler.toml
 * drift), inserts them into the NEW account's remote D1 through
 * `wrangler d1 execute --file` (wrangler.toml must map jxshoes-db to the NEW
 * database id), preserving ids and values exactly. Rerunnable: deletes target
 * rows first. Credentials via env, never stored.
 *
 * Usage: OLD_ACCOUNT_ID=… OLD_API_TOKEN=… OLD_DATABASE_ID=… \
 *        NEW_ACCOUNT_ID=… NEW_API_TOKEN=… NEW_DATABASE_ID=… \
 *        node migrate-d1-old-to-new.mjs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const OLD_ACC = process.env.OLD_ACCOUNT_ID, OLD_TOK = process.env.OLD_API_TOKEN, OLD_DB = process.env.OLD_DATABASE_ID;
const NEW_ACC = process.env.NEW_ACCOUNT_ID, NEW_TOK = process.env.NEW_API_TOKEN, NEW_DB = process.env.NEW_DATABASE_ID;
for (const [k, v] of Object.entries({ OLD_ACC, OLD_TOK, OLD_DB, NEW_ACC, NEW_TOK, NEW_DB })) {
  if (!v) { console.error(`missing env: ${k}`); process.exit(1); }
}

/* D1 REST API query — returns the rows array */
function d1REST(token, account, dbId, sql) {
  const out = execFileSync("curl", ["-s", "-X", "POST",
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${dbId}/query`,
    "-H", `Authorization: Bearer ${token}`, "-H", "Content-Type: application/json",
    "-d", JSON.stringify({ sql })], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const j = JSON.parse(out);
  if (!j.success) throw new Error(`D1 query failed: ${JSON.stringify(j.errors)}`);
  return j.result[0].results;
}

function d1ApplyFile(sql) {
  fs.writeFileSync("/tmp/migrate-batch.sql", sql);
  const out = execFileSync("npx", ["wrangler@latest", "d1", "execute", "jxshoes-db",
    "--remote", "--json", "--file", "/tmp/migrate-batch.sql"], {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024,   /* cwd = repo: wrangler.toml maps to NEW db id */
    env: { ...process.env, CLOUDFLARE_API_TOKEN: NEW_TOK, CLOUDFLARE_ACCOUNT_ID: NEW_ACC },
  });
  const start = out.indexOf("[");
  return JSON.parse(out.slice(start));
}

const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const nv = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : q(v));

/* 1. dump old rows (REST, old account + old database id) */
console.log("dumping old products/settings/orders…");
const products = d1REST(OLD_TOK, OLD_ACC, OLD_DB, "SELECT * FROM products ORDER BY id");
const settings = d1REST(OLD_TOK, OLD_ACC, OLD_DB, "SELECT key, value FROM settings");
const orders = d1REST(OLD_TOK, OLD_ACC, OLD_DB, "SELECT * FROM orders ORDER BY id");
console.log(`old: ${products.length} products, ${settings.length} settings keys, ${orders.length} orders`);

const P_COLS = ["id", "slug", "name", "brand", "category", "subcategory", "price", "old_price", "badge",
  "rating", "rating_count", "sizes", "colors", "variants", "images", "description", "features", "active", "sort_order"];
const O_COLS = ["id", "order_no", "customer_name", "phone", "email", "address", "city", "note",
  "payment_method", "subtotal", "shipping", "total", "status", "items", "created_at", "updated_at"];

let sql = "";
sql += "DELETE FROM products;\nDELETE FROM settings WHERE key NOT IN ('categorySizes','shipping');\nDELETE FROM orders;\n";
for (const p of products) sql += `INSERT INTO products (${P_COLS.join(",")}) VALUES (${P_COLS.map((c) => nv(p[c])).join(",")});\n`;
for (const s of settings) sql += `INSERT OR REPLACE INTO settings (key, value) VALUES (${nv(s.key)}, ${nv(s.value)});\n`;
for (const o of orders) sql += `INSERT INTO orders (${O_COLS.join(",")}) VALUES (${O_COLS.map((c) => nv(o[c])).join(",")});\n`;
console.log(`generated batch (${sql.length} bytes)`);

/* 2. apply to new (wrangler --file, wrangler.toml → NEW db id) */
console.log("applying to new D1…");
d1ApplyFile(sql);

/* 3. verify (REST, new account + new database id) */
const vProducts = d1REST(NEW_TOK, NEW_ACC, NEW_DB, "SELECT COUNT(*) AS n FROM products");
const vSettings = d1REST(NEW_TOK, NEW_ACC, NEW_DB, "SELECT key FROM settings");
const vOrders = d1REST(NEW_TOK, NEW_ACC, NEW_DB, "SELECT COUNT(*) AS n FROM orders");
console.log("new D1:", { products: vProducts[0].n, settings_keys: vSettings.map((r) => r.key), orders: vOrders[0].n });
const ok = vProducts[0].n === products.length && vOrders[0].n === orders.length;
console.log(ok ? "row counts match ✓" : "MISMATCH — investigate");
process.exit(ok ? 0 : 1);
