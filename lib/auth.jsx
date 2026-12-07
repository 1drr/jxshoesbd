"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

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

function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
}

function drop(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

/* Server API helper — throws Error with .unavailable = true when the backend is
   missing entirely (e.g. plain `next dev` without Pages Functions), so callers
   can fall back to the local demo behaviour instead of breaking the UI. */
async function api(path, opts = {}) {
  let res;
  try {
    res = await fetch(path, {
      credentials: "same-origin",
      ...opts,
      headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) },
    });
  } catch {
    const e = new Error("Network error");
    e.unavailable = true;
    throw e;
  }
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    const e = new Error("Backend unavailable");
    e.unavailable = true;
    throw e;
  }
  const data = await res.json().catch(() => {
    const e = new Error("Bad response");
    e.unavailable = true;
    throw e;
  });
  if (!res.ok) {
    const e = new Error(data.error || "Request failed");
    e.status = res.status;
    throw e;
  }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(null); // null = checking · true = real backend · false = demo fallback
  const liveRef = useRef(null);

  function setLiveMode(v) {
    liveRef.current = v;
    setLive(v);
  }

  async function refreshOrders() {
    if (liveRef.current === false) return;
    try {
      const data = await api("/api/auth/my-orders");
      setOrders(data.orders || []);
      save(ORDERS_KEY, data.orders || []);
    } catch {
      /* keep whatever we already have (cached or empty) */
    }
  }

  useEffect(() => {
    /* instant paint from cache, then reconcile with the server session */
    const cached = load(USER_KEY, null);
    if (cached) setUser(cached);
    setOrders(load(ORDERS_KEY, []));

    (async () => {
      try {
        const data = await api("/api/auth/session");
        if (data.user) {
          setUser(data.user);
          save(USER_KEY, data.user);
          setLiveMode(true);
          refreshOrders();
        } else if (data.live === false) {
          setLiveMode(false);
        } else {
          /* backend is live and says: not signed in — drop any stale cache */
          setUser(null);
          drop(USER_KEY);
          setOrders([]);
          drop(ORDERS_KEY);
          setLiveMode(true);
        }
      } catch (e) {
        /* backend unreachable (plain dev server) → demo mode, keep cached user */
        setLiveMode(false);
        if (!e.unavailable && !cached) setLiveMode(true);
      }
      setReady(true);
    })();
  }, []);

  /* ── demo fallback: the pre-backend localStorage behaviour ── */
  function localRegister({ name, email, phone }) {
    return {
      name,
      email,
      phone,
      gender: "",
      dob: "",
      address: "",
      city: "Dhaka",
      createdAt: new Date().toISOString(),
    };
  }

  function persistUser(u) {
    save(USER_KEY, u);
    setUser(u);
    return u;
  }

  function localLogin(email) {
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

  async function register({ name, email, phone, password }) {
    if (liveRef.current === false) return persistUser(localRegister({ name, email, phone }));
    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, phone, password }),
      });
      save(USER_KEY, data.user);
      setUser(data.user);
      setLiveMode(true);
      setOrders([]);
      save(ORDERS_KEY, []);
      return data.user;
    } catch (e) {
      if (e.unavailable) {
        setLiveMode(false);
        return persistUser(localRegister({ name, email, phone }));
      }
      throw e;
    }
  }

  async function login(email, password) {
    if (liveRef.current === false) return localLogin(email);
    try {
      const data = await api("/api/auth/customer-login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      save(USER_KEY, data.user);
      setUser(data.user);
      setLiveMode(true);
      refreshOrders();
      return data.user;
    } catch (e) {
      if (e.unavailable) {
        setLiveMode(false);
        return localLogin(email);
      }
      throw e;
    }
  }

  async function updateUser(patch) {
    if (liveRef.current === false) {
      return setUser((prev) => persistUser({ ...(prev || {}), ...patch }));
    }
    try {
      const data = await api("/api/auth/profile", { method: "PATCH", body: JSON.stringify(patch) });
      save(USER_KEY, data.user);
      setUser(data.user);
      setLiveMode(true);
      return data.user;
    } catch (e) {
      if (e.unavailable) {
        setLiveMode(false);
        return setUser((prev) => persistUser({ ...(prev || {}), ...patch }));
      }
      throw e;
    }
  }

  async function changePassword(currentPassword, newPassword) {
    return api("/api/auth/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
  }

  async function logout() {
    try { await api("/api/auth/logout", { method: "POST" }); } catch { /* signing out must never fail loudly */ }
    drop(USER_KEY);
    drop(ORDERS_KEY);
    setUser(null);
    setOrders([]);
  }

  function saveOrder(order) {
    setOrders((prev) => {
      const next = [order, ...prev];
      save(ORDERS_KEY, next);
      return next;
    });
  }

  const value = {
    user, orders, ready, live,
    register, login, logout, updateUser, changePassword, refreshOrders, saveOrder,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
