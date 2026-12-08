"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { tk } from "@/lib/format";
import { IconTrash, IconArrowRight } from "@/components/Icons";

export default function CartPage() {
  const { cart, setQty, removeFromCart, subtotal, ready } = useCart();
  /* delivery estimate comes from the admin-configured shipping rules (/api/config),
     same source the server charges at checkout — no hardcoded 80/2000 estimate */
  const [shipCfg, setShipCfg] = useState(null);
  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.ok && d.shipping) setShipCfg(d.shipping); })
      .catch(() => { /* keep fallback below */ });
  }, []);
  const freeOver = shipCfg?.freeOver ?? 2000;
  const dhakaRate = shipCfg?.dhaka ?? 80;
  const shipping = subtotal >= freeOver || cart.length === 0 ? 0 : dhakaRate;
  const total = subtotal + shipping;
  const progress = Math.min(100, (subtotal / freeOver) * 100);

  if (!ready) return null;

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
          <svg viewBox="0 0 24 24" className="h-9 w-9 text-neutral-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4h2l2.6 12.4a1.5 1.5 0 0 0 1.47 1.2h8.46a1.5 1.5 0 0 0 1.47-1.2L21 8H6" />
            <circle cx="9.5" cy="21" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="17.5" cy="21" r="1.4" fill="currentColor" stroke="none" />
          </svg>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-neutral-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-neutral-500">Add your favourite pair of shoes to the cart</p>
        <Link href="/shop" className="mt-6 inline-flex items-center gap-2 rounded-full bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800">
          Start Shopping <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
        Shopping Cart <span className="text-base font-semibold text-neutral-400">({cart.reduce((s, x) => s + x.qty, 0)} items)</span>
      </h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* items */}
        <div>
          {subtotal < freeOver && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-semibold text-amber-800">
                Add {tk(freeOver - subtotal)} more for FREE delivery inside Dhaka!
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-200">
                <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
            {cart.map((item) => (
              <div key={`${item.slug}-${item.size}-${item.color}`} className="flex gap-4 p-4">
                <Link href={`/product?slug=${item.slug}`} className="shrink-0">
                  <img src={item.image} alt={item.name} className="h-24 w-24 rounded-lg object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">{item.brand}</p>
                  <Link href={`/product?slug=${item.slug}`} className="line-clamp-1 text-sm font-semibold text-neutral-900 hover:text-red-700">
                    {item.name}
                  </Link>
                  <p className="mt-1 text-xs text-neutral-500">
                    Size: <span className="font-semibold text-neutral-700">{item.size}</span> · Color:{" "}
                    <span className="font-semibold text-neutral-700">{item.color}</span>
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex items-center rounded-lg border border-neutral-300">
                      <button onClick={() => setQty(item.slug, item.size, item.color, item.qty - 1)} className="px-3 py-1.5 font-bold text-neutral-600 hover:text-red-700">−</button>
                      <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                      <button onClick={() => setQty(item.slug, item.size, item.color, item.qty + 1)} className="px-3 py-1.5 font-bold text-neutral-600 hover:text-red-700">+</button>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-bold text-neutral-900">{tk(item.price * item.qty)}</span>
                      <button
                        onClick={() => removeFromCart(item.slug, item.size, item.color)}
                        className="text-neutral-400 transition hover:text-red-600"
                        aria-label="Remove"
                      >
                        <IconTrash className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* summary */}
        <aside className="h-fit self-start rounded-xl border border-neutral-200 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="text-base font-bold text-neutral-900">Order Summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd className="font-semibold text-neutral-900">{tk(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Delivery</dt>
              <dd className="font-semibold text-emerald-600">{shipping === 0 ? "FREE" : tk(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base">
              <dt className="font-bold text-neutral-900">Total</dt>
              <dd className="font-extrabold text-neutral-900">{tk(total)}</dd>
            </div>
          </dl>
          <Link
            href="/checkout"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 py-3 text-sm font-bold text-white transition hover:bg-red-800"
          >
            Proceed to Checkout <IconArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/shop" className="mt-2.5 block text-center text-sm font-semibold text-neutral-600 hover:text-red-700">
            Continue Shopping
          </Link>
          <p className="mt-4 text-center text-[11px] text-neutral-400">Secure checkout · bKash, Nagad, Cards & COD accepted</p>
        </aside>
      </div>
    </div>
  );
}
