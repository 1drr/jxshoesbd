"use client";

import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);
const USER_KEY = "jxshoes_user_v1";
const ORDERS_KEY = "jxshoes_orders_v1";

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(load(USER_KEY, null));
    setOrders(load(ORDERS_KEY, []));
    setReady(true);
  }, []);

  function persistUser(u) {
    try { localStorage.setItem(USER_KEY, JSON.stringify(u)); } catch { /* ignore */ }
    setUser(u);
    return u;
  }

  function register({ name, email, phone }) {
    return persistUser({
      name,
      email,
      phone,
      gender: "",
      dob: "",
      address: "",
      city: "Dhaka",
      createdAt: new Date().toISOString(),
    });
  }

  /* demo login — accepts any valid credentials (no real backend) */
  function login(email) {
    const existing = load(USER_KEY, null);
    if (existing && existing.email && existing.email.toLowerCase() === String(email).toLowerCase()) {
      return persistUser(existing);
    }
    const derived = String(email).split("@")[0].replace(/[._\-+0-9]+/g, " ").trim();
    const name = derived ? derived.replace(/\b\w/g, (c) => c.toUpperCase()) : "J.X Customer";
    return persistUser({
      name,
      email,
      phone: existing?.phone || "",
      gender: existing?.gender || "",
      dob: existing?.dob || "",
      address: existing?.address || "",
      city: existing?.city || "Dhaka",
      createdAt: existing?.createdAt || new Date().toISOString(),
    });
  }

  function updateUser(patch) {
    setUser((prev) => {
      const next = { ...(prev || {}), ...patch };
      try { localStorage.setItem(USER_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function logout() {
    try { localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
    setUser(null);
  }

  function saveOrder(order) {
    setOrders((prev) => {
      const next = [order, ...prev];
      try { localStorage.setItem(ORDERS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  const value = { user, orders, ready, register, login, updateUser, logout, saveOrder };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
