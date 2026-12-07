import { json, err, requireAdmin, csrfOK, logAdmin } from "./_lib.js";

const PAGE = 100;

export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!env.DB) return json({ ok: true, customers: [], total: 0, offset: 0 });
  const url = new URL(request.url);
  const offset = Math.max(0, Math.round(Number(url.searchParams.get("offset")) || 0));
  const rows = await env.DB.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM orders o WHERE o.phone = c.phone AND o.status != 'cancelled') AS live_orders
     FROM customers c ORDER BY c.total_spent DESC LIMIT ? OFFSET ?`
  ).bind(PAGE, offset).all();
  const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM customers").first();
  return json({
    ok: true,
    customers: rows.results,
    total: total?.n || 0,
    offset,
    hasMore: offset + rows.results.length < (total?.n || 0),
  });
}

export async function onRequestDelete({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isInteger(id)) return err("Invalid id");
  const row = await env.DB.prepare("SELECT name, phone FROM customers WHERE id = ?").bind(id).first();
  const res = await env.DB.prepare("DELETE FROM customers WHERE id = ?").bind(id).run();
  if (!res.meta.changes) return err("Customer not found", 404);
  await logAdmin(env, "customer.delete", row?.phone, row?.name, request);
  return json({ ok: true });
}
