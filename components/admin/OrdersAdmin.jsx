"use client";

import { useEffect, useMemo, useState } from "react";
import { api, tk, STATUS_COLORS, STATUS_LABEL, notify, confirmDialog } from "@/lib/admin-api";

const NEXT_STATUS = { pending: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered", "cancelled"], delivered: [], cancelled: [] };

export default function OrdersAdmin() {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  const load = () => api("/api/orders").then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const list = useMemo(
    () => (orders || []).filter((o) => filter === "all" || o.status === filter),
    [orders, filter]
  );

  async function setStatus(o, status) {
    try {
      const { order } = await api(`/api/orders/${o.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setOrders((prev) => prev.map((x) => (x.id === order.id ? order : x)));
      setSelected((s) => (s?.id === order.id ? order : s));
      notify(`Order ${o.order_no} marked ${STATUS_LABEL[status].toLowerCase()}`, "success");
    } catch (e) { notify(e.message, "error"); }
  }

  async function remove(o) {
    const ok = await confirmDialog(`Delete order ${o.order_no}? This cannot be undone.`, { danger: true, action: "Delete", title: "Delete order" });
    if (!ok) return;
    try {
      await api(`/api/orders/${o.id}`, { method: "DELETE" });
      setOrders((prev) => prev.filter((x) => x.id !== o.id));
      setSelected(null);
      notify(`Order ${o.order_no} deleted`, "success");
    } catch (e) { notify(e.message, "error"); }
  }

  /* drawer: Escape closes, background scroll is locked (audit L15) */
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [selected]);

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!orders) return <div className="h-64 animate-pulse rounded-xl bg-neutral-200" />;

  return (
    <div className="space-y-4">
      {/* filters — horizontal scroll on phones instead of wrapping */}
      <div className="hscroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
        {["all", "pending", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              filter === s ? "bg-neutral-950 text-white" : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
            }`}
          >
            {s === "all" ? "All" : STATUS_LABEL[s]} ({s === "all" ? orders.length : orders.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>

      {/* table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-neutral-50 text-left text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="px-4 py-3"></th></tr>
            </thead>
            <tbody>
              {list.map((o) => {
                let n = 0; try { n = JSON.parse(o.items || "[]").reduce((s, i) => s + i.qty, 0); } catch { /* ignore */ }
                return (
                  <tr key={o.id} className="border-t border-neutral-100 transition hover:bg-neutral-50">
                    <td className="px-4 py-3 font-bold text-neutral-900">{o.order_no}</td>
                    <td className="px-4 py-3"><span className="block text-neutral-900">{o.customer_name}</span><span className="text-xs text-neutral-400">{o.phone}</span></td>
                    <td className="px-4 py-3 text-neutral-600">{n}</td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{tk(o.total)}</td>
                    <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_COLORS[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
                    <td className="px-4 py-3 text-neutral-400">{String(o.created_at).slice(0, 10)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelected(o)} className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">View</button>
                    </td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan="7" className="px-4 py-10 text-center text-sm text-neutral-400">No orders in this view.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-4">
              <div>
                <p className="text-lg font-extrabold text-neutral-950">{selected.order_no}</p>
                <p className="text-xs text-neutral-400">{String(selected.created_at).slice(0, 16).replace("T", " ")}</p>
              </div>
              <span className={`rounded-full border px-3 py-1.5 text-xs font-bold ${STATUS_COLORS[selected.status]}`}>{STATUS_LABEL[selected.status]}</span>
            </div>

            <div className="space-y-5 px-5 py-5">
              {/* customer */}
              <div className="rounded-xl border border-neutral-200 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Customer</p>
                <p className="mt-1.5 font-bold text-neutral-900">{selected.customer_name}</p>
                <p className="text-sm text-neutral-600">{selected.phone}{selected.email ? ` · ${selected.email}` : ""}</p>
                <p className="mt-1 text-sm text-neutral-600">{selected.address}{selected.city ? `, ${selected.city}` : ""}</p>
                {selected.note && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-800">Note: {selected.note}</p>}
              </div>

              {/* items */}
              <div className="rounded-xl border border-neutral-200">
                <p className="border-b border-neutral-100 px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Items</p>
                {(() => {
                  let items = [];
                  try { items = JSON.parse(selected.items || "[]"); } catch { /* ignore */ }
                  return items.map((it, i) => (
                    <div key={i} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-0">
                      {it.image ? <img src={it.image} alt="" className="h-12 w-12 rounded-lg border border-neutral-100 object-cover" /> : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-neutral-900">{it.name}</p>
                        <p className="text-xs text-neutral-400">{[it.color, it.size && `Size ${it.size}`].filter(Boolean).join(" · ")} × {it.qty}</p>
                      </div>
                      <p className="text-sm font-bold text-neutral-900">{tk(it.price * it.qty)}</p>
                    </div>
                  ));
                })()}
                <div className="space-y-1.5 px-4 py-3 text-sm">
                  <div className="flex justify-between text-neutral-500"><span>Subtotal</span><span>{tk(selected.subtotal)}</span></div>
                  <div className="flex justify-between text-neutral-500"><span>Shipping</span><span>{selected.shipping ? tk(selected.shipping) : "Free"}</span></div>
                  <div className="flex justify-between border-t border-neutral-100 pt-1.5 text-base font-extrabold text-neutral-950"><span>Total</span><span>{tk(selected.total)}</span></div>
                  <p className="pt-1 text-xs text-neutral-400">Payment: {selected.payment_method === "cod" ? "Cash on Delivery" : selected.payment_method}</p>
                </div>
              </div>

              {/* actions */}
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Update status</p>
                <div className="flex flex-wrap gap-2">
                  {(NEXT_STATUS[selected.status] || []).map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(selected, s)}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        s === "cancelled" ? "border border-red-200 text-red-700 hover:bg-red-50" : "bg-neutral-950 text-white hover:bg-red-700"
                      }`}
                    >
                      {s === "confirmed" ? "Confirm order" : s === "shipped" ? "Mark shipped" : s === "delivered" ? "Mark delivered" : "Cancel order"}
                    </button>
                  ))}
                  {!NEXT_STATUS[selected.status]?.length && <p className="text-sm text-neutral-400">This order is final — no further status changes.</p>}
                </div>
              </div>

              <button onClick={() => remove(selected)} className="w-full rounded-full border border-red-200 py-2.5 text-xs font-bold uppercase tracking-wider text-red-700 transition hover:bg-red-50">
                Delete order permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
