"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/admin-api";
import DashboardAdmin from "./DashboardAdmin";
import ProductsAdmin from "./ProductsAdmin";
import ProductNewAdmin from "./ProductNewAdmin";
import OrdersAdmin from "./OrdersAdmin";
import CustomersAdmin from "./CustomersAdmin";
import SettingsAdmin from "./SettingsAdmin";
import StorefrontAdmin from "./StorefrontAdmin";
import PagesAdmin from "./PagesAdmin";
import ToastHost from "./ToastHost";

/* navigation in professional groups: what you check (overview) → what you
   sell (catalog) → who buys (sales) → how the store looks (site) */
const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ key: "dashboard", label: "Dashboard", icon: "M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6V11h-6v9Zm0-16v4h6V4h-6Z" }],
  },
  {
    label: "Catalog",
    items: [
      { key: "products", label: "Products", icon: "M20 7 12 3 4 7v10l8 4 8-4V7Zm-8 0L5.5 5.7M12 12v9" },
      { key: "new-product", label: "Add Product", icon: "M13 5v6h6v2h-6v6h-2v-6H5v-2h6V5h2Z" },
    ],
  },
  {
    label: "Sales",
    items: [
      { key: "orders", label: "Orders", icon: "M6 6h15l-2 9H8L6 3H3m5 18a1 1 0 1 0 2 0 1 1 0 0 0-2 0Zm9 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0Z" },
      { key: "customers", label: "Customers", icon: "M17 20h4v-1a3 3 0 0 0-3-3m-9 4H5v-1a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v1H8Zm2-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" },
    ],
  },
  {
    label: "Site",
    items: [
      { key: "storefront", label: "Storefront", icon: "M3 5h18v4H3V5Zm2 6h14v8H5v-8Zm4 2h6" },
      { key: "pages", label: "Pages & Menu", icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm-4 12H8m4-4H8" },
      { key: "settings", label: "Settings", icon: "M10.3 4.3a1.7 1.7 0 0 1 3.4 0l.1 1a1.7 1.7 0 0 0 2.4 1.4l.9-.4a1.7 1.7 0 0 1 2.4 2.4l-.4.9a1.7 1.7 0 0 0 1.4 2.4l1 .1a1.7 1.7 0 0 1 0 3.4l-1 .1a1.7 1.7 0 0 0-1.4 2.4l.4.9a1.7 1.7 0 0 1-2.4 2.4l-.9-.4a1.7 1.7 0 0 0-2.4 1.4l-.1 1a1.7 1.7 0 0 1-3.4 0l-.1-1a1.7 1.7 0 0 0-2.4-1.4l-.9.4a1.7 1.7 0 0 1-2.4-2.4l.4-.9a1.7 1.7 0 0 0-1.4-2.4l-1-.1a1.7 1.7 0 0 1 0-3.4l1-.1a1.7 1.7 0 0 0 1.4-2.4l-.4-.9a1.7 1.7 0 0 1 2.4-2.4l.9.4a1.7 1.7 0 0 0 2.4-1.4l.1-1ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" },
    ],
  },
];
const NAV = NAV_GROUPS.flatMap((g) => g.items);

/* section key <-> admin URL */
const PATH_FOR = { "new-product": "/admin/new-product" };
const SECTION_FOR = { "/admin/new-product": "new-product" };

function Login({ onDone }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ password: pw }) });
      onDone();
    } catch (e2) {
      /* friendlier, more specific messages for the two real failure modes:
         a typo'd (case-sensitive) password vs. the 15-minute rate-limit lock */
      if (e2.status === 401) setError("Incorrect password. Check that Caps Lock is off — passwords are case-sensitive.");
      else if (e2.status === 429) setError(e2.message || "Too many attempts — please wait a few minutes and try again.");
      else setError(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 shadow-2xl">
          <div className="h-1.5 bg-red-700" aria-hidden="true" />
          <form onSubmit={submit} className="p-8">
            <div className="mb-7 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-700 text-base font-extrabold text-white shadow-lg shadow-red-900/40">JX</span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">Admin Panel</h1>
              <p className="mt-1.5 text-sm text-neutral-400">Sign in to manage your store</p>
            </div>
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-400" htmlFor="admin-pw">Admin Password</label>
            <div className="relative mt-2">
              <input
                id="admin-pw"
                type={show ? "text" : "password"}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                autoFocus autoComplete="current-password"
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-3 pr-12 text-white outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-700/30"
                placeholder="Enter admin password"
              />
              <button
                type="button" onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition hover:text-neutral-200"
              >
                {show ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M13.5 10.5a2.5 2.5 0 1 0-3 3M3 12s3.5-6 9-6c1.2 0 2.3.2 3.3.6M19.5 8.3C20.8 9.6 21.5 12 21.5 12s-3.5 6-9 6c-1.6 0-3-.4-4.2-1M3 3l18 18" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>
                )}
              </button>
            </div>
            {error && (
              <p role="alert" className="mt-3 rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2.5 text-[13px] font-medium leading-snug text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit" disabled={busy || !pw}
              className="mt-5 w-full rounded-full bg-red-700 py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-40"
            >
              {busy ? "Signing in…" : "Sign In"}
            </button>
            {/* forgot password — resets are handled by the store's technology
                partner (client instruction, 2026-12-22 (d)) */}
            <button type="button" onClick={() => setForgot((f) => !f)} className="mt-4 block w-full text-center text-[13px] font-semibold text-neutral-400 underline underline-offset-4 transition hover:text-white">
              Forgot password?
            </button>
            {forgot && (
              <p className="mt-3 rounded-lg border border-white/10 bg-neutral-800/70 px-4 py-3 text-[13px] leading-relaxed text-neutral-300">
                Please <span className="font-bold text-white">contact Intactic</span> — the store&apos;s technology partner — to reset the admin password.
              </p>
            )}
          </form>
        </div>
        <p className="mt-4 text-center text-[11px] text-neutral-500">Sessions expire after 8 hours · Login is rate-limited</p>
      </div>
    </div>
  );
}

export default function AdminApp({ initialSection }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState(initialSection || "dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [health, setHealth] = useState("checking"); // checking | live | error

  useEffect(() => {
    /* deep-link support: /admin/new-product opens the Add Product page directly */
    if (!initialSection) {
      const sec = SECTION_FOR[window.location.pathname];
      if (sec) setSection(sec);
    }
    api("/api/auth/me")
      .then(() => setUser({ name: "Admin" }))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* session expiry / logout in another tab → show Login, keep section state (audit H2) */
  useEffect(() => {
    const onUnauth = () => setUser(null);
    window.addEventListener("jx-admin-unauth", onUnauth);
    return () => window.removeEventListener("jx-admin-unauth", onUnauth);
  }, []);

  /* browser Back stays inside the panel (audit M13): popstate maps the URL back to a section */
  useEffect(() => {
    const onPop = () => setSection(SECTION_FOR[window.location.pathname] || "dashboard");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /* header pill reflects real API health instead of hardcoded emerald (audit L20) */
  useEffect(() => {
    if (!user) return;
    setHealth("checking");
    api("/api/stats").then(() => setHealth("live")).catch(() => setHealth("error"));
  }, [user]);

  function changeSection(key) {
    setSection(key);
    setMenuOpen(false);
    try { window.history.pushState({}, "", PATH_FOR[key] || "/admin"); } catch { /* ignore */ }
  }

  async function logout() {
    try { await api("/api/auth/logout", { method: "POST", body: JSON.stringify({}) }); } catch { /* ignore */ }
    setUser(null);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-red-700" />
      </div>
    );
  }
  if (!user) return (
    <>
      <Login onDone={() => setUser({ name: "Admin" })} />
      <ToastHost />
    </>
  );

  const current = NAV.find((n) => n.key === section);

  return (
    <div className="flex min-h-screen bg-neutral-100">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-neutral-950 transition-transform duration-200 md:static md:translate-x-0 lg:w-64 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-[15px]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-700 text-sm font-extrabold text-white">JX</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">J.XSHOES Admin</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Store Manager</p>
          </div>
          <button
            className="ml-auto rounded-lg p-2 text-neutral-400 transition hover:bg-white/5 hover:text-white md:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Close admin menu"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-600">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((n) => (
                  <button
                    key={n.key}
                    onClick={() => changeSection(n.key)}
                    aria-current={section === n.key ? "page" : undefined}
                    className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                      section === n.key ? "bg-red-700/15 text-red-400" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {section === n.key && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-red-500" aria-hidden="true" />}
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={n.icon} />
                    </svg>
                    {n.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <a href="/" target="_blank" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-neutral-400 transition hover:bg-white/5 hover:text-white">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 4h6v6m0-6L10 14M8 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" /></svg>
            View Storefront
          </a>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-neutral-400 transition hover:bg-white/5 hover:text-red-400">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5m5 5H3" /></svg>
            Sign Out
          </button>
        </div>
      </aside>

      {menuOpen && <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] md:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />}

      {/* content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-neutral-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-neutral-700 transition hover:bg-neutral-100 md:hidden" onClick={() => setMenuOpen(true)} aria-label="Open admin menu">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <h2 className="truncate text-lg font-extrabold tracking-tight text-neutral-950">{section === "new-product" ? "Add New Product" : current?.label}</h2>
          <span
            className={`ml-auto hidden shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold sm:flex ${
              health === "live" ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : health === "error" ? "border-red-200 bg-red-50 text-red-700"
                : "border-neutral-200 bg-neutral-50 text-neutral-500"
            }`}
            title={health === "live" ? "Connected to the store database" : health === "error" ? "Store API unreachable" : "Checking store API…"}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${health === "live" ? "bg-emerald-500" : health === "error" ? "bg-red-500" : "bg-neutral-400"} animate-pulse`} />
            {health === "live" ? "Live store data" : health === "error" ? "Store API offline" : "Connecting…"}
          </span>
        </header>
        {/* div, not <main>: the root layout already renders the document's main element —
            nested <main> is invalid HTML semantics */}
        <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {section === "dashboard" && <DashboardAdmin goTo={changeSection} />}
          {section === "products" && <ProductsAdmin goTo={changeSection} />}
          {section === "new-product" && <ProductNewAdmin goTo={changeSection} />}
          {section === "orders" && <OrdersAdmin />}
          {section === "customers" && <CustomersAdmin />}
          {section === "storefront" && <StorefrontAdmin />}
          {section === "pages" && <PagesAdmin />}
          {section === "settings" && <SettingsAdmin />}
        </div>
      </div>
      <ToastHost />
    </div>
  );
}
