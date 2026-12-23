"use client";

import { useEffect, useState } from "react";
import { api, tk, STATUS_COLORS, STATUS_LABEL } from "@/lib/admin-api";

function StatCard({ label, value, sub, tone = "neutral" }) {
  const tones = {
    neutral: "text-neutral-950",
    red: "text-red-700",
    green: "text-emerald-700",
  };
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-500">{label}</p>
      <p className={`mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl ${tones[tone]}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-neutral-400">{sub}</p>}
    </div>
  );
}

export default function DashboardAdmin({ goTo }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/stats").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!data) return <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />;

  const { stats, recent } = data;
  /* zero-fill: show all 7 days even with no orders (audit L17) — no misleading gaps */
  const byDay = Object.fromEntries((stats.last7 || []).map((d) => [d.day, d]));
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    last7.push(byDay[key] || { day: key, n: 0, amt: 0 });
  }
  const maxDay = Math.max(1, ...last7.map((d) => d.amt));

  return (
    <div className="space-y-6">
      {/* quick actions */}
      <div className="flex flex-wrap gap-2.5">
        <button onClick={() => goTo("new-product")} className="flex items-center gap-2 rounded-full bg-red-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M13 5v6h6v2h-6v6h-2v-6H5v-2h6V5h2Z" /></svg>
          Add new product
        </button>
        <button onClick={() => goTo("products")} className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-700 transition hover:border-neutral-500">Manage products</button>
        <button onClick={() => goTo("orders")} className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-700 transition hover:border-neutral-500">Manage orders</button>
        <a href="/" target="_blank" rel="noreferrer" className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-700 transition hover:border-neutral-500">View storefront ↗</a>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <StatCard label="Today's sales" value={tk(stats.today?.revenue)} tone="red" sub={`${stats.today?.orders || 0} order${stats.today?.orders === 1 ? "" : "s"} today`} />
        <StatCard label="This week" value={tk(stats.week?.revenue)} sub={`${stats.week?.orders || 0} orders in the last 7 days`} />
        <StatCard label="All-time revenue" value={tk(stats.revenue)} tone="green" sub={`Avg. order ${tk(stats.aov)} · ${stats.orders} orders`} />
        <StatCard label="Needs action" value={stats.pending || 0} tone="red" sub={`${stats.products} live products · pending orders`} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* last 7 days chart */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-3">
          <p className="text-sm font-extrabold text-neutral-950">Orders — last 7 days</p>
          <div className="mt-4 flex h-36 gap-2">
            {last7.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end">
                  {d.amt ? (
                    <div
                      className="w-full rounded-t-md bg-red-700/80 transition-all"
                      style={{ height: `${Math.max(6, (d.amt / maxDay) * 100)}%` }}
                      title={`${d.n} orders · ${tk(d.amt)}`}
                    />
                  ) : (
                    /* zero-day: a small dot reads as "no orders" instead of a
                       flat gray sliver that looks like a broken bar */
                    <span className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full bg-neutral-300" title="0 orders" />
                  )}
                </div>
                <span className="text-[10px] text-neutral-400">{d.day?.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* status breakdown */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <p className="text-sm font-extrabold text-neutral-950">Orders by status</p>
          <div className="mt-4 space-y-2.5">
            {["pending", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
              <div key={s} className="flex items-center justify-between">
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_COLORS[s]}`}>{STATUS_LABEL[s]}</span>
                <span className="text-sm font-extrabold text-neutral-950">{stats.byStatus?.[s] || 0}</span>
              </div>
            ))}
          </div>
          <button onClick={() => goTo("orders")} className="mt-5 w-full rounded-full bg-neutral-950 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-700">
            Manage orders
          </button>
        </div>

        {/* top products of the last 30 days — aggregated from order items */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 lg:col-span-2">
          <p className="text-sm font-extrabold text-neutral-950">Top products — 30 days</p>
          {stats.topProducts?.length ? (
            <ol className="mt-3 divide-y divide-neutral-100">
              {stats.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-[11px] font-extrabold text-neutral-500">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-800" title={p.name}>{p.name}</span>
                  <span className="shrink-0 text-xs font-bold text-neutral-400">{p.qty} sold</span>
                  <span className="w-20 shrink-0 text-right text-sm font-extrabold text-neutral-950">{tk(p.revenue)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[13px] leading-relaxed text-neutral-400">
              No sales in the last 30 days yet. Your best sellers appear here as soon as orders come in.
            </p>
          )}
        </div>
      </div>

      {/* recent orders */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm font-extrabold text-neutral-950">Recent orders</p>
          <button onClick={() => goTo("orders")} className="-my-2 rounded px-1 py-2 text-xs font-bold text-red-700 hover:underline">View all</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-neutral-50 text-left text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr><th className="px-5 py-2.5">Order</th><th className="px-5 py-2.5">Customer</th><th className="px-5 py-2.5">Total</th><th className="px-5 py-2.5">Status</th><th className="px-5 py-2.5">Date</th></tr>
            </thead>
            <tbody>
              {(recent || []).map((o) => (
                <tr key={o.id} className="border-t border-neutral-100">
                  <td className="px-5 py-3 font-bold text-neutral-900">{o.order_no}</td>
                  <td className="px-5 py-3 text-neutral-600">{o.customer_name}</td>
                  <td className="px-5 py-3 font-semibold text-neutral-900">{tk(o.total)}</td>
                  <td className="px-5 py-3"><span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_COLORS[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
                  <td className="px-5 py-3 text-neutral-400">{String(o.created_at).slice(0, 16).replace("T", " ")}</td>
                </tr>
              ))}
              {!recent?.length && (
                <tr><td colSpan="5" className="px-5 py-8 text-center text-sm text-neutral-400">No orders yet. Orders placed on the storefront appear here instantly.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
