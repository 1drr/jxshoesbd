"use client";

import { useEffect, useState } from "react";
import { api, tk, notify, confirmDialog } from "@/lib/admin-api";

export default function CustomersAdmin() {
  const [customers, setCustomers] = useState(null);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/customers")
      .then((d) => { setCustomers(d.customers); setTotal(d.total || 0); setHasMore(!!d.hasMore); })
      .catch((e) => setError(e.message));
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const d = await api(`/api/customers?offset=${customers.length}`);
      setCustomers((prev) => [...prev, ...d.customers]);
      setHasMore(!!d.hasMore);
    } catch (e) { notify(e.message, "error"); } finally { setLoadingMore(false); }
  }

  async function remove(c) {
    const ok = await confirmDialog(`Delete customer ${c.name}? Their orders are kept.`, { danger: true, action: "Delete", title: "Delete customer" });
    if (!ok) return;
    try {
      await api(`/api/customers?id=${c.id}`, { method: "DELETE" });
      setCustomers((prev) => prev.filter((x) => x.id !== c.id));
      setTotal((t) => Math.max(0, t - 1));
      notify(`Customer ${c.name} deleted`, "success");
    } catch (e) { notify(e.message, "error"); }
  }

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!customers) return <div className="h-64 animate-pulse rounded-xl bg-neutral-200" />;

  const list = customers.filter((c) =>
    [c.name, c.phone, c.email, c.city].filter(Boolean).some((v) => String(v).toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <input
        value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, phone, email or city…"
        className="w-full rounded-lg border border-neutral-200 px-4 py-2.5 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-700/20 sm:max-w-sm"
      />
      <p className="text-xs font-semibold text-neutral-400">Showing {list.length} of {customers.length} loaded · {total} total</p>
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-neutral-50 text-left text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Spent</th><th className="px-4 py-3">Last order</th><th className="px-4 py-3"></th></tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-neutral-100 transition hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <span className="block font-bold text-neutral-900">{c.name}</span>
                    <span className="text-xs text-neutral-400">Customer since {String(c.first_order || c.created_at).slice(0, 10)}</span>
                  </td>
                  <td className="px-4 py-3"><span className="block text-neutral-700">{c.phone}</span><span className="text-xs text-neutral-400">{c.email || "—"}</span></td>
                  <td className="px-4 py-3 text-neutral-600">{c.city || "—"}</td>
                  <td className="px-4 py-3"><span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-700">{c.live_orders ?? c.orders_count}</span></td>
                  <td className="px-4 py-3 font-semibold text-neutral-900">{tk(c.total_spent)}</td>
                  <td className="px-4 py-3 text-neutral-400">{String(c.last_order || "—").slice(0, 10)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => remove(c)} className="rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-500 transition hover:border-red-300 hover:text-red-700">Delete</button>
                  </td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan="7" className="px-4 py-10 text-center text-sm text-neutral-400">{customers.length ? "No customers match your search." : "No customers yet — they appear automatically when an order is placed."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {hasMore && !q && (
        <button
          onClick={loadMore} disabled={loadingMore}
          className="w-full rounded-full border border-neutral-300 bg-white py-3 text-xs font-bold uppercase tracking-wider text-neutral-700 transition hover:border-neutral-500 disabled:opacity-40"
        >
          {loadingMore ? "Loading…" : `Load ${Math.min(100, total - customers.length)} more customers`}
        </button>
      )}
    </div>
  );
}
