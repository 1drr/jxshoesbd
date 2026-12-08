"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { tk } from "@/lib/format";
import { IconShield } from "@/components/Icons";

const PAYMENTS = [
  { id: "cod", label: "Cash on Delivery", note: "Pay when you receive" },
  { id: "bkash", label: "bKash", note: "Mobile wallet" },
  { id: "nagad", label: "Nagad", note: "Mobile wallet" },
  { id: "card", label: "Card / Online", note: "VISA, Mastercard, AMEX" },
];

export default function CheckoutPage() {
  const { cart, subtotal, clearCart, ready } = useCart();
  const { saveOrder, user, refreshOrders } = useAuth();
  const [payment, setPayment] = useState("cod");
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "Dhaka", email: "" });
  const [errors, setErrors] = useState({});
  /* shipping rules come from the admin Settings (audit G-2) — same source the
     server charges at submit; 80/2000 are only the pre-fetch fallback */
  const [shipCfg, setShipCfg] = useState(null);
  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then((d) => { if (d?.ok && d.shipping) setShipCfg(d.shipping); }).catch(() => {});
  }, []);
  const shipping = !shipCfg
    ? (subtotal >= 2000 || cart.length === 0 ? 0 : 80)
    : (cart.length === 0 || subtotal >= shipCfg.freeOver ? 0 : (form.city.toLowerCase().includes("dhaka") ? shipCfg.dhaka : shipCfg.outside));

  /* signed-in customer: prefill delivery info from the saved profile (once) */
  const prefilled = useRef(false);
  useEffect(() => {
    if (!ready || !user || prefilled.current) return;
    prefilled.current = true;
    setForm((f) => ({
      ...f,
      name: f.name || user.name || "",
      phone: f.phone || user.phone || "",
      address: f.address || user.address || "",
      city: f.city === "Dhaka" && user.city ? user.city : f.city,
      email: f.email || user.email || "",
    }));
  }, [ready, user]);

  /* shipping is computed from the admin-configured rules (see shipCfg above) */
  const total = subtotal + shipping;
  /* free-shipping progress hint uses the live admin-configured threshold */
  const freeOver = shipCfg?.freeOver ?? 2000;

  if (!ready) return null;

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <svg viewBox="0 0 24 24" className="h-10 w-10 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 13 4 4L19 7" />
          </svg>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-neutral-900">Order Placed Successfully!</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Thank you, {done.name}! Your order <span className="font-bold text-neutral-800">{done.orderNo}</span> has been
          received. We will call you at {done.phone} to confirm delivery.
        </p>
        <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 text-left text-sm">
          <p className="flex justify-between py-1"><span className="text-neutral-500">Order Number</span><span className="font-bold">{done.orderNo}</span></p>
          <p className="flex justify-between py-1"><span className="text-neutral-500">Amount</span><span className="font-bold">{tk(done.total)}</span></p>
          <p className="flex justify-between py-1"><span className="text-neutral-500">Payment</span><span className="font-bold">{done.payment}</span></p>
          <p className="flex justify-between py-1"><span className="text-neutral-500">Delivery Time</span><span className="font-bold">2–4 days</span></p>
        </div>
        <p className="mt-4 text-xs text-neutral-400">{done.real ? "Your order is saved in the store system — the shop team will contact you shortly." : "This is a demo checkout — no real payment was processed."}</p>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800">
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-neutral-900">Nothing to checkout</h1>
        <p className="mt-2 text-sm text-neutral-500">Your cart is empty. Add some shoes first!</p>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800">
          Browse Shoes
        </Link>
      </div>
    );
  }

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) errs.phone = "Enter a valid BD mobile number (01XXXXXXXXX)";
    if (!form.address.trim()) errs.address = "Address is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setPlacing(true);
    const label = PAYMENTS.find((p) => p.id === payment).label;
    const items = cart.map((x) => ({
      slug: x.slug, name: x.name, brand: x.brand, image: x.image,
      size: x.size, color: x.color, qty: x.qty, price: x.price,
    }));
    const localOrder = { orderNo: "JG" + Date.now().toString().slice(-8), items, subtotal, shipping, total, payment: label };

    // try the live order API (admin backend); fall back to demo mode if unavailable
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            city: form.city,
            note: "",
          },
          payment,
          items,
        }),
      });
      /* a non-JSON answer (Next dev has no Pages Functions → HTML 404) means the
         backend is missing entirely → demo fallback, same as the auth provider */
      const ct = res.headers.get("content-type") || "";
      if (res.status === 404 || !ct.includes("application/json")) {
        throw Object.assign(new Error("Backend unavailable"), { unavailable: true });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Order failed");
      saveOrder({ ...localOrder, orderNo: data.orderNo, total: data.total, subtotal: data.subtotal, shipping: data.shipping, placedAt: new Date().toISOString(), status: "Pending" });
      if (user) refreshOrders(); // pull the server copy into the account dashboard
      setDone({ ...form, total: data.total, orderNo: data.orderNo, payment: label, real: true });
      clearCart();
      setPlacing(false);
      return;
    } catch (apiErr) {
      const msg = String(apiErr?.message || "");
      // validation/business errors are shown; backend unavailable → demo fallback below
      if (!apiErr?.unavailable && msg && !/not available in demo mode|Failed to fetch|NetworkError|Unexpected token/i.test(msg)) {
        setErrors({ form: msg });
        setPlacing(false);
        return;
      }
    }

    // demo fallback (no backend)
    saveOrder({ ...localOrder, placedAt: new Date().toISOString(), status: "Confirmed" });
    setTimeout(() => {
      setDone({ ...form, total, orderNo: localOrder.orderNo, payment: label, real: false });
      clearCart();
      setPlacing(false);
    }, 600);
  }

  const inputCls =
    "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-red-600 focus:ring-2 focus:ring-red-100";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">Checkout</h1>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
        <IconShield className="h-3.5 w-3.5 text-emerald-600" /> Your order reaches our store team instantly
      </p>

      <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* delivery info */}
          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-neutral-900">1. Delivery Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Full Name *</label>
                <input
                  className={inputCls}
                  placeholder="e.g. Rahim Ahmed"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <p className="mt-1 text-xs font-semibold text-red-700">{errors.name}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Mobile Number *</label>
                <input
                  className={inputCls}
                  placeholder="01XXXXXXXXX"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                {errors.phone && <p className="mt-1 text-xs font-semibold text-red-700">{errors.phone}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">City</label>
                <select
                  className={inputCls}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                >
                  {["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur", "Other"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Email (optional)</label>
                <input
                  className={inputCls}
                  placeholder="you@example.com"
                  type="email"
                  value={form.email || ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Full Address *</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  placeholder="House, road, area — e.g. House 12, Road 5, Dhanmondi"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
                {errors.address && <p className="mt-1 text-xs font-semibold text-red-700">{errors.address}</p>}
              </div>
            </div>
          </section>

          {/* payment */}
          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-neutral-900">2. Payment Method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPayment(p.id)}
                  className={`flex items-center justify-between rounded-lg border-2 px-4 py-3 text-left transition ${
                    payment === p.id ? "border-red-700 bg-red-50" : "border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">{p.label}</p>
                    <p className="text-xs text-neutral-500">{p.note}</p>
                  </div>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      payment === p.id ? "border-red-700 bg-red-700 ring-2 ring-red-200" : "border-neutral-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </section>
        </div>
        {errors.form && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{errors.form}</p>}

        {/* summary */}
        <aside className="h-fit self-start rounded-xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="text-base font-bold text-neutral-900">Your Order</h2>
          <div className="mt-3 max-h-52 space-y-3 overflow-y-auto">
            {cart.map((item) => (
              <div key={`${item.slug}-${item.size}-${item.color}`} className="flex items-center gap-3">
                <img src={item.image} alt="" className="h-12 w-12 rounded-md object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-xs font-semibold text-neutral-800">{item.name}</p>
                  <p className="text-[11px] text-neutral-400">Size {item.size} × {item.qty}</p>
                </div>
                <span className="text-xs font-bold text-neutral-900">{tk(item.price * item.qty)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd className="font-semibold">{tk(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Delivery</dt>
              <dd className="font-semibold text-emerald-600">{shipping === 0 ? "FREE" : tk(shipping)}</dd>
            </div>
            <p className="text-[11px] text-neutral-400">
              {shipping === 0
                ? `Free delivery on orders over ${tk(freeOver)}`
                : `Free delivery on orders over ${tk(freeOver)} · ${form.city.toLowerCase().includes("dhaka") ? "inside" : "outside"} Dhaka rate`}
            </p>
            <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-base">
              <dt className="font-bold">Total</dt>
              <dd className="font-extrabold">{tk(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={placing}
            className="mt-4 w-full rounded-lg bg-red-700 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-60"
          >
            {placing ? "Placing Order..." : `Place Order — ${tk(total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
