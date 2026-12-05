"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { IconShield, IconEye, IconArrowRight } from "@/components/Icons";

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter a valid email address";
    if (form.password.length < 6) errs.password = "Password must be at least 6 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setTimeout(() => {
      login(form.email.trim());
      router.push("/account");
    }, 900);
  }

  const inputCls =
    "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100";
  const errCls = "mt-1 text-xs font-semibold text-red-700";

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.25)] sm:p-8">
        <div className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Welcome Back</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950">Sign In to J.XSHOES</h1>
          <p className="mt-2 text-sm text-neutral-500">Access your orders, wishlist and saved addresses.</p>
        </div>

        <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-neutral-700">Email Address</label>
            <input type="email" className={inputCls} placeholder="you@example.com" value={form.email} onChange={set("email")} />
            {errors.email && <p className={errCls}>{errors.email}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-700">Password</label>
              <Link href="#" className="text-xs font-semibold text-red-700 hover:underline">Forgot password?</Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                className={`${inputCls} pr-11`}
                placeholder="Your password"
                value={form.password}
                onChange={set("password")}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700"
              >
                <IconEye off={showPw} className="h-4.5 w-4.5" />
              </button>
            </div>
            {errors.password && <p className={errCls}>{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Sign In"}
            {!submitting && <IconArrowRight className="h-4 w-4" />}
          </button>

          {user && (
            <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              Demo note: a session already exists for <span className="font-bold">{user.email}</span> — signing in with the
              same email restores it.
            </p>
          )}

          <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-400">
            <IconShield className="h-3.5 w-3.5 text-emerald-600" /> Demo login — no real password is stored
          </p>
        </form>

        <p className="mt-6 border-t border-neutral-100 pt-5 text-center text-sm text-neutral-500">
          New to J.XSHOES?{" "}
          <Link href="/register" className="font-bold text-red-700 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
