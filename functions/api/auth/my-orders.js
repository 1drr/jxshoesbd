import { json, requireCustomer } from "../_lib.js";

/* Customer: my order history — orders placed on this account plus older guest
   orders that were placed with the same phone number. */
export async function onRequestGet({ request, env }) {
  const { account, response } = await requireCustomer(request, env);
  if (response) return response;

  const rows = await env.DB.prepare(
    `SELECT * FROM orders WHERE user_id = ? OR (phone = ? AND user_id IS NULL)
     ORDER BY id DESC LIMIT 100`
  ).bind(account.id, account.phone || "").all();

  const orders = rows.results.map((r) => {
    let items = [];
    try { items = JSON.parse(r.items || "[]"); } catch { /* ignore */ }
    return {
      orderNo: r.order_no,
      placedAt: r.created_at ? r.created_at.replace(" ", "T") + "Z" : null,
      status: r.status || "pending",
      payment: r.payment_method || "cod",
      subtotal: r.subtotal,
      shipping: r.shipping,
      total: r.total,
      items,
    };
  });
  return json({ ok: true, orders });
}
