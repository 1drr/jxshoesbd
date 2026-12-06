import { json, err, requireAdmin } from "./_lib.js";

export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!env.DB) return json({ ok: true, stats: {}, recent: [] });
  const [prod, orders, pending, revenue, byStatus, recent] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM products WHERE active = 1").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM orders").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'").first(),
    env.DB.prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status != 'cancelled'").first(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").all(),
    env.DB.prepare("SELECT id, order_no, customer_name, phone, total, status, created_at FROM orders ORDER BY id DESC LIMIT 8").all(),
  ]);
  const last7 = await env.DB.prepare(
    "SELECT date(created_at) AS day, COUNT(*) AS n, COALESCE(SUM(total),0) AS amt FROM orders WHERE created_at >= datetime('now','-7 days') GROUP BY day ORDER BY day"
  ).all();
  return json({
    ok: true,
    stats: {
      products: prod?.n || 0,
      orders: orders?.n || 0,
      pending: pending?.n || 0,
      revenue: revenue?.s || 0,
      byStatus: Object.fromEntries(byStatus.results.map((r) => [r.status, r.n])),
      last7: last7.results,
    },
    recent: recent.results,
  });
}
