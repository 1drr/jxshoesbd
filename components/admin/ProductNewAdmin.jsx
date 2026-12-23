"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api, tk, uploadImages, notify } from "@/lib/admin-api";
import { cx } from "@/lib/format";
import {
  BRANDS, CATEGORIES, CAT_LABEL, BADGES, PRESET_COLORS,
  slugify, emptyProduct, buildPayload, productChecks,
} from "./product-constants";

const DRAFT_KEY = "jx_new_product_draft";

/* ── small building blocks ─────────────────────────────────── */

function SectionCard({ step, title, hint, children }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-700/10 text-[12px] font-extrabold text-red-700">
          {step}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-neutral-950">{title}</p>
          {hint && <p className="mt-0.5 text-xs text-neutral-400">{hint}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function SizeGrid({ sizes, selected, onToggle, compact = false }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {sizes.map((s) => {
        const on = (selected || []).includes(s);
        return (
          <button
            key={s} type="button" onClick={() => onToggle(s)}
            className={cx(
              "rounded-md border text-xs font-bold transition",
              compact ? "h-7 w-8" : "h-8 w-9",
              on ? "border-red-700 bg-red-700 text-white" : "border-neutral-300 bg-white text-neutral-600 hover:border-red-400"
            )}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

/* ── color variant editor ──────────────────────────────────── */

function VariantEditor({ variant, index, total, sizes, onChange, onRemove, onMoveUp, onMoveDown }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [upErr, setUpErr] = useState("");
  const [dropActive, setDropActive] = useState(false);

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

  function makeCover(i) {
    const imgs = [...variant.images];
    const [img] = imgs.splice(i, 1);
    onChange({ ...variant, images: [img, ...imgs] });
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950 text-[10px] font-extrabold text-white">{index + 1}</span>
          Color variant
        </p>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onMoveUp} disabled={index === 0} title="Move up" aria-label="Move variant up"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-500 transition hover:border-neutral-400 disabled:opacity-30">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 15 7-7 7 7" /></svg>
          </button>
          <button type="button" onClick={onMoveDown} disabled={index === total - 1} title="Move down" aria-label="Move variant down"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-500 transition hover:border-neutral-400 disabled:opacity-30">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m19 9-7 7-7-7" /></svg>
          </button>
          {total > 1 && (
            <button type="button" onClick={onRemove} className="rounded-md px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-50">Remove</button>
          )}
        </div>
      </div>

      {/* color identity */}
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
            <button key={c.hex + c.name} type="button" onClick={() => onChange({ ...variant, colorName: c.name, colorHex: c.hex })}
              title={c.name}
              className={cx("h-7 w-7 rounded-full border transition hover:scale-110", variant.colorHex === c.hex ? "ring-2 ring-red-700 ring-offset-1" : "border-neutral-300")}
              style={{ backgroundColor: c.hex }} />
          ))}
        </div>
      </div>

      {/* sizes for this color */}
      <div className="mt-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Sizes available in this color</p>
          <button type="button" onClick={() => onChange({ ...variant, sizes: [...sizes] })}
            className="-my-1.5 rounded px-1 py-1.5 text-[11px] font-bold text-red-700 transition hover:underline">
            Copy all defaults
          </button>
        </div>
        <div className="mt-2">
          <SizeGrid compact sizes={sizes} selected={variant.sizes} onToggle={(s) =>
            onChange((v) => ({
              ...v,
              sizes: (v.sizes || []).includes(s) ? (v.sizes || []).filter((x) => x !== s) : [...(v.sizes || []), s].sort((a, b) => a - b),
            }))
          } />
        </div>
      </div>

      {/* images for this color — click or drop files; first image is the cover */}
      <div
        className={`mt-3 rounded-xl transition ${dropActive ? "ring-2 ring-red-700 ring-offset-2" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDropActive(true); }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => { e.preventDefault(); setDropActive(false); handleFiles(e.dataTransfer?.files); }}
      >
        <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          Images for this color — first image is the storefront cover
        </p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {variant.images.map((url, i) => (
            <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <img src={url} alt={`${variant.colorName} image ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 ? (
                <span className="absolute left-1 top-1 rounded bg-red-700 px-1.5 py-0.5 text-[9px] font-bold text-white">COVER</span>
              ) : (
                <button type="button" onClick={() => makeCover(i)}
                  className="absolute left-1 top-1 rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-neutral-900 opacity-0 transition group-hover:opacity-100">
                  Make cover
                </button>
              )}
              <button type="button" aria-label="Remove image"
                onClick={() => onChange({ ...variant, images: variant.images.filter((x) => x !== url) })}
                className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg text-white opacity-0 transition group-hover:opacity-100">
                ×
              </button>
            </div>
          ))}
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
            className={`flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-neutral-400 transition hover:border-red-700 hover:text-red-700 disabled:opacity-40 ${dropActive ? "border-red-700 bg-red-50 text-red-700" : "border-neutral-300"}`}>
            {uploading ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-700" />
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8M4 20h16" /></svg>
                <span className="text-[10px] font-bold">{dropActive ? "Drop here" : "Upload"}</span>
              </>
            )}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple hidden
          onChange={(e) => handleFiles(e.target.files)} />
        <p className="mt-1.5 text-[11px] text-neutral-400">Drag & drop or click to upload · JPG / PNG / WEBP, up to 5 MB each — select several at once.</p>
        {upErr && <p className="mt-1.5 text-[12px] font-semibold text-red-700">{upErr}</p>}
      </div>
    </div>
  );
}

/* ── live storefront preview ───────────────────────────────── */

function Preview({ p }) {
  const checks = productChecks(p);
  const cover = p.variants?.[0]?.images?.[0];
  const colorCount = (p.variants || []).filter((v) => v.colorName).length;
  const sizeList = p.sizes?.length ? p.sizes : [...new Set((p.variants || []).flatMap((v) => v.sizes || []))];

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="relative aspect-[4/3] bg-neutral-100">
        {cover ? (
          <img src={cover} alt="Product cover preview" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-300">
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20 7 12 3 4 7v10l8 4 8-4V7Zm-8 0L5.5 5.7M12 12v9" /></svg>
            <p className="text-[11px] font-bold uppercase tracking-wider">Cover appears here</p>
          </div>
        )}
        {p.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-neutral-950 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
            {BADGES.find((b) => b.value === p.badge)?.label || p.badge}
          </span>
        )}
        {!p.active && (
          <span className="absolute right-3 top-3 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">Hidden</span>
        )}
      </div>
      <div className="p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
          {p.brand || "Brand"} · {CAT_LABEL[p.category]}{p.subcategory ? ` · ${p.subcategory}` : ""}
        </p>
        <p className={cx("mt-1 truncate text-[15px] font-extrabold", p.name ? "text-neutral-950" : "text-neutral-300")}>
          {p.name || "Product name"}
        </p>
        <p className="mt-1 text-[11px] font-semibold text-amber-500">
          {"★".repeat(Math.max(1, Math.min(5, Math.round(Number(p.rating) || 0))))}
          <span className="ml-1 text-neutral-400">{Number(p.rating) || 0} / 5</span>
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-lg font-extrabold text-red-700">{p.price ? tk(p.price) : "Tk —"}</span>
          {p.oldPrice && Number(p.oldPrice) > Number(p.price) && (
            <>
              <span className="text-xs font-semibold text-neutral-400 line-through">{tk(p.oldPrice)}</span>
              <span className="rounded-full bg-red-700/10 px-2 py-0.5 text-[10px] font-extrabold text-red-700">-{checks.discount}%</span>
            </>
          )}
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          {(p.variants || []).filter((v) => v.colorName).map((v, i) => (
            <span key={i} title={v.colorName} className="h-4 w-4 rounded-full border border-neutral-300" style={{ backgroundColor: v.colorHex }} />
          ))}
          {colorCount > 0 && <span className="text-[11px] font-semibold text-neutral-400">{colorCount} color{colorCount > 1 ? "s" : ""}</span>}
        </div>
        {sizeList.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {sizeList.slice(0, 10).map((s) => (
              <span key={s} className="rounded border border-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-500">EU {s}</span>
            ))}
            {sizeList.length > 10 && <span className="text-[10px] font-bold text-neutral-400">+{sizeList.length - 10} more</span>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── publish checklist ─────────────────────────────────────── */

function Checklist({ p }) {
  const c = productChecks(p);
  const rows = [
    { ok: c.name, label: "Product name", req: true },
    { ok: c.price, label: "Price set", req: true },
    { ok: c.image, label: "Cover image uploaded", req: true },
    { ok: c.sizes, label: "At least one size", req: true },
    { ok: c.description, label: "Description (recommended)", req: false },
  ];
  const ready = rows.filter((r) => r.req).every((r) => r.ok);
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-extrabold text-neutral-950">Publish checklist</p>
        <span className={cx("rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider", ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
          {ready ? "Ready to publish" : "In progress"}
        </span>
      </div>
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2.5">
            <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", r.ok ? "bg-emerald-100 text-emerald-700" : r.req ? "bg-red-100 text-red-600" : "bg-neutral-100 text-neutral-400")}>
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                {r.ok ? <path d="m5 13 4 4L19 7" /> : <path d="M12 7v6m0 4h.01" />}
              </svg>
            </span>
            <span className={cx("text-[13px] font-semibold", r.ok ? "text-neutral-900" : "text-neutral-400")}>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── main page ─────────────────────────────────────────────── */

export default function ProductNewAdmin({ goTo }) {
  const [p, setP] = useState(emptyProduct);
  const [categorySizes, setCategorySizes] = useState({});
  const [brands, setBrands] = useState([]); /* admin-controlled brand list (audit G-3) */
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [draftFound, setDraftFound] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [featureInput, setFeatureInput] = useState("");
  const [descTouched, setDescTouched] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false); // audit L18: don't clobber manual slug edits
  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));
  const sizes = categorySizes[p.category] || [];

  const setVariant = (i, update) => setP((prev) => ({
    ...prev,
    variants: (prev.variants || []).map((x, j) => (j === i ? (typeof update === "function" ? update(x) : { ...x, ...update }) : x)),
  }));
  const addVariant = () => setP((prev) => ({ ...prev, variants: [...prev.variants, { colorName: "", colorHex: "#171717", images: [], sizes: prev.sizes || [] }] }));
  const removeVariant = (i) => setP((prev) => ({ ...prev, variants: prev.variants.filter((_, j) => j !== i) }));
  const moveVariant = (i, dir) => setP((prev) => {
    const arr = [...prev.variants];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return prev;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    return { ...prev, variants: arr };
  });

  /* load size charts + admin brand list */
  useEffect(() => {
    api("/api/products?all=1")
      .then((d) => setCategorySizes(d.categorySizes || {}))
      .catch(() => { /* settings chart optional */ });
    api("/api/settings")
      .then(({ settings }) => {
        const names = (settings?.brands || []).map((b) => b.name).filter(Boolean);
        if (names.length) setBrands(names);
      })
      .catch(() => { /* fall back to constant list */ });
  }, []);

  /* draft restore prompt */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && (d.name || d.price || (d.variants || []).some((v) => v.images?.length))) setDraftFound(d);
    } catch { /* ignore */ }
  }, []);

  /* debounced draft autosave */
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(p));
        setSavedAt(new Date());
      } catch { /* storage full — non-fatal */ }
    }, 900);
    return () => clearTimeout(t);
  }, [p]);

  const checks = useMemo(() => productChecks(p), [p]);

  function addFeature(list) {
    const v = featureInput.trim();
    if (!v) return;
    set({ features: [...(p.features || []), v] });
    setFeatureInput("");
  }

  function applyTemplate() {
    set({
      description: p.description || "Crafted for all-day comfort, this style pairs a cushioned insole with a durable, anti-slip outsole. A versatile pick for both everyday wear and special occasions.",
      features: (p.features?.length ? p.features : ["Cushioned comfort insole", "Anti-slip durable outsole", "Premium quality materials"]),
    });
    setDescTouched(true);
  }

  async function publish() {
    setBusy(true); setError("");
    try {
      const payload = buildPayload(p);
      const { id } = await api("/api/products", { method: "POST", body: JSON.stringify(payload) });
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setSuccess({ id, name: p.name, slug: payload.slug });
      setP(emptyProduct());
      setSavedAt(null);
      setSlugTouched(false);
      setDescTouched(false); // audit L22: reset template state after publish
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setP(emptyProduct());
    setFeatureInput("");
    setSavedAt(null);
    setDraftFound(null);
    setSlugTouched(false);
    setDescTouched(false);
    setError("");
    setSuccess(null);
  }

  return (
    <div className="space-y-5">
      {/* success banner */}
      {success && (
        <div className="animate-fade-up flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-emerald-900">"{success.name}" is live on the storefront!</p>
            <p className="text-xs text-emerald-700">Product ID {success.id} · /product/{success.slug}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/product/${success.slug}`} target="_blank" rel="noreferrer" className="rounded-full border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100">View on store</a>
            <button onClick={() => goTo("products")} className="rounded-full bg-neutral-950 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700">Go to products</button>
            <button onClick={() => setSuccess(null)} className="rounded-full px-3 py-2 text-xs font-bold text-emerald-800 transition hover:underline">Add another</button>
          </div>
        </div>
      )}

      {/* draft restore prompt */}
      {draftFound && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="min-w-0 flex-1 text-sm font-semibold text-amber-900">
            Unpublished draft found: <span className="font-extrabold">{draftFound.name || "Untitled product"}</span>
            <span className="block text-xs font-normal text-amber-700">Saved before the current size charts — check the selected sizes after restoring.</span>
          </p>
          <button onClick={() => { setP({ ...emptyProduct(), ...draftFound }); setDraftFound(null); setSlugTouched(true); }}
            className="rounded-full bg-amber-500 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-amber-600">Restore draft</button>
          <button onClick={() => { try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } setDraftFound(null); }}
            className="rounded-full border border-amber-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-800 transition hover:bg-amber-100">Discard it</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
        {/* ── form column ── */}
        <div className="space-y-4">
          <SectionCard step="1" title="Basics" hint="Name, brand, category and pricing — the essentials every product needs.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-neutral-500">Product name *</span>
                <input value={p.name} onChange={(e) => setP((prev) => ({ ...prev, name: e.target.value, slug: slugTouched ? prev.slug : slugify(e.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
                  placeholder="e.g. RegalStep Oxford Formal Shoe" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Brand *</span>
                <select value={p.brand} onChange={(e) => set({ brand: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {(brands.length ? brands : BRANDS).map((b) => <option key={b}>{b}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">URL slug — auto-generated, editable</span>
                <input value={p.slug} onChange={(e) => { setSlugTouched(true); set({ slug: e.target.value }); }}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm text-neutral-500 outline-none focus:border-red-700" placeholder="auto-from-name" />
              </label>
            </div>

            {/* category tiles */}
            <p className="mt-4 text-xs font-bold text-neutral-500">Category *</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {Object.keys(CATEGORIES).map((c) => (
                <button key={c} type="button" onClick={() => set({ category: c, subcategory: CATEGORIES[c][0] })}
                  className={cx(
                    "rounded-xl border px-3 py-2.5 text-sm font-extrabold transition",
                    p.category === c ? "border-red-700 bg-red-700/5 text-red-700 ring-1 ring-red-700" : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
                  )}>
                  {CAT_LABEL[c]}
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Subcategory *</span>
                <select value={p.subcategory} onChange={(e) => set({ subcategory: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {CATEGORIES[p.category].map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Price (Tk) *</span>
                <input type="number" min="1" value={p.price} onChange={(e) => set({ price: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" placeholder="3499" />
              </label>
              <label className="block">
                <span className="flex items-center justify-between text-xs font-bold text-neutral-500">
                  Old price (Tk)
                  {checks.discount > 0 && <span className="text-red-700">-{checks.discount}% off</span>}
                </span>
                <input type="number" min="0" value={p.oldPrice} onChange={(e) => set({ oldPrice: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" placeholder="3999" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Badge</span>
                <select value={p.badge} onChange={(e) => set({ badge: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700">
                  {BADGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Rating (1–5)</span>
                <input type="number" step="0.1" min="1" max="5" value={p.rating} onChange={(e) => set({ rating: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Display order</span>
                <input type="number" step="1" value={p.sortOrder ?? 0} onChange={(e) => set({ sortOrder: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700" />
                <span className="mt-1 block text-[10px] text-neutral-400">Higher shows first on the storefront (0 = default)</span>
              </label>
              <label className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2.5">
                <input type="checkbox" checked={p.active} onChange={(e) => set({ active: e.target.checked })} className="h-4 w-4 accent-red-700" />
                <span className="text-sm font-semibold text-neutral-700">Visible on storefront</span>
              </label>
            </div>
          </SectionCard>

          <SectionCard step="2" title="Description & features" hint="Tell customers what makes this pair special. Features show as bullet points on the product page.">
            <label className="block">
              <span className="flex items-center justify-between text-xs font-bold text-neutral-500">
                Description
                <button type="button" onClick={applyTemplate} className="-my-1.5 rounded px-1 py-1.5 text-[11px] font-bold text-red-700 transition hover:underline">Insert starter template</button>
              </span>
              <textarea rows="4" value={p.description} onChange={(e) => {
                set({ description: e.target.value }); setDescTouched(true);
                /* autosize — grows with the text so long descriptions stay readable */
                e.target.style.height = "auto";
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
                className="mt-1 w-full resize-none rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20"
                placeholder="Describe the material, comfort and ideal use…" />
              <span className="mt-1 block text-right text-[10px] text-neutral-400">{(p.description || "").length} chars · {descTouched ? "edited" : "optional"}</span>
            </label>
            <div className="mt-3">
              <span className="text-xs font-bold text-neutral-500">Feature bullets</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(p.features || []).filter(Boolean).map((f, i) => (
                  <span key={i} className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 py-1 pl-3 pr-1.5 text-xs font-semibold text-neutral-700">
                    {f}
                    <button type="button" aria-label={`Remove feature ${f}`} onClick={() => set({ features: p.features.filter((_, j) => j !== i) })}
                      className="flex h-4 w-4 items-center justify-center rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-700">×</button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input value={featureInput} onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700"
                  placeholder="Type a feature and press Enter — e.g. Genuine leather upper" />
                <button type="button" onClick={addFeature}
                  className="shrink-0 rounded-full bg-neutral-950 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-700">Add</button>
              </div>
            </div>
          </SectionCard>

          <SectionCard step="3" title="Default sizes" hint="Applied to every color variant unless that variant selects its own sizes. Size charts are managed in Settings.">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1"><SizeGrid sizes={sizes} selected={p.sizes} onToggle={(s) =>
                setP((prev) => ({
                  ...prev,
                  sizes: (prev.sizes || []).includes(s) ? (prev.sizes || []).filter((x) => x !== s) : [...(prev.sizes || []), s].sort((a, b) => a - b),
                }))
              } /></div>
              <div className="flex gap-2">
                <button type="button" onClick={() => set({ sizes: [...sizes] })}
                  className="rounded-full border border-neutral-200 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-400">Select all</button>
                <button type="button" onClick={() => set({ sizes: [] })}
                  className="rounded-full border border-neutral-200 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-400">Clear</button>
              </div>
            </div>
          </SectionCard>

          <SectionCard step="4" title="Color variants & photos" hint="Add each color of this product with its own photos and sizes. Reorder, remove or add as many as you need.">
            <div className="space-y-3">
              {p.variants.map((v, i) => (
                <VariantEditor key={i} variant={v} index={i} total={p.variants.length} sizes={sizes}
                  onChange={(nv) => setVariant(i, nv)}
                  onRemove={() => removeVariant(i)}
                  onMoveUp={() => moveVariant(i, -1)}
                  onMoveDown={() => moveVariant(i, 1)} />
              ))}
              <button type="button" onClick={addVariant}
                className="w-full rounded-xl border-2 border-dashed border-neutral-300 py-3 text-xs font-bold uppercase tracking-wider text-neutral-500 transition hover:border-red-700 hover:text-red-700">
                + Add another color
              </button>
            </div>
          </SectionCard>
        </div>

        {/* ── preview column (sticky on desktop) ── */}
        <div className="xl:sticky xl:top-24 xl:self-start xl:space-y-4">
          <div className="hidden xl:block">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-400">Live storefront preview</p>
            <Preview p={p} />
          </div>
          <Checklist p={p} />

          {/* publish actions */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-4">
            {error && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-700">{error}</p>}
            <button onClick={publish} disabled={busy}
              className="w-full rounded-full bg-red-700 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
              {busy ? "Publishing…" : "Publish product"}
            </button>
            <button onClick={discard} disabled={busy}
              className="mt-2 w-full rounded-full border border-neutral-300 py-3 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:bg-neutral-50">
              Clear form
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
              {savedAt ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Draft auto-saved · {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </>
              ) : (
                "Draft saves automatically while you type"
              )}
            </p>
          </div>
        </div>
      </div>

      {/* mobile preview */}
      <div className="xl:hidden">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-400">Live storefront preview</p>
        <Preview p={p} />
      </div>
    </div>
  );
}
