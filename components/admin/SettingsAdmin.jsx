"use client";

import { useEffect, useState } from "react";
import { api, notify } from "@/lib/admin-api";

const CATEGORIES = [
  { key: "men", label: "Men", from: 36, to: 44 },
  { key: "women", label: "Women (Ladies)", from: 35, to: 44 },
  { key: "boys", label: "Boys (Baby)", from: 15, to: 40 },
  { key: "girls", label: "Girls (Baby)", from: 15, to: 36 },
  { key: "babies", label: "Babies", from: 15, to: 22 },
];

/* D1 stores charts as { cat: [size, ...] } (as this panel writes them); accept
   the legacy { cat: { sizes: [...] } } shape too, in case older data exists. */
function normalizeChart(chart) {
  const out = {};
  for (const [k, v] of Object.entries(chart || {})) {
    if (Array.isArray(v)) out[k] = v;
    else if (v && Array.isArray(v.sizes)) out[k] = v.sizes;
  }
  return out;
}

export default function SettingsAdmin() {
  const [categorySizes, setCategorySizes] = useState({});
  const [shipping, setShipping] = useState({ dhaka: 60, outside: 120, freeOver: 2000 });
  const [sizeInput, setSizeInput] = useState("");
  const [rangeInput, setRangeInput] = useState({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/settings")
      .then(({ settings }) => {
        if (settings.categorySizes) setCategorySizes(normalizeChart(settings.categorySizes));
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

  const setRange = (cat, k, v) =>
    setRangeInput((prev) => ({ ...prev, [cat]: { ...(prev[cat] || {}), [k]: v } }));

  /* "Set range" fills the whole chart for a category with every whole size
     from From to To (inclusive). Half sizes can still be added one by one. */
  function applyRange(cat) {
    const r = rangeInput[cat] || {};
    const from = parseInt(r.from, 10);
    const to = parseInt(r.to, 10);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > 100 || from > to) {
      const msg = "Range must be whole sizes between 1 and 100, with From ≤ To";
      setError(msg);
      notify(msg, "error");
      return;
    }
    const sizes = [];
    for (let v = from; v <= to; v++) sizes.push(v);
    setCategorySizes((prev) => ({ ...prev, [cat]: sizes }));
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
        <p className="mt-1 text-[13px] text-neutral-500">These sizes appear in shop filters and in the product editor. Use <b>Set range</b> to fill a category with every whole size from From to To; add half sizes one by one. Changes go live on the storefront instantly.</p>
        <div className="mt-4 space-y-3">
          {CATEGORIES.map((c) => (
            <div key={c.key} className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="mr-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">{c.label}</p>
                {(categorySizes[c.key] || []).map((v) => (
                  <span key={v} className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700">
                    {v}
                    <button onClick={() => removeSize(c.key, v)} className="text-neutral-400 transition hover:text-red-700" aria-label={`Remove size ${v}`}>×</button>
                  </span>
                ))}
                <span className="flex items-center gap-1.5">
                  <input
                    type="number" step="0.5" min="0" value={sizeInput} onChange={(e) => setSizeInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSize(c.key)}
                    placeholder="Add size"
                    aria-label={`Add size to ${c.label}`}
                    className="w-20 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-red-700 sm:w-24 sm:px-3"
                  />
                  <button onClick={() => addSize(c.key)} className="rounded-full bg-neutral-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Add</button>
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-neutral-200/70 pt-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Fill range</span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-neutral-400">From</span>
                  <input
                    type="number" min="1" max="100" value={rangeInput[c.key]?.from ?? ""}
                    onChange={(e) => setRange(c.key, "from", e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && applyRange(c.key)}
                    placeholder={String(c.from)}
                    aria-label={`${c.label} range from`}
                    className="w-16 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-red-700"
                  />
                  <span className="text-[11px] font-bold text-neutral-400">to</span>
                  <input
                    type="number" min="1" max="100" value={rangeInput[c.key]?.to ?? ""}
                    onChange={(e) => setRange(c.key, "to", e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && applyRange(c.key)}
                    placeholder={String(c.to)}
                    aria-label={`${c.label} range to`}
                    className="w-16 rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-red-700"
                  />
                  <button
                    onClick={() => applyRange(c.key)}
                    className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 transition hover:border-red-700 hover:bg-red-700 hover:text-white"
                  >
                    Set range
                  </button>
                </span>
                <span className="text-[11px] text-neutral-400">Replaces all sizes of this category</span>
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
