"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { IconUser, IconBox, IconHeart, IconLogout, IconEdit, IconArrowRight } from "@/components/Icons";

const NAV = [
  { label: "Dashboard", href: "/account", icon: IconBox },
  { label: "My Profile", href: "/account/profile", icon: IconEdit },
  { label: "My Wishlist", href: "/wishlist", icon: IconHeart },
];

function initial(name) {
  return (name || "J").trim().charAt(0).toUpperCase();
}

export default function AccountLayout({ children }) {
  const { user, ready, logout } = useAuth();
  const { count } = useCart();
  const pathname = usePathname();

  if (!ready) return null;

  /* not signed in — friendly gate */
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center sm:py-24">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
          <IconUser className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-neutral-950">Sign in to your account</h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-500">
          Track orders, manage your profile and save your favourite shoes — all in one place.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-red-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-red-800 sm:w-auto"
          >
            Sign In <IconArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/register"
            className="inline-flex w-full items-center justify-center rounded-full border border-neutral-950 px-7 py-3 text-sm font-bold text-neutral-950 transition hover:bg-neutral-950 hover:text-white sm:w-auto"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
        {/* ── sidebar ── */}
        <aside className="lg:sticky lg:top-40 lg:self-start">
          {/* identity card */}
          <div className="flex items-center gap-3.5 rounded-xl border border-neutral-200 bg-white p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-base font-extrabold text-white">
              {initial(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-neutral-950">{user.name}</p>
              <p className="truncate text-xs text-neutral-400">{user.email}</p>
            </div>
          </div>

          {/* nav — horizontal chips on mobile, vertical on desktop */}
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:mt-4 lg:flex-col lg:overflow-visible lg:rounded-xl lg:border lg:border-neutral-200 lg:bg-white lg:p-2 lg:pb-2">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition lg:shrink ${
                    active
                      ? "bg-neutral-950 text-white lg:bg-red-50 lg:text-red-700 lg:font-bold"
                      : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 lg:border-0 lg:bg-transparent lg:hover:bg-neutral-50 lg:hover:text-neutral-950"
                  }`}
                >
                  <item.icon className="h-4.5 w-4.5" />
                  {item.label}
                  {item.href === "/account" && count > 0 && (
                    <span className="ml-auto hidden rounded-full bg-red-700 px-1.5 text-[10px] font-bold text-white lg:inline">
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
            <button
              onClick={logout}
              className="flex shrink-0 items-center gap-2.5 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-600 transition hover:border-red-300 hover:text-red-700 lg:shrink lg:border-0 lg:bg-transparent lg:text-neutral-500 lg:hover:bg-red-50 lg:hover:text-red-700"
            >
              <IconLogout className="h-4.5 w-4.5" />
              Sign Out
            </button>
          </nav>
        </aside>

        {/* ── content ── */}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
