"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const CART_KEY = "jxshoes_cart_v1";
const WISH_KEY = "jxshoes_wish_v1";

function loadLS(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wish, setWish] = useState([]);
  const [toast, setToast] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCart(loadLS(CART_KEY));
    setWish(loadLS(WISH_KEY));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);

  useEffect(() => {
    if (ready) localStorage.setItem(WISH_KEY, JSON.stringify(wish));
  }, [wish, ready]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // cart item: { slug, name, brand, price, image, size, color, qty }
  function addToCart(item) {
    setCart((prev) => {
      const idx = prev.findIndex(
        (x) => x.slug === item.slug && x.size === item.size && x.color === item.color
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + (item.qty || 1) };
        return next;
      }
      return [...prev, { ...item, qty: item.qty || 1 }];
    });
    setToast(`✓ ${item.name} added to cart`);
  }

  function removeFromCart(slug, size, color) {
    setCart((prev) =>
      prev.filter((x) => !(x.slug === slug && x.size === size && x.color === color))
    );
  }

  function setQty(slug, size, color, qty) {
    if (qty < 1) return;
    setCart((prev) =>
      prev.map((x) =>
        x.slug === slug && x.size === size && x.color === color ? { ...x, qty } : x
      )
    );
  }

  function clearCart() {
    setCart([]);
  }

  function toggleWish(product) {
    setWish((prev) => {
      const exists = prev.some((x) => x.slug === product.slug);
      if (exists) {
        setToast("Removed from wishlist");
        return prev.filter((x) => x.slug !== product.slug);
      }
      setToast("♥ Added to wishlist");
      return [
        ...prev,
        {
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          price: product.price,
          oldPrice: product.oldPrice,
          image: product.images?.[0],
        },
      ];
    });
  }

  function inWish(slug) {
    return wish.some((x) => x.slug === slug);
  }

  const count = useMemo(() => cart.reduce((s, x) => s + x.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((s, x) => s + x.qty * x.price, 0), [cart]);

  const value = {
    cart, wish, count, subtotal, ready,
    addToCart, removeFromCart, setQty, clearCart, toggleWish, inWish, toast,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg animate-toast">
          {toast}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
