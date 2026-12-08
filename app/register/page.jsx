"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { IconShield, IconCheck, IconEye, IconSpark, IconGift, IconArrowRight } from "@/components/Icons";

const PERKS = [
  { icon: IconSpark, title: "Earn points on every order", text: "Collect J.X points with every purchase and redeem instantly." },
  { icon: IconGift, title: "Members-only offers", text: "Early access to sales, exclusive drops and voucher codes." },
  { icon: IconShield, title: "Faster checkout", text: "Saved details and one-tap ordering across all devices." },
];

export default function RegisterPage() {
  const { register, live } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [agree, setAgree] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 3) errs.name = "Enter your full name (min. 3 characters)";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter a valid email address";
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) errs.phone = "Enter a valid BD mobile number (01XXXXXXXXX)";
    if (form.password.length < 6) errs.password = "Password must be at least 6 characters";
    if (form.confirm !== form.password) errs.confirm = "Passwords do not match";
    if (!agree) errs.agree = "Please accept the Terms & Privacy Policy";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      router.push("/account");
    } catch (err) {
      setErrors({ form: err.message || "Could not create the account — please try again" });
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100";
  const errCls = "mt-1 text-xs font-semibold text-red-700";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_24px_60px_-32px_rgba(0,0,0,0.25)] lg:grid-cols-[1fr_420px]">
        {/* ── form ── */}
        <div className="px-5 py-8 sm:px-10 sm:py-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Create Account</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">Join J.XSHOES</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Sign up in less than a minute — track orders, save addresses and unlock member prices.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Full Name *</label>
              <input className={inputCls} placeholder="e.g. Rahim Ahmed" value={form.name} onChange={set("name")} />
              {errors.name && <p className={errCls}>{errors.name}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Email Address *</label>
                <input type="email" className={inputCls} placeholder="you@example.com" value={form.email} onChange={set("email")} />
                {errors.email && <p className={errCls}>{errors.email}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Mobile Number *</label>
                <input className={inputCls} placeholder="01XXXXXXXXX" value={form.phone} onChange={set("phone")} />
                {errors.phone && <p className={errCls}>{errors.phone}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Password *</label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    className={`${inputCls} pr-11`}
                    placeholder="Min. 6 characters"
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
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">Confirm Password *</label>
                <input
                  type={showPw ? "text" : "password"}
                  className={inputCls}
                  placeholder="Re-enter password"
                  value={form.confirm}
                  onChange={set("confirm")}
                />
                {errors.confirm && <p className={errCls}>{errors.confirm}</p>}
              </div>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-red-700"
                />
                <span className="text-[13px] leading-snug text-neutral-600">
                  I agree to the <Link href="/terms" className="font-semibold text-red-700 hover:underline">Terms &amp; Conditions</Link> and{" "}
                  <Link href="/privacy" className="font-semibold text-red-700 hover:underline">Privacy Policy</Link> of J.XSHOES.
                </span>
              </label>
              {errors.agree && <p className={errCls}>{errors.agree}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-700 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-60"
            >
              {submitting ? "Creating Account..." : "Create My Account"}
              {!submitting && <IconArrowRight className="h-4 w-4" />}
            </button>

            {errors.form && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">{errors.form}</p>
            )}

            {live === false && (
              <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                Local preview mode — this account will be stored on this device only. The live site creates real
                server-side accounts.
              </p>
            )}
          </form>

          <p className="mt-6 border-t border-neutral-100 pt-5 text-center text-sm text-neutral-500">
            Already a member?{" "}
            <Link href="/login" className="font-bold text-red-700 hover:underline">Sign in</Link>
          </p>
        </div>

        {/* ── perks panel ── */}
        <aside className="relative bg-neutral-950 px-7 py-10 text-white sm:px-10">
          <div className="absolute inset-x-0 top-0 h-1 bg-red-700" />
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">J.X Club</p>
          <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">
            Join the club.<br />Earn on every step.
          </h2>
          <div className="mt-7 space-y-6">
            {PERKS.map((p) => (
              <div key={p.title} className="flex gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-red-400">
                  <p.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold">
                    {p.title}
                    <IconCheck className="h-3.5 w-3.5 text-emerald-400" />
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-neutral-400">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-[13px] leading-relaxed text-neutral-300">
            <span className="font-bold text-white">Free delivery</span> inside Dhaka on orders over Tk 2,000 — for everyone,
            members get double points during campaign periods.
          </div>
        </aside>
      </div>
    </div>
  );
}
