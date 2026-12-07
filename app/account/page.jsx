"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { tk } from "@/lib/format";
import { IconBox, IconHeart, IconCart, IconArrowRight, IconGift, IconTruck } from "@/components/Icons";

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "—";
  }
}

const PAYMENT_LABELS = { cod: "Cash on Delivery", bkash: "bKash", nagad: "Nagad", card: "Card / Online" };

function statusLabel(s) {
  const v = String(s || "").trim();
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : "Confirmed";
}

export default function AccountDashboard() {
  const { user, orders } = useAuth();
  const { count, wish } = useCart();

  const stats = [
    { label: "Total Orders", value: orders.length, icon: IconBox, href: "#orders" },
    { label: "Wishlist Items", value: wish.length, icon: IconHeart, href: "/wishlist" },
    { label: "Items in Cart", value: count, icon: IconCart, href: "/cart" },
  ];

  const quick = [
    { label: "Browse New Arrivals", href: "/shop", icon: IconArrowRight },
    { label: "Gift Vouchers", href: "/shop?sale=1", icon: IconGift },
    { label: "Delivery Info", href: "/shop", icon: IconTruck },
  ];

  return (
    <div className="space-y-6">
      {/* greeting */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="h-1 bg-red-700" />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-400">My Account</p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-neutral-950 sm:text-2xl">
              Hello, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              J.X Club member since {fmtDate(user.createdAt)}
            </p>
          </div>
          <Link
            href="/account/profile"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-950 px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-neutral-950 transition hover:bg-neutral-950 hover:text-white"
          >
            Edit Profile <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group rounded-xl border border-neutral-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgba(0,0,0,0.3)] sm:p-5"
          >
            <s.icon className="h-5 w-5 text-red-700" />
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">{s.value}</p>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* orders */}
      <section id="orders" className="rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2 className="text-base font-bold text-neutral-950">Recent Orders</h2>
          {orders.length > 5 && (
            <span className="text-xs font-semibold text-neutral-400">{orders.length} total</span>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
              <IconBox className="h-7 w-7" />
            </div>
            <p className="mt-4 text-sm font-bold text-neutral-900">No orders yet</p>
            <p className="mt-1 text-sm text-neutral-500">
              Your orders will appear here right after checkout. Start with a fresh pair!
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-red-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-red-800"
            >
              Browse Shoes <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {orders.slice(0, 5).map((o) => (
              <li key={o.orderNo} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-neutral-900">{o.orderNo}</p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    {fmtDate(o.placedAt)} · {o.items.reduce((s, x) => s + x.qty, 0)} item(s) ·{" "}
                    {PAYMENT_LABELS[o.payment] || o.payment}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                    o.status === "cancelled"
                      ? "bg-red-50 text-red-700"
                      : o.status === "delivered"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {statusLabel(o.status)}
                </span>
                <span className="text-sm font-extrabold text-neutral-950">{tk(o.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* quick links */}
      <section className="grid gap-3 sm:grid-cols-3">
        {quick.map((q) => (
          <Link
            key={q.label}
            href={q.href}
            className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-5 py-4 text-sm font-semibold text-neutral-800 transition hover:border-red-300 hover:text-red-700"
          >
            <span className="flex items-center gap-2.5">
              <q.icon className="h-4 w-4 text-red-700" />
              {q.label}
            </span>
            <IconArrowRight className="h-4 w-4 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-red-700" />
          </Link>
        ))}
      </section>
    </div>
  );
}
