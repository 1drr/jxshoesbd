import { json, err, requireAdmin } from "../_lib.js";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

function orderNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `JX-${ymd}-${rand}`;
}

export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  let stmt = "SELECT * FROM orders";
  if (status && STATUSES.includes(status)) stmt += ` WHERE status = '${status}'`;
  stmt += " ORDER BY id DESC LIMIT 500";
  const rows = await env.DB.prepare(stmt).all();
  return json({ ok: true, orders: rows.results });
}

/* Public: storefront checkout. Prices are re-validated from the database — never trusted from the client. */
export async function onRequestPost({ request, env }) {
  if (!env.DB) return err("Orders are not available in demo mode", 503);
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }

  const name = String(body?.customer?.name || "").trim();
  const phone = String(body?.customer?.phone || "").trim();
  const email = String(body?.customer?.email || "").trim();
  const address = String(body?.customer?.address || "").trim();
  const city = String(body?.customer?.city || "").trim();
  const note = String(body?.customer?.note || "").trim();
  const payment = ["cod", "bkash", "nagad", "card"].includes(body?.payment) ? body.payment : "cod";
  const items = Array.isArray(body?.items) ? body.items : [];

  if (name.length < 2) return err("Full name is required");
  if (!/^01\d{9}$/.test(phone)) return err("A valid Bangladeshi mobile number is required (e.g. 01712345678)");
  if (address.length < 8) return err("A complete delivery address is required");
  if (!items.length) return err("Cart is empty");
  if (items.length > 50) return err("Too many items");

  // validate items against the live catalog
  const validated = [];
  for (const it of items) {
    const slug = String(it.slug || "");
    const qty = Math.min(Math.max(Math.round(Number(it.qty) || 0), 1), 10);
    if (!slug || !qty) return err("Invalid cart item");
    const row = await env.DB.prepare("SELECT slug, name, price, images, active FROM products WHERE slug = ?").bind(slug).first();
    if (!row || !row.active) return err(`Product unavailable: ${slug}`, 409);
    let image = "";
    try { image = (JSON.parse(row.images || "[]"))[0] || ""; } catch { /* ignore */ }
    validated.push({ slug: row.slug, name: row.name, price: row.price, qty, size: String(it.size || ""), color: String(it.color || ""), image });
  }

  const subtotal = validated.reduce((s, x) => s + x.price * x.qty, 0);
  let shipping = 0;
  try {
    const s = await env.DB.prepare("SELECT value FROM settings WHERE key = 'shipping'").first();
    const cfg = s?.value ? JSON.parse(s.value) : null;
    if (cfg) shipping = subtotal >= (cfg.freeOver ?? 2000) ? 0 : (city.toLowerCase().includes("dhaka") ? cfg.dhaka : cfg.outside);
    else shipping = subtotal >= 2000 ? 0 : (city.toLowerCase().includes("dhaka") ? 60 : 120);
  } catch { shipping = subtotal >= 2000 ? 0 : 60; }
  const total = subtotal + shipping;

  const no = orderNo();
  await env.DB.prepare(
    `INSERT INTO orders (order_no, customer_name, phone, email, address, city, note, payment_method, subtotal, shipping, total, status, items)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
  ).bind(no, name, phone, email || null, address, city, note, payment, subtotal, shipping, total, JSON.stringify(validated)).run();

  // upsert customer
  await env.DB.prepare(
    `INSERT INTO customers (name, phone, email, address, city, orders_count, total_spent, first_order, last_order)
     VALUES (?, ?, ?, ?, ?, 1, ?, datetime('now'), datetime('now'))
     ON CONFLICT(phone) DO UPDATE SET
       name=excluded.name, email=excluded.email, address=excluded.address, city=excluded.city,
       orders_count=customers.orders_count+1, total_spent=customers.total_spent+excluded.total_spent,
       last_order=datetime('now')`
  ).bind(name, phone, email || null, address, city, total).run();

  return json({ ok: true, orderNo: no, subtotal, shipping, total });
}
