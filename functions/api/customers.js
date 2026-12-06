import { json, err, requireAdmin, csrfOK } from "./_lib.js";

export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  const rows = await env.DB.prepare(
    "SELECT c.*, (SELECT COUNT(*) FROM orders o WHERE o.phone = c.phone AND o.status != 'cancelled') AS live_orders FROM customers c ORDER BY c.total_spent DESC LIMIT 500"
  ).all();
  return json({ ok: true, customers: rows.results });
}

export async function onRequestDelete({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!Number.isInteger(id)) return err("Invalid id");
  await env.DB.prepare("DELETE FROM customers WHERE id = ?").bind(id).run();
  return json({ ok: true });
}
