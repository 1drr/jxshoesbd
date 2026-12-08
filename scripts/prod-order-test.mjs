#!/usr/bin/env node
/* prod-order-test.mjs — production smoke test for guest checkout, J.XSHOES.
 *
 * ── Order API contract (read from functions/api/orders/index.js + _lib.js) ──
 * POST {BASE}/api/orders
 *   headers: only "Content-Type: application/json" is required by the handler.
 *     NO CSRF token and NO Origin/Referer check on this endpoint (csrfOK() is
 *     used only by admin routes). The browser checkout (app/checkout/page.jsx)
 *     sends just Content-Type; browsers add Origin themselves — we send
 *     "Origin: <BASE>" to mirror that. No cookie needed (guest checkout).
 *   body: {
 *     customer: { name, phone, email, address, city, note },   // nested object
 *     payment: "cod" | "bkash" | "nagad" | "card",             // top-level; unknown → "cod"
 *     items: [{ slug, qty, size?, color? }]                    // qty clamped 1..10
 *   }
 *   validation: name ≥ 2 chars; phone /^01\d{9}$/; address ≥ 8 chars;
 *     1..50 items; each slug must exist with products.active=1 (else 409).
 *     Email is OPTIONAL (stored as NULL when empty).
 *   prices are re-read from D1 — client prices are ignored.
 *   totals: subtotal = Σ price*qty (DB prices);
 *     shipping cfg = settings key 'shipping' {dhaka, outside, freeOver}
 *     (public GET /api/config exposes the same values; defaults 60/120/2000);
 *     shipping = subtotal >= freeOver ? 0 : city includes "dhaka" ? dhaka : outside;
 *     total = subtotal + shipping.
 *   success: 200 { ok:true, orderNo:"JX-YYYYMMDD-XXXXXX", subtotal, shipping, total }
 *   rate limit: max 5 order attempts per IP per 10 min (D1 order_attempts;
 *     EVERY POST counts, even ones that later fail validation) → 429.
 *   side effects: INSERT INTO orders (status='pending') + UPSERT INTO customers
 *     keyed on phone (orders_count+1, total_spent+=total).
 *     ⚠ Product STOCK is NOT decremented — the orders route never writes to
 *     products; no stock restore is needed. order_attempts rows self-expire.
 *
 * GET {BASE}/api/products → { ok, live, products:[{ slug, name, price, active, ... }] }
 *   public GET returns only active rows; per-product flag is `active` (boolean);
 *   top-level `live:false` means demo mode (no D1) — orders would 503.
 *
 * ── Modes ──
 * 1) place (default):
 *      BASE=https://jxshoesbd.com node scripts/prod-order-test.mjs
 *    Fetches the catalog, builds one COD guest order from the first 2 live
 *    products (slug + qty 1), posts it with the storefront's headers, asserts
 *    the returned totals against the server rule, prints order_no + total.
 * 2) cleanup:
 *      CF_ACCOUNT_ID=… CF_DATABASE_ID=… CF_API_TOKEN=… \
 *        node scripts/prod-order-test.mjs --cleanup JX-YYYYMMDD-ABCDEF
 *    Deletes that order from the (new) D1 database via the Cloudflare REST API
 *    (env-only credentials, never printed), prints rows affected, verifies
 *    COUNT(*) for that order_no == 0, and also removes the test customers row
 *    created by the upsert (phone 01700000000 + name 'Pipeline Verify' only).
 *
 * Output lines (grep-stable):
 *   ORDER TEST: PASS status=200 order_no=… total=… expected=…
 *   ORDER TEST: FAIL status=… body=…     (or a plain reason)
 *   CLEANUP OK  order_no=… deleted=1 remaining=0
 *   CLEANUP FAIL <reason>
 * Credentials are read from env only and never printed.
 */

const BASE = (process.env.BASE || "https://jxshoesbd.com").replace(/\/+$/, "");
const TIMEOUT_MS = 30000;

/* Fixed guest identity for the smoke test. Values match the API's validation
 * rules (phone /^01\d{9}$/, address ≥ 8 chars). The note flags it for deletion. */
const CUSTOMER = {
  name: "Pipeline Verify",
  phone: "01700000000",
  email: "verify@example.com",
  address: "Test Address Road 1",
  city: "Dhaka",
  note: "auto-verify — delete me",
};
const PAYMENT = "cod"; // API field is top-level `payment`, not `payment_method`

function info(msg) {
  console.log(`[prod-order-test] ${msg}`);
}

/* ── mode 1: place ──────────────────────────────────────────────────────── */

function fail(reason) {
  console.log(`ORDER TEST: FAIL ${reason}`);
  process.exit(1);
}

/* Exact server shipping rule (functions/api/orders/index.js lines 75-83). */
function expectedTotals(picked, shippingCfg) {
  const subtotal = picked.reduce((s, p) => s + Number(p.price) * 1, 0);
  const { dhaka, outside, freeOver } = shippingCfg;
  const shipping =
    subtotal >= freeOver ? 0
      : CUSTOMER.city.toLowerCase().includes("dhaka") ? dhaka : outside;
  return { subtotal, shipping, total: subtotal + shipping };
}

async function place() {
  info(`base=${BASE}`);

  // 1) catalog — first 2 live products
  let prodRes, prodText = "";
  try {
    const r = await fetch(`${BASE}/api/products`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    prodRes = r;
    prodText = await r.text();
  } catch (e) {
    fail(`GET /api/products network error: ${e.message}`);
  }
  let catalog = null;
  try { catalog = JSON.parse(prodText); } catch { /* non-JSON handled below */ }
  if (!prodRes || prodRes.status !== 200 || !catalog || catalog.ok !== true) {
    fail(`GET /api/products status=${prodRes ? prodRes.status : "n/a"} body=${(prodText || "(empty)").slice(0, 400)}`);
  }
  if (catalog.live === false) {
    fail("GET /api/products reports live=false — D1 not bound (demo mode); /api/orders would return 503");
  }
  const live = (catalog.products || []).filter(
    (p) => p && p.slug && p.live !== false && p.active !== false
  );
  if (!live.length) {
    fail("no live products in /api/products response — cannot build a test order");
  }
  const picked = live.slice(0, 2); // 1 or 2 items, qty 1 each
  for (const p of picked) info(`picked slug=${p.slug} price=${p.price}`);

  const items = picked.map((p) => ({ slug: p.slug, qty: 1 }));
  const body = { customer: CUSTOMER, payment: PAYMENT, items };

  // 2) effective shipping settings (same source the server reads; safe defaults otherwise)
  let shippingCfg = { dhaka: 60, outside: 120, freeOver: 2000 };
  try {
    const cfgRes = await fetch(`${BASE}/api/config`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const cfg = await cfgRes.json();
    if (cfgRes.status === 200 && cfg?.ok && cfg?.shipping) shippingCfg = cfg.shipping;
    info(`shipping config: dhaka=${shippingCfg.dhaka} outside=${shippingCfg.outside} freeOver=${shippingCfg.freeOver}`);
  } catch {
    info("could not read /api/config — using server defaults (dhaka=60 outside=120 freeOver=2000)");
  }

  // 3) place the guest order — exactly the headers the storefront sends
  //    (Content-Type; browsers add Origin on same-origin POSTs → we add it too)
  let res, text = "";
  try {
    res = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Origin": BASE },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    text = await res.text();
  } catch (e) {
    fail(`POST /api/orders network error: ${e.message}`);
  }
  let data = null;
  try { data = JSON.parse(text); } catch { /* non-JSON body → reported raw below */ }

  if (res.status !== 200 || !data || data.ok !== true || !data.orderNo) {
    const bodyOut = data ? JSON.stringify(data) : (text || "(empty)").slice(0, 400);
    fail(`status=${res.status} body=${bodyOut}`);
  }

  // 4) assert totals against the exact server rule
  const expected = expectedTotals(picked, shippingCfg);
  if (data.subtotal !== expected.subtotal || data.shipping !== expected.shipping || data.total !== expected.total) {
    fail(
      `status=200 totals mismatch — got subtotal=${data.subtotal} shipping=${data.shipping} total=${data.total}, ` +
      `expected subtotal=${expected.subtotal} shipping=${expected.shipping} total=${expected.total} ` +
      `(cfg=${JSON.stringify(shippingCfg)})`
    );
  }

  console.log(`ORDER TEST: PASS status=${res.status} order_no=${data.orderNo} total=${data.total} expected=${expected.total}`);
  process.exit(0);
}

/* ── mode 2: cleanup via Cloudflare D1 REST API ─────────────────────────── */

function esc(s) {
  // Escape single quotes for SQL string literals (defense in depth on top of
  // the strict order_no format check).
  return String(s).replace(/'/g, "''");
}

async function cleanup(orderNoRaw) {
  if (!orderNoRaw) {
    console.log("CLEANUP FAIL --cleanup requires an order_no argument, e.g. JX-20260101-ABC123");
    process.exit(1);
  }
  const orderNo = String(orderNoRaw).trim().toUpperCase();
  // Real format from orderNo(): JX-YYYYMMDD- then 6 base36 chars uppercased.
  if (!/^JX-\d{8}-[A-Z0-9]{1,12}$/.test(orderNo)) {
    console.log(`CLEANUP FAIL order_no "${orderNoRaw}" does not match JX-YYYYMMDD-XXXXXX — refusing to run SQL`);
    process.exit(1);
  }
  const { CF_API_TOKEN, CF_ACCOUNT_ID, CF_DATABASE_ID } = process.env;
  const missing = [
    ["CF_API_TOKEN", CF_API_TOKEN],
    ["CF_ACCOUNT_ID", CF_ACCOUNT_ID],
    ["CF_DATABASE_ID", CF_DATABASE_ID],
  ].filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    console.log(`CLEANUP FAIL missing env vars: ${missing.join(", ")} — nothing was deleted`);
    process.exit(1);
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/d1/database/${CF_DATABASE_ID}/query`;
  async function d1(sql) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Authorization": `Bearer ${CF_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    let data = null;
    try { data = await res.json(); } catch { /* handled below */ }
    if (!res.ok || !data || data.success !== true || !Array.isArray(data.result)) {
      const msg = data?.errors?.map((e) => e?.message).join("; ") || `HTTP ${res.status}`;
      throw new Error(`D1 query failed: ${msg}`);
    }
    return data.result[0] || {};
  }

  try {
    const safeNo = esc(orderNo);

    // 1) delete the order
    const del = await d1(`DELETE FROM orders WHERE order_no = '${safeNo}'`);
    const affected = Number(del.meta?.changes ?? del.meta?.row_count ?? NaN);
    if (!Number.isFinite(affected)) {
      info("warning: D1 did not report a rows-affected count (meta.changes missing)");
    } else if (affected === 0) {
      info(`warning: DELETE matched 0 rows — order ${orderNo} may already be deleted`);
    } else {
      info(`DELETE affected ${affected} row(s)`);
    }

    // 2) verify it is gone
    const cnt = await d1(`SELECT COUNT(*) AS n FROM orders WHERE order_no = '${safeNo}'`);
    const remaining = Number(cnt.results?.[0]?.n ?? NaN);
    if (!Number.isFinite(remaining)) {
      console.log("CLEANUP FAIL could not parse SELECT COUNT(*) result from D1 response");
      process.exit(1);
    }
    if (remaining !== 0) {
      console.log(`CLEANUP FAIL order ${orderNo} still present in orders (COUNT=${remaining}) after DELETE`);
      process.exit(1);
    }

    // 3) hygiene: the order POST also upserts a customers row keyed on phone.
    //    Remove the exact test identity (phone AND name must both match).
    try {
      const cdel = await d1(
        `DELETE FROM customers WHERE phone = '${esc(CUSTOMER.phone)}' AND name = '${esc(CUSTOMER.name)}'`
      );
      const cAffected = Number(cdel.meta?.changes ?? cdel.meta?.row_count ?? 0);
      info(`customers cleanup affected ${cAffected} row(s) (phone=${CUSTOMER.phone})`);
    } catch (e) {
      info(`warning: customers cleanup skipped: ${e.message} (order itself is already deleted)`);
    }

    console.log(`CLEANUP OK order_no=${orderNo} deleted=${Number.isFinite(affected) ? affected : "?"} remaining=0`);
    process.exit(0);
  } catch (e) {
    console.log(`CLEANUP FAIL ${e.message}`);
    process.exit(1);
  }
}

/* ── entry ──────────────────────────────────────────────────────────────── */

const args = process.argv.slice(2);
const cleanupIdx = args.indexOf("--cleanup");
if (cleanupIdx !== -1) {
  await cleanup(args[cleanupIdx + 1]);
} else if (args.length) {
  console.log("Usage:");
  console.log("  mode 1 (place):  BASE=https://jxshoesbd.com node scripts/prod-order-test.mjs");
  console.log("  mode 2 (cleanup): CF_ACCOUNT_ID=… CF_DATABASE_ID=… CF_API_TOKEN=… node scripts/prod-order-test.mjs --cleanup JX-YYYYMMDD-ABCDEF");
  process.exit(1);
} else {
  await place();
}
