import { json, err, requireAdmin, csrfOK, logAdmin } from "../_lib.js";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
// Same lifecycle the admin UI enforces (OrdersAdmin NEXT_STATUS): delivered/cancelled are final.
const NEXT_STATUS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export async function onRequestGet({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  const row = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(Number(params.id)).first();
  if (!row) return err("Order not found", 404);
  return json({ ok: true, order: row });
}

export async function onRequestPatch({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  if (!STATUSES.includes(body?.status)) return err("Invalid status");
  const existing = await env.DB.prepare("SELECT status FROM orders WHERE id = ?").bind(id).first();
  if (!existing) return err("Order not found", 404);
  const allowed = NEXT_STATUS[existing.status] || [];
  if (!allowed.includes(body.status)) {
    return err(`Invalid transition: ${existing.status} → ${body.status}. Allowed: ${allowed.length ? allowed.join(", ") : "none (final status)"}`, 409);
  }
  const res = await env.DB.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(body.status, id).run();
  if (!res.meta.changes) return err("Order not found", 404);
  await logAdmin(env, "order.status", `#${id}`, body.status, request);
  const row = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first();
  return json({ ok: true, order: row });
}

export async function onRequestDelete({ request, env, params }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err("Invalid id");
  const row = await env.DB.prepare("SELECT order_no FROM orders WHERE id = ?").bind(id).first();
  const res = await env.DB.prepare("DELETE FROM orders WHERE id = ?").bind(id).run();
  if (!res.meta.changes) return err("Order not found", 404);
  await logAdmin(env, "order.delete", row?.order_no || `#${id}`, null, request);
  return json({ ok: true });
}
