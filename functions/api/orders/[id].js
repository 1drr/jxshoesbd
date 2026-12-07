import { json, err, requireAdmin, csrfOK, logAdmin } from "../_lib.js";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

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
