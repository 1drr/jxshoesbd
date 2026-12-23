"use client";

/*
 * StorefrontAdmin — admin control over every storefront content block that is
 * not product data (audit G-3/G-4/G-5): hero carousel slides, promo ticker
 * messages, brand list and footer contact info. Everything saves to D1
 * settings via PUT /api/settings and goes live instantly (SiteProvider
 * re-fetches per page load).
 */
import { useEffect, useRef, useState } from "react";
import { api, notify, uploadImages } from "@/lib/admin-api";
import { cx } from "@/lib/format";
import { DEFAULT_HERO_SLIDES, DEFAULT_PROMOS, DEFAULT_FOOTER, DEFAULT_FOOTER_COLS } from "@/lib/site";
import { BRANDS as STATIC_BRANDS } from "@/data/products";

const inputCls =
  "mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 disabled:opacity-50";

const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

function Card({ title, hint, children }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-sm font-extrabold text-neutral-950">{title}</p>
      {hint && <p className="mt-1 text-[13px] text-neutral-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/* ── hero slides editor ─────────────────────────────────────── */

function SlideEditor({ slide, onChange, onRemove, onMove, index, total, busySave }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [upErr, setUpErr] = useState("");
  const s = slide;

  async function handleFiles(files) {
    if (!files?.length) return;
    setUploading(true); setUpErr("");
    try {
      const [uploaded] = await uploadImages([...files]);
      if (uploaded) onChange({ ...s, image: uploaded.url });
    } catch (e) {
      setUpErr(e.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const setCta = (i, patch) => onChange({ ...s, ctas: s.ctas.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950 text-[10px] font-extrabold text-white">{index + 1}</span>
          Hero slide
        </p>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} title="Move up" aria-label="Move slide up"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-500 transition hover:border-neutral-400 disabled:opacity-30">↑</button>
          <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} title="Move down" aria-label="Move slide down"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-500 transition hover:border-neutral-400 disabled:opacity-30">↓</button>
          <button type="button" onClick={onRemove} disabled={total <= 1}
            className="rounded-md px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-30">Remove</button>
        </div>
      </div>

      {/* image */}
      <div className="mt-3 flex flex-wrap items-start gap-4">
        <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-white">
          {s.image ? (
            <img src={s.image} alt="Slide preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-wider text-neutral-300">No image</div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || busySave}
              className="rounded-full bg-neutral-950 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-700 disabled:opacity-40">
              {uploading ? "Uploading…" : "Upload image"}
            </button>
            <input value={s.image || ""} onChange={(e) => onChange({ ...s, image: e.target.value })} placeholder="Image URL (/api/img/… or /hero/…)"
              className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" aria-label="Slide image URL" />
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-400">Landscape works best (the photo fills the whole first screen on every device).</p>
          {upErr && <p className="mt-1 text-[12px] font-semibold text-red-700">{upErr}</p>}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" hidden onChange={(e) => handleFiles(e.target.files)} />
        </div>
      </div>

      {/* copy */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-bold text-neutral-500">Chip label</span>
          <input value={s.chip || ""} onChange={(e) => onChange({ ...s, chip: e.target.value })} placeholder="New Season Drop" className={inputCls} />
        </label>
        <label className="block">
          <span className="text-xs font-bold text-neutral-500">Accent color</span>
          <div className="mt-1 flex items-center gap-2">
            <input type="color" value={s.accent || "#ec1e24"} onChange={(e) => onChange({ ...s, accent: e.target.value })}
              className="h-10 w-14 cursor-pointer rounded border-0 bg-transparent p-0" aria-label="Accent color" />
            <input value={s.accent || ""} onChange={(e) => onChange({ ...s, accent: e.target.value })} placeholder="#ec1e24"
              className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-700" />
          </div>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-neutral-500">Title * (two lines max — press Enter for a line break)</span>
          <textarea rows={2} value={s.title || ""} onChange={(e) => onChange({ ...s, title: e.target.value })} placeholder={"EVERY STEP,\nA STATEMENT"} className={inputCls} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold text-neutral-500">Subtitle</span>
          <input value={s.sub || ""} onChange={(e) => onChange({ ...s, sub: e.target.value })} placeholder="Fresh street-ready sneakers — up to 40% off." className={inputCls} />
        </label>
      </div>

      {/* CTAs */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(s.ctas || []).map((c, i) => (
          <div key={i} className="rounded-lg border border-neutral-200 bg-white p-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Button {i + 1}{c.primary ? " · primary" : ""}</p>
              <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-neutral-500">
                  <input type="checkbox" checked={!!c.primary} onChange={(e) => onChange({ ...s, ctas: s.ctas.map((x, j) => (j === i ? { ...x, primary: e.target.checked } : (j === 0 ? x : { ...x, primary: false }))) })}
                    className="h-3.5 w-3.5 accent-red-700" />
                  Primary style
                </label>
                <button type="button" onClick={() => onChange({ ...s, ctas: s.ctas.filter((_, j) => j !== i) })}
                  className="rounded px-1 py-1.5 text-xs font-bold text-red-700 transition hover:underline">Remove</button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2">
              <input value={c.label || ""} onChange={(e) => setCta(i, { label: e.target.value })} placeholder="Shop Sneakers"
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" aria-label={`CTA ${i + 1} label`} />
              <input value={c.href || ""} onChange={(e) => setCta(i, { href: e.target.value })} placeholder="/shop"
                className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" aria-label={`CTA ${i + 1} link`} />
            </div>
          </div>
        ))}
        {(s.ctas || []).length < 2 && (
          <button type="button" onClick={() => onChange({ ...s, ctas: [...(s.ctas || []), { label: "", href: "/shop", primary: false }] })}
            className="rounded-lg border-2 border-dashed border-neutral-300 py-3 text-xs font-bold uppercase tracking-wider text-neutral-500 transition hover:border-red-700 hover:text-red-700">
            + Add button
          </button>
        )}
      </div>
    </div>
  );
}

/* ── main section ───────────────────────────────────────────── */

export default function StorefrontAdmin() {
  const [heroSlides, setHeroSlides] = useState(null);
  const [promos, setPromos] = useState(null);
  const [brands, setBrands] = useState(null);
  const [footer, setFooter] = useState(null);
  const [footerCols, setFooterCols] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    api("/api/settings")
      .then(({ settings }) => {
        /* start from the CURRENT live content (saved value → visible fallback),
           so the admin always edits what the storefront actually shows */
        setHeroSlides(settings.heroSlides?.length ? settings.heroSlides : DEFAULT_HERO_SLIDES);
        setPromos(settings.promos?.length ? settings.promos : DEFAULT_PROMOS);
        setBrands(settings.brands?.length ? settings.brands : STATIC_BRANDS.map((b) => ({ slug: b.slug, name: b.name, tagline: b.tagline || "" })));
        setFooter(settings.footer?.hotline ? settings.footer : DEFAULT_FOOTER);
        setFooterCols(settings.footerCols?.length ? settings.footerCols : DEFAULT_FOOTER_COLS);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function save(key, value) {
    setBusy(true); setError("");
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ [key]: value }) });
      setSaved(key);
      setTimeout(() => setSaved(null), 2500);
      notify("Saved — live on the storefront", "success");
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (heroSlides === null) {
    if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
    return <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />;
  }

  const moveSlide = (i, dir) => setHeroSlides((prev) => {
    const arr = [...prev];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return prev;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    return arr;
  });

  return (
    <div className="space-y-5">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* ── hero carousel ── */}
      <Card
        title="Home hero carousel"
        hint="The full-screen campaign slides every visitor sees first. Reorder, edit copy, swap photos — changes go live instantly."
      >
        <div className="space-y-3">
          {heroSlides.map((s, i) => (
            <SlideEditor
              key={s.id || i}
              slide={s}
              index={i}
              total={heroSlides.length}
              busySave={busy}
              onChange={(ns) => setHeroSlides((prev) => prev.map((x, j) => (j === i ? ns : x)))}
              onRemove={() => setHeroSlides((prev) => prev.filter((_, j) => j !== i))}
              onMove={(dir) => moveSlide(i, dir)}
            />
          ))}
          {heroSlides.length < 10 && (
            <button type="button" onClick={() => setHeroSlides((prev) => [...prev, {
              id: "slide-" + (prev.length + 1) + "-" + Date.now().toString(36), image: "", alt: "", accent: "#ec1e24",
              chip: "", title: "", sub: "", ctas: [{ label: "Shop Now", href: "/shop", primary: true }],
            }])}
              className="w-full rounded-xl border-2 border-dashed border-neutral-300 py-3 text-xs font-bold uppercase tracking-wider text-neutral-500 transition hover:border-red-700 hover:text-red-700">
              + Add slide
            </button>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save("heroSlides", heroSlides)} disabled={busy}
            className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
            {busy ? "Saving…" : "Save hero"}
          </button>
          {saved === "heroSlides" && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
        </div>
      </Card>

      {/* ── promo ticker ── */}
      <Card title="Promo ticker (top bar)" hint="Rotating announcement strip at the very top of every page. 1–6 messages.">
        <div className="space-y-2.5">
          {(promos.length ? promos : [""]).map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-center text-[11px] font-extrabold text-neutral-400">{i + 1}</span>
              <input
                value={p}
                onChange={(e) => setPromos((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="FREE DELIVERY INSIDE DHAKA ON ORDERS OVER TK 2,000"
                className="min-w-0 flex-1 rounded-lg border border-neutral-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-red-700"
                aria-label={`Promo message ${i + 1}`}
              />
              <button type="button" onClick={() => setPromos((prev) => prev.filter((_, j) => j !== i))} disabled={promos.length <= 1}
                className="shrink-0 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-500 transition hover:border-red-300 hover:text-red-700 disabled:opacity-30">Delete</button>
            </div>
          ))}
          {promos.length < 6 && (
            <button type="button" onClick={() => setPromos((prev) => [...prev, ""])}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add message</button>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save("promos", promos.filter(Boolean))} disabled={busy || !promos.filter(Boolean).length}
            className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
            {busy ? "Saving…" : "Save ticker"}
          </button>
          {saved === "promos" && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
        </div>
      </Card>

      {/* ── brands ── */}
      <Card title="Brands" hint="Shop filters, mega menu, brand showcase and the product form all read this list.">
        <div className="space-y-2.5">
          {brands.map((b, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 rounded-lg border border-neutral-200 bg-neutral-50/60 p-3 lg:grid-cols-[1fr_1fr_1.2fr_auto]">
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Name *</span>
                <input value={b.name || ""} onChange={(e) => setBrands((prev) => prev.map((x, j) => (j === i ? { ...x, name: e.target.value, slug: x.slug || slugify(e.target.value) } : x)))}
                  placeholder="UrbanAce" className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Slug</span>
                <input value={b.slug || ""} onChange={(e) => setBrands((prev) => prev.map((x, j) => (j === i ? { ...x, slug: slugify(e.target.value) } : x)))}
                  placeholder="urbanace" className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Tagline</span>
                <input value={b.tagline || ""} onChange={(e) => setBrands((prev) => prev.map((x, j) => (j === i ? { ...x, tagline: e.target.value } : x)))}
                  placeholder="Street-ready casuals" className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <button type="button" onClick={() => setBrands((prev) => prev.filter((_, j) => j !== i))}
                className="self-end rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-500 transition hover:border-red-300 hover:text-red-700">Delete</button>
            </div>
          ))}
          <button type="button" onClick={() => setBrands((prev) => [...prev, { name: "", slug: "", tagline: "" }])}
            className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add brand</button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save("brands", brands)} disabled={busy}
            className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
            {busy ? "Saving…" : "Save brands"}
          </button>
          {saved === "brands" && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
        </div>
      </Card>

      {/* ── footer contact ── */}
      <Card title="Footer & contact info" hint="Shown in the footer info column and the header hotline. Also used by the About page contact strip.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Hotline *</span>
            <input value={footer.hotline || ""} onChange={(e) => setFooter({ ...footer, hotline: e.target.value })} placeholder="09612-345678" className={inputCls} />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Service hours *</span>
            <input value={footer.hours || ""} onChange={(e) => setFooter({ ...footer, hours: e.target.value })} placeholder="9am–8pm" className={inputCls} />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Email</span>
            <input value={footer.email || ""} onChange={(e) => setFooter({ ...footer, email: e.target.value })} placeholder="care@jxshoes.com" className={inputCls} />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-bold text-neutral-500">Address</span>
            <textarea rows={2} value={footer.address || ""} onChange={(e) => setFooter({ ...footer, address: e.target.value })} placeholder={"J.XSHOES Retail Ltd.\nHouse 12, Road 5, Dhanmondi, Dhaka 1205"} className={inputCls} />
          </label>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save("footer", footer)} disabled={busy}
            className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
            {busy ? "Saving…" : "Save footer"}
          </button>
          {saved === "footer" && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
        </div>
      </Card>

      {/* ── footer link columns ── */}
      <Card
        title="Footer link columns"
        hint="The link columns under the J.X Club banner (About / Information / …). Up to 4 columns with up to 8 links each; links can be internal (/terms) or full https:// URLs."
      >
        <div className="space-y-3">
          {footerCols.map((col, ci) => (
            <div key={ci} className="rounded-lg border border-neutral-200 bg-neutral-50/60 p-3">
              <div className="flex items-center gap-2">
                <input value={col.title || ""} onChange={(e) => setFooterCols((prev) => prev.map((c, j) => (j === ci ? { ...c, title: e.target.value } : c)))}
                  placeholder="Column title" aria-label={`Column ${ci + 1} title`}
                  className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-red-700" />
                <button type="button" onClick={() => setFooterCols((prev) => prev.filter((_, j) => j !== ci))} disabled={footerCols.length <= 1}
                  className="rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-500 transition hover:border-red-300 hover:text-red-700 disabled:opacity-30">Delete column</button>
              </div>
              <div className="mt-2 space-y-2">
                {col.links.map((l, li) => (
                  <div key={li} className="grid grid-cols-1 gap-2 lg:grid-cols-[1fr_1.4fr_auto]">
                    <input value={l.label || ""} onChange={(e) => setFooterCols((prev) => prev.map((c, j) => (j === ci ? { ...c, links: c.links.map((x, k) => (k === li ? { ...x, label: e.target.value } : x)) } : c)))}
                      placeholder="Link label" aria-label={`Column ${ci + 1} link ${li + 1} label`}
                      className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
                    <input value={l.href || ""} onChange={(e) => setFooterCols((prev) => prev.map((c, j) => (j === ci ? { ...c, links: c.links.map((x, k) => (k === li ? { ...x, href: e.target.value } : x)) } : c)))}
                      placeholder="/terms" aria-label={`Column ${ci + 1} link ${li + 1} url`}
                      className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
                    <button type="button" onClick={() => setFooterCols((prev) => prev.map((c, j) => (j === ci ? { ...c, links: c.links.filter((_, k) => k !== li) } : c)))} disabled={col.links.length <= 1}
                      className="rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-500 transition hover:border-red-300 hover:text-red-700 disabled:opacity-30">Delete</button>
                  </div>
                ))}
                {col.links.length < 8 && (
                  <button type="button" onClick={() => setFooterCols((prev) => prev.map((c, j) => (j === ci ? { ...c, links: [...c.links, { label: "", href: "/shop" }] } : c)))}
                    className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add link</button>
                )}
              </div>
            </div>
          ))}
          {footerCols.length < 4 && (
            <button type="button" onClick={() => setFooterCols((prev) => [...prev, { title: "", links: [{ label: "", href: "/shop" }] }])}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add column</button>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={() => save("footerCols", footerCols)} disabled={busy}
            className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
            {busy ? "Saving…" : "Save footer columns"}
          </button>
          {saved === "footerCols" && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
        </div>
      </Card>
    </div>
  );
}
