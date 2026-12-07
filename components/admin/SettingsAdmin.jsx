"use client";

import { useEffect, useState } from "react";
import { api, notify } from "@/lib/admin-api";

const CATEGORIES = [
  { key: "men", label: "Men" },
  { key: "women", label: "Women" },
  { key: "boys", label: "Boys" },
  { key: "girls", label: "Girls" },
];

export default function SettingsAdmin() {
  const [categorySizes, setCategorySizes] = useState({});
  const [shipping, setShipping] = useState({ dhaka: 60, outside: 120, freeOver: 2000 });
  const [sizeInput, setSizeInput] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/settings")
      .then(({ settings }) => {
        if (settings.categorySizes) setCategorySizes(settings.categorySizes);
        if (settings.shipping) setShipping(settings.shipping);
      })
      .catch((e) => setError(e.message));
  }, []);

  function addSize(cat) {
    const v = parseFloat(sizeInput);
    if (!Number.isFinite(v) || v <= 0) return;
    setCategorySizes((prev) => ({
      ...prev,
      [cat]: [...new Set([...(prev[cat] || []), v])].sort((a, b) => a - b),
    }));
    setSizeInput("");
  }

  function removeSize(cat, v) {
    setCategorySizes((prev) => ({ ...prev, [cat]: prev[cat].filter((x) => x !== v) }));
  }

  async function save() {
    setBusy(true); setError("");
    /* client-side mirror of the server bounds (audit M12): freeOver 0 would make everything free */
    const feeOK = (n) => Number.isInteger(n) && n >= 0 && n <= 1000;
    let problem = null;
    if (!feeOK(shipping.dhaka) || !feeOK(shipping.outside)) problem = "Shipping fees must be whole numbers between 0 and 1000 Tk";
    else if (!Number.isInteger(shipping.freeOver) || shipping.freeOver < 1 || shipping.freeOver > 100000) problem = "Free-shipping threshold must be between Tk 1 and Tk 100000";
    else if (shipping.freeOver <= shipping.dhaka || shipping.freeOver <= shipping.outside) problem = "Free-shipping threshold should be higher than the flat fees";
    if (problem) {
      setError(problem);
      notify(problem, "error");
      setBusy(false);
      return;
    }
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ categorySizes, shipping }) });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* size charts */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <p className="text-sm font-extrabold text-neutral-950">Size charts by category</p>
        <p className="mt-1 text-[13px] text-neutral-500">These sizes appear in shop filters and in the product editor. Changes go live on the storefront instantly.</p>
        <div className="mt-4 space-y-4">
          {CATEGORIES.map((c) => (
            <div key={c.key}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">{c.label}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {(categorySizes[c.key] || []).map((v) => (
                  <span key={v} className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-bold text-neutral-700">
                    {v}
                    <button onClick={() => removeSize(c.key, v)} className="text-neutral-400 transition hover:text-red-700" aria-label={`Remove size ${v}`}>×</button>
                  </span>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="number" step="0.5" min="0" value={sizeInput} onChange={(e) => setSizeInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSize(c.key)}
                    placeholder="Add size"
                    className="w-24 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-red-700"
                  />
                  <button onClick={() => addSize(c.key)} className="rounded-full bg-neutral-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Add</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* shipping */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <p className="text-sm font-extrabold text-neutral-950">Shipping fees</p>
        <p className="mt-1 text-[13px] text-neutral-500">Applied automatically at checkout based on the delivery city.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { key: "dhaka", label: "Inside Dhaka (Tk)" },
            { key: "outside", label: "Outside Dhaka (Tk)" },
            { key: "freeOver", label: "Free shipping over (Tk)" },
          ].map((f) => (
            <label key={f.key} className="block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">{f.label}</span>
              <input
                type="number" min="0" value={shipping[f.key]}
                onChange={(e) => setShipping((prev) => ({ ...prev, [f.key]: Math.max(0, Number(e.target.value) || 0) }))}
                className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm font-semibold outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
              />
            </label>
          ))}
        </div>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          onClick={save} disabled={busy}
          className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40"
        >
          {busy ? "Saving…" : "Save settings"}
        </button>
        {saved && <span className="text-sm font-semibold text-emerald-700">Saved — live on the storefront.</span>}
      </div>
    </div>
  );
}
