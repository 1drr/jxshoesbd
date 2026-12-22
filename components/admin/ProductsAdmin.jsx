"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api, uploadImages, tk, notify, confirmDialog } from "@/lib/admin-api";
import {
  BRANDS, CATEGORIES, CAT_LABEL, BADGES, PRESET_COLORS,
  slugify, buildPayload,
} from "./product-constants";

/* static brand fallback when no admin brand list is loaded yet (audit G-3) */
const FB_BRANDS = BRANDS;

function fromRow(p) {
  return {
    id: p.id,
    slug: p.slug, name: p.name, brand: p.brand, category: p.category, subcategory: p.subcategory,
    price: p.price, oldPrice: p.oldPrice || "", badge: p.badge || "", active: p.active !== false,
    rating: p.rating, ratingCount: p.ratingCount || 0, sortOrder: p.sortOrder ?? 0,
    description: p.description || "", features: p.features || [], sizes: p.sizes || [],
    variants: (p.variants && p.variants.length ? p.variants : (p.colors || []).map((c) => ({ colorName: c.name, colorHex: c.hex, images: p.images || [], sizes: p.sizes || [] }))),
  };
}

function VariantCard({ variant, index, sizes, onChange, onRemove, canRemove }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [upErr, setUpErr] = useState("");

  async function handleFiles(files) {
    if (!files?.length) return;
    setUploading(true); setUpErr("");
    try {
      const uploaded = await uploadImages([...files]);
      onChange({ ...variant, images: [...(variant.images || []), ...uploaded.map((u) => u.url)] });
    } catch (e) {
      setUpErr(e.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Color variant {index + 1}</p>
        {canRemove && (
          <button onClick={onRemove} className="text-xs font-bold text-red-700 transition hover:underline">Remove</button>
        )}
      </div>

      {/* color pick */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={variant.colorName} onChange={(e) => onChange({ ...variant, colorName: e.target.value })}
          placeholder="Color name" aria-label="Color name"
          className="w-32 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-red-700"
        />
        <label className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5">
          <input
            type="color" value={variant.colorHex || "#171717"} onChange={(e) => onChange({ ...variant, colorHex: e.target.value })}
            className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0" aria-label="Pick custom color"
          />
          <span className="text-xs font-semibold text-neutral-500">{variant.colorHex || "#171717"}</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_COLORS.map((c) => (
            <button
              key={c.hex + c.name} type="button"
              onClick={() => onChange({ ...variant, colorName: c.name, colorHex: c.hex })}
              title={c.name}
              className={`h-7 w-7 rounded-full border transition hover:scale-110 ${variant.colorHex === c.hex ? "ring-2 ring-red-700 ring-offset-1" : "border-neutral-300"}`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </div>

      {/* sizes for this variant */}
      <div className="mt-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Available sizes (this color)</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {sizes.map((s) => {
            const on = (variant.sizes || []).includes(s);
            return (
              <button
                key={s} type="button"
                onClick={() => onChange((v) => ({
                  ...v,
                  sizes: (v.sizes || []).includes(s)
                    ? (v.sizes || []).filter((x) => x !== s)
                    : [...(v.sizes || []), s].sort((a, b) => a - b),
                }))}
                className={`h-8 w-9 rounded-md border text-xs font-bold transition ${on ? "border-red-700 bg-red-700 text-white" : "border-neutral-300 bg-white text-neutral-600 hover:border-red-400"}`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* images */}
      <div className="mt-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Images for this color (first image = cover)</p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {variant.images.map((url, i) => (
            <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <img src={url} alt={`${variant.colorName} image ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-red-700 px-1.5 py-0.5 text-[9px] font-bold text-white">COVER</span>}
              <button
                type="button" aria-label="Remove image"
                onClick={() => onChange({ ...variant, images: variant.images.filter((x) => x !== url) })}
                className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg text-white opacity-0 transition group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-neutral-300 text-neutral-400 transition hover:border-red-700 hover:text-red-700 disabled:opacity-40"
          >
            {uploading ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-700" />
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8M4 20h16" /></svg>
                <span className="text-[10px] font-bold">Upload</span>
              </>
            )}
          </button>
        </div>
        <input
          ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
        <p className="mt-1.5 text-[11px] text-neutral-400">Select multiple files at once (JPG/PNG/WEBP, up to 5 MB each).</p>
        {upErr && <p className="mt-1.5 text-[12px] font-semibold text-red-700">{upErr}</p>}
      </div>
    </div>
  );
}

function Editor({ product, categorySizes, brandList, onClose, onSaved }) {
  const [p, setP] = useState(product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!p.id;
  /* admin-controlled brand list (audit G-3) — falls back to the constant list */
  const BRANDS = brandList?.length ? brandList : FB_BRANDS;

  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));
  const sizes = categorySizes[p.category] || [];

  // supports object patches AND updater functions (avoids stale-closure on rapid clicks)
  const setVariant = (i, update) => setP((prev) => ({
    ...prev,
    variants: (prev.variants || []).map((x, j) => (j === i ? (typeof update === "function" ? update(x) : { ...x, ...update }) : x)),
  }));
  const addVariant = () => setP((prev) => ({ ...prev, variants: [...prev.variants, { colorName: "", colorHex: "#171717", images: [], sizes: prev.sizes || [] }] }));
  const removeVariant = (i) => setP((prev) => ({ ...prev, variants: prev.variants.filter((_, j) => j !== i) }));

  async function save() {
    setBusy(true); setError("");
    try {
      const payload = buildPayload(p);
      if (isEdit) {
        await api(`/api/products/${p.id}`, { method: "PUT", body: JSON.stringify(payload) });
        notify("Changes saved — live on the storefront", "success");
      } else {
        await api("/api/products", { method: "POST", body: JSON.stringify(payload) });
        notify("Product published", "success");
      }
      onSaved();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  /* editor modal: Escape closes, background scroll is locked (audit L15) */
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-0 sm:p-6">
      <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-none bg-neutral-100 shadow-2xl sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-4">
          <p className="text-lg font-extrabold text-neutral-950">{isEdit ? "Edit product" : "New product"}</p>
          <button onClick={onClose} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900" aria-label="Close editor">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5">
          {/* basics */}
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Basics</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-neutral-500">Product name *</span>
                <input value={p.name} onChange={(e) => set({ name: e.target.value, slug: isEdit ? p.slug : slugify(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20" placeholder="e.g. RegalStep Oxford Formal Shoe" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Brand *</span>
                <select value={p.brand} onChange={(e) => set({ brand: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {BRANDS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Category *</span>
                <select value={p.category} onChange={(e) => set({ category: e.target.value, subcategory: CATEGORIES[e.target.value][0] })} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {Object.keys(CATEGORIES).map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Subcategory *</span>
                <select value={p.subcategory} onChange={(e) => set({ subcategory: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {CATEGORIES[p.category].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">URL slug</span>
                <input value={p.slug} onChange={(e) => set({ slug: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm text-neutral-500 outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Price (Tk) *</span>
                <input type="number" min="1" value={p.price} onChange={(e) => set({ price: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" placeholder="3499" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Old price (Tk) — shows discount</span>
                <input type="number" min="0" value={p.oldPrice} onChange={(e) => set({ oldPrice: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" placeholder="3999" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Badge</span>
                <select value={p.badge} onChange={(e) => set({ badge: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {BADGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Rating</span>
                <input type="number" step="0.1" min="1" max="5" value={p.rating} onChange={(e) => set({ rating: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Display order</span>
                <input type="number" step="1" value={p.sortOrder ?? 0} onChange={(e) => set({ sortOrder: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" />
                <span className="mt-1 block text-[10px] text-neutral-400">Higher shows first on the storefront</span>
              </label>
              <label className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2.5">
                <input type="checkbox" checked={p.active} onChange={(e) => set({ active: e.target.checked })} className="h-4 w-4 accent-red-700" />
                <span className="text-sm font-semibold text-neutral-700">Active (visible on storefront)</span>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-neutral-500">Description</span>
                <textarea rows="4" value={p.description} onChange={(e) => set({ description: e.target.value })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20" placeholder="Describe the material, comfort and ideal use…" />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-neutral-500">Features (one per line)</span>
                <textarea rows="4" value={(p.features || []).join("\n")} onChange={(e) => set({ features: e.target.value.split("\n") })} className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" placeholder={"Genuine leather upper\nMemory-foam insole"} />
              </label>
            </div>
          </div>

          {/* product-level sizes */}
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Default sizes (applied to all colors unless a color overrides)</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {sizes.map((s) => {
                const on = (p.sizes || []).includes(s);
                return (
                  <button key={s} type="button"
                    onClick={() => setP((prev) => ({
                      ...prev,
                      sizes: (prev.sizes || []).includes(s)
                        ? (prev.sizes || []).filter((x) => x !== s)
                        : [...(prev.sizes || []), s].sort((a, b) => a - b),
                    }))}
                    className={`h-8 w-9 rounded-md border text-xs font-bold transition ${on ? "border-red-700 bg-red-700 text-white" : "border-neutral-300 text-neutral-600 hover:border-red-400"}`}>
                    {s}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">Size charts are managed in Settings.</p>
          </div>

          {/* color variants */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-neutral-950">Color variants — upload different colors of the same product here</p>
              <button onClick={addVariant} className="rounded-full bg-neutral-950 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-700">
                + Add color
              </button>
            </div>
            {p.variants.map((v, i) => (
              <VariantCard
                key={i} variant={v} index={i} sizes={sizes}
                onChange={(nv) => setVariant(i, nv)}
                onRemove={() => removeVariant(i)}
                canRemove={p.variants.length > 1}
              />
            ))}
          </div>

          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

          {/* actions */}
          <div className="sticky bottom-0 flex items-center gap-3 border-t border-neutral-200 bg-white px-4 py-4 sm:px-5 -mx-4 sm:-mx-5">
            <button onClick={save} disabled={busy} className="flex-1 rounded-full bg-red-700 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40 sm:flex-none sm:px-10">
              {busy ? "Saving…" : isEdit ? "Save changes" : "Publish product"}
            </button>
            <button onClick={onClose} className="rounded-full border border-neutral-300 px-6 py-3 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:bg-neutral-50">Cancel</button>
            {!isEdit && <p className="hidden text-xs text-neutral-400 sm:block">New products appear on the storefront immediately.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductsAdmin({ goTo }) {
  const [products, setProducts] = useState(null);
  const [categorySizes, setCategorySizes] = useState({});
  const [brandList, setBrandList] = useState([]); /* admin-controlled brands (audit G-3) */
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null); // null | {product}
  const [duplicating, setDuplicating] = useState(false);
  const [error, setError] = useState("");

  const load = () => api("/api/products?all=1").then((d) => { setProducts(d.products); setCategorySizes(d.categorySizes || {}); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    api("/api/settings")
      .then(({ settings }) => {
        const names = (settings?.brands || []).map((b) => b.name).filter(Boolean);
        if (names.length) setBrandList(names);
      })
      .catch(() => { /* keep constant fallback */ });
  }, []);

  async function remove(p) {
    const ok = await confirmDialog(`Delete "${p.name}" from the store permanently? Its uploaded images are removed too.`, { danger: true, action: "Delete", title: "Delete product" });
    if (!ok) return;
    try {
      await api(`/api/products/${p.id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      notify(`"${p.name}" deleted`, "success");
    } catch (e) { notify(e.message, "error"); }
  }

  async function toggleActive(p) {
    try {
      const { product } = await api(`/api/products/${p.id}`, { method: "PUT", body: JSON.stringify({ ...p, active: !p.active }) });
      setProducts((prev) => prev.map((x) => (x.id === product.id ? product : x)));
      notify(`"${p.name}" is now ${product.active ? "live" : "hidden"}`, "success");
    } catch (e) { notify(e.message, "error"); }
  }

  async function duplicate(p) {
    setDuplicating(true);
    try {
      const suffix = Date.now().toString(36).slice(-4);
      const copy = {
        ...fromRow(p),
        id: undefined,
        name: `${p.name} (Copy)`,
        slug: `${p.slug || slugify(p.name)}-copy-${suffix}`,
        active: false,
        variants: (p.variants || []).map((v) => ({ ...v, images: [...(v.images || [])] })),
      };
      await api("/api/products", { method: "POST", body: JSON.stringify(buildPayload(copy)) });
      notify(`Duplicate created as a hidden draft — edit & publish it when ready`, "success");
      load();
    } catch (e) { notify(e.message, "error"); } finally { setDuplicating(false); }
  }

  const list = useMemo(
    () => (products || []).filter((p) => (cat === "all" || p.category === cat) && (status === "all" || (status === "live" ? p.active : !p.active)) && p.name.toLowerCase().includes(q.toLowerCase())),
    [products, q, cat, status]
  );

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!products) return <div className="h-64 animate-pulse rounded-xl bg-neutral-200" />;

  return (
    <div className="space-y-4">
      {/* toolbar — search on its own row; filter chips scroll horizontally on
          phones instead of wrapping into a messy multi-row block */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…"
          className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-700/20 sm:max-w-xs"
        />
        <button
          onClick={() => goTo("new-product")}
          className="rounded-full bg-red-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 sm:ml-auto"
        >
          + New product
        </button>
      </div>
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="hscroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 lg:pb-0">
          {["all", "men", "women", "boys", "girls", "babies"].map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${cat === c ? "bg-neutral-950 text-white" : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"}`}>
              {c === "all" ? "All" : CAT_LABEL[c]}
            </button>
          ))}
        </div>
        <span className="hidden lg:mx-1 lg:block lg:h-6 lg:w-px lg:bg-neutral-200" aria-hidden="true" />
        <div className="hscroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 lg:pb-0 lg:ml-auto">
          {["all", "live", "hidden"].map((s) => (
            <button key={s} onClick={() => setStatus(s)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${status === s ? "bg-neutral-950 text-white" : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"}`}>
              {s === "all" ? "Any status" : s === "live" ? "Live" : "Hidden"}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs font-semibold text-neutral-400">
        Showing {list.length} of {products.length} products
        {status !== "all" ? ` · ${status === "live" ? "live" : "hidden"} only` : ""}
      </p>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-neutral-50 text-left text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Colors</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-t border-neutral-100 transition hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.images?.[0]} alt="" className="h-11 w-11 rounded-lg border border-neutral-100 bg-neutral-50 object-cover" />
                      <div className="min-w-0">
                        <p className="max-w-[220px] truncate font-bold text-neutral-900">{p.name}</p>
                        <p className="text-xs text-neutral-400">{p.brand} · {p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{CAT_LABEL[p.category]} · {p.subcategory}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {(p.colors || []).slice(0, 5).map((c, i) => (
                        <span key={i} title={c.name} className="h-5 w-5 rounded-full border border-neutral-300" style={{ backgroundColor: c.hex }} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-neutral-900">{tk(p.price)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleActive(p)} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${p.active ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-neutral-200 bg-neutral-100 text-neutral-500 hover:bg-neutral-200"}`}>
                      {p.active ? "Live" : "Hidden"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setEditing({ product: fromRow(p) })} className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">Edit</button>
                      <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" title="View on storefront" aria-label={`View ${p.name} on the storefront`} className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-neutral-400 hover:text-neutral-900">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6m0-6L10 14M8 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" /></svg>
                      </a>
                      <button onClick={() => duplicate(p)} disabled={duplicating} title="Duplicate as hidden draft" aria-label={`Duplicate ${p.name}`} className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-neutral-400 hover:text-neutral-900 disabled:opacity-40">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
                      </button>
                      <button onClick={() => remove(p)} title="Delete product" aria-label={`Delete ${p.name}`} className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-red-300 hover:text-red-700">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan="6" className="px-4 py-10 text-center text-sm text-neutral-400">No products match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <Editor
          product={editing.product}
          categorySizes={categorySizes}
          brandList={brandList}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}
