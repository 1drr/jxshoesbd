"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { IconCheck, IconShield } from "@/components/Icons";

const CITIES = ["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur", "Other"];

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return "—";
  }
}

export default function ProfilePage() {
  const { user, updateUser, changePassword } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    gender: user?.gender || "",
    dob: user?.dob || "",
    address: user?.address || "",
    city: user?.city || "Dhaka",
  });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState(null); // { ok, text }
  const [pwSaving, setPwSaving] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setSaved(false);
  };

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 3) errs.name = "Enter your full name (min. 3 characters)";
    if (form.phone.trim() && !/^01[3-9]\d{8}$/.test(form.phone.trim()))
      errs.phone = "Enter a valid BD mobile number (01XXXXXXXXX)";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await updateUser({
        name: form.name.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        dob: form.dob,
        address: form.address.trim(),
        city: form.city,
      });
      setSaved(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrors({ form: err.message || "Could not save — please try again" });
    }
    setSaving(false);
  }

  async function submitPassword(e) {
    e.preventDefault();
    if (!pw.current) return setPwMsg({ ok: false, text: "Enter your current password" });
    if (pw.next.length < 6) return setPwMsg({ ok: false, text: "New password must be at least 6 characters" });
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: "New passwords do not match" });
    setPwSaving(true);
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg({ ok: true, text: "Password changed successfully." });
    } catch (err) {
      setPwMsg({ ok: false, text: err.message || "Could not change the password" });
    }
    setPwSaving(false);
  }

  const inputCls =
    "w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500";
  const errCls = "mt-1 text-xs font-semibold text-red-700";

  return (
    <div className="space-y-6">
      {saved && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <IconCheck className="h-4.5 w-4.5" /> Profile updated successfully.
        </div>
      )}

      {errors.form && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {errors.form}
        </div>
      )}

      {/* personal info */}
      <section className="rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-neutral-950">Personal Information</h2>
          <p className="mt-0.5 text-xs text-neutral-400">Keep your details up to date for faster checkout and delivery.</p>
        </div>

        <form onSubmit={submit} className="p-5 sm:p-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Full Name *</label>
              <input className={inputCls} value={form.name} onChange={set("name")} placeholder="e.g. Rahim Ahmed" />
              {errors.name && <p className={errCls}>{errors.name}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Email Address</label>
              <input className={inputCls} value={user?.email || ""} disabled />
              <p className="mt-1 text-[11px] text-neutral-400">Email is your login ID and cannot be changed.</p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Mobile Number</label>
              <input className={inputCls} value={form.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" />
              {errors.phone && <p className={errCls}>{errors.phone}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Gender</label>
              <select className={inputCls} value={form.gender} onChange={set("gender")}>
                <option value="">Prefer not to say</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Date of Birth</label>
              <input type="date" className={inputCls} value={form.dob} onChange={set("dob")} />
            </div>
          </div>

          {/* default address */}
          <h3 className="mb-4 mt-8 border-t border-neutral-100 pt-6 text-sm font-bold text-neutral-950">
            Default Delivery Address
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Full Address</label>
              <textarea
                rows={2}
                className={inputCls}
                value={form.address}
                onChange={set("address")}
                placeholder="House, road, area — e.g. House 12, Road 5, Dhanmondi"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">City</label>
              <select className={inputCls} value={form.city} onChange={set("city")}>
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-red-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-red-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            {saved && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <IconCheck className="h-4 w-4" /> Saved to your account
              </span>
            )}
          </div>
        </form>
      </section>

      {/* change password */}
      <section className="rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-100 px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-neutral-950">Change Password</h2>
          <p className="mt-0.5 text-xs text-neutral-400">Use at least 6 characters. You stay signed in on this device.</p>
        </div>
        <form onSubmit={submitPassword} className="p-5 sm:p-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Current Password *</label>
              <input
                type="password"
                className={inputCls}
                autoComplete="current-password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">New Password *</label>
              <input
                type="password"
                className={inputCls}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-neutral-700">Confirm New Password *</label>
              <input
                type="password"
                className={inputCls}
                autoComplete="new-password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-lg border border-neutral-950 px-6 py-2.5 text-sm font-bold text-neutral-950 transition hover:bg-neutral-950 hover:text-white disabled:opacity-60"
            >
              {pwSaving ? "Updating..." : "Update Password"}
            </button>
            {pwMsg && (
              <span className={`text-xs font-semibold ${pwMsg.ok ? "text-emerald-700" : "text-red-700"}`}>
                {pwMsg.text}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* account meta */}
      <section className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-bold text-neutral-950">Account Details</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex justify-between border-b border-neutral-100 pb-2.5 sm:justify-start sm:border-0 sm:pb-0">
            <dt className="text-neutral-500">Member since</dt>
            <dd className="font-semibold text-neutral-900">{fmtDate(user?.createdAt)}</dd>
          </div>
          <div className="flex justify-between border-b border-neutral-100 pb-2.5 sm:justify-start sm:border-0 sm:pb-0">
            <dt className="text-neutral-500">Membership</dt>
            <dd className="font-semibold text-neutral-900">J.X Club — Standard</dd>
          </div>
          <div className="flex justify-between sm:justify-start">
            <dt className="text-neutral-500">Account type</dt>
            <dd className="font-semibold text-neutral-900">Customer</dd>
          </div>
          <div className="flex items-center justify-between sm:justify-start sm:gap-2">
            <dt className="text-neutral-500">Data storage</dt>
            <dd className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <IconShield className="h-4 w-4" /> Secure server (Cloudflare D1)
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-neutral-400">
          Your password is stored as a salted PBKDF2 hash — never in plain text.{" "}
          <Link href="/shop" className="font-semibold text-red-700 hover:underline">Continue shopping</Link> to place
          your next order.
        </p>
      </section>
    </div>
  );
}
