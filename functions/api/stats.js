import { json, err, requireAdmin } from "./_lib.js";

export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!env.DB) return json({ ok: true, stats: {}, recent: [] });
  const [prod, orders, pending, revenue, byStatus, recent, today, week] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM products WHERE active = 1").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM orders").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'").first(),
    env.DB.prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status != 'cancelled'").first(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").all(),
    env.DB.prepare("SELECT id, order_no, customer_name, phone, total, status, created_at FROM orders ORDER BY id DESC LIMIT 8").all(),
    /* today's revenue (local server date) for the data-driven dashboard */
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS s FROM orders WHERE status != 'cancelled' AND date(created_at) = date('now')").first(),
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS s FROM orders WHERE status != 'cancelled' AND created_at >= datetime('now','-7 days')").first(),
  ]);
  const last7 = await env.DB.prepare(
    "SELECT date(created_at) AS day, COUNT(*) AS n, COALESCE(SUM(total),0) AS amt FROM orders WHERE created_at >= datetime('now','-7 days') GROUP BY day ORDER BY day"
  ).all();

  /* top products of the last 30 days from order items — each order stores
     its cart as JSON [{name, qty, price, ...}]; aggregate by product name */
  const itemRows = await env.DB.prepare(
    "SELECT items FROM orders WHERE created_at >= datetime('now','-30 days')"
  ).all();
  const agg = new Map();
  for (const r of itemRows.results) {
    let items = [];
    try { items = JSON.parse(r.items || "[]"); } catch { /* skip malformed */ }
    for (const it of items) {
      if (!it?.name) continue;
      const cur = agg.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
      cur.qty += Number(it.qty) || 0;
      cur.revenue += (Number(it.qty) || 0) * (Number(it.price) || 0);
      agg.set(it.name, cur);
    }
  }
  const topProducts = [...agg.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

  return json({
    ok: true,
    stats: {
      products: prod?.n || 0,
      orders: orders?.n || 0,
      pending: pending?.n || 0,
      revenue: revenue?.s || 0,
      byStatus: Object.fromEntries(byStatus.results.map((r) => [r.status, r.n])),
      last7: last7.results,
      today: { orders: today?.n || 0, revenue: today?.s || 0 },
      week: { orders: week?.n || 0, revenue: week?.s || 0 },
      aov: orders?.n ? Math.round((revenue?.s || 0) / orders.n) : 0,
      topProducts,
    },
    recent: recent.results,
  });
}
