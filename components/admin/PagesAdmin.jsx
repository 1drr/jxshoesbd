"use client";

/*
 * PagesAdmin — admin control over the last code-level content (audit follow-up):
 * the About / Privacy / Terms page copy, the header navigation items and the
 * mega-menu column lists. Everything saves to D1 settings via PUT /api/settings
 * (keys pageAbout / pagePrivacy / pageTerms / navItems / menuSubcats /
 * menuColors) and goes live on the next storefront page load.
 */
import { useEffect, useState } from "react";
import { api, notify } from "@/lib/admin-api";
import { DEFAULT_NAV_ITEMS, DEFAULT_MENU_SUBCATS, DEFAULT_MENU_COLORS } from "@/lib/site";
import { DEFAULT_PAGES } from "@/lib/page-content";

const inputCls =
  "mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/20 disabled:opacity-50";

const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

/* textarea ⇄ paragraphs: a blank line separates two paragraphs */
const toParas = (t) => String(t || "").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const fromParas = (arr) => (Array.isArray(arr) ? arr : []).join("\n\n");
const lines = (t) => String(t || "").split(/\n/).map((s) => s.trim()).filter(Boolean);
const moveRow = (arr, i, dir) => {
  const a = [...arr];
  const j = i + dir;
  if (j < 0 || j >= a.length) return arr;
  [a[i], a[j]] = [a[j], a[i]];
  return a;
};

function Card({ title, hint, children }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-sm font-extrabold text-neutral-950">{title}</p>
      {hint && <p className="mt-1 text-[13px] text-neutral-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function SaveButton({ busy, label, saved, onClick }) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <button onClick={onClick} disabled={busy}
        className="rounded-full bg-red-700 px-8 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-red-600 disabled:opacity-40">
        {busy ? "Saving…" : label}
      </button>
      {saved && <span className="text-sm font-semibold text-emerald-700">Saved — live.</span>}
    </div>
  );
}

const RowBtn = ({ onClick, disabled, children, danger, title }) => (
  <button type="button" onClick={onClick} disabled={disabled} title={title}
    className={`rounded-md border px-2 py-1.5 text-xs font-bold transition disabled:opacity-30 ${
      danger ? "border-neutral-200 bg-white text-red-700 hover:border-red-300" : "border-neutral-200 bg-white text-neutral-500 hover:border-neutral-400"
    }`}>
    {children}
  </button>
);

export default function PagesAdmin() {
  const [navItems, setNavItems] = useState(null);
  const [subcats, setSubcats] = useState(null); // {men,women,boys,girls: "one per line"}
  const [colors, setColors] = useState(null); // "one per line"
  const [about, setAbout] = useState(null);
  const [legal, setLegal] = useState(null); // {privacy, terms}
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    api("/api/settings")
      .then(({ settings }) => {
        /* start from the CURRENT live content (saved value → bundled default),
           so the admin always edits what the storefront actually shows */
        setNavItems(settings.navItems?.length ? settings.navItems : DEFAULT_NAV_ITEMS);
        const sc = settings.menuSubcats || {};
        const group = (g) => (sc[g]?.length ? sc[g] : DEFAULT_MENU_SUBCATS[g] || []);
        setSubcats({ men: group("men").join("\n"), women: group("women").join("\n"), boys: group("boys").join("\n"), girls: group("girls").join("\n"), babies: group("babies").join("\n") });
        setColors((settings.menuColors?.length ? settings.menuColors : DEFAULT_MENU_COLORS).join("\n"));

        const a = settings.pageAbout;
        setAbout(a
          ? {
              kicker: a.kicker || "", title: a.title || "", intro: a.intro || "",
              stats: a.stats?.length ? a.stats.map((s) => ({ value: s.value || "", label: s.label || "" })) : [{ value: "", label: "" }],
              storyTitle: a.storyTitle || "", story: fromParas(a.story),
              milestones: a.milestones?.length ? a.milestones.map((m) => ({ year: m.year || "", text: m.text || "" })) : [{ year: "", text: "" }],
              valuesTitle: a.valuesTitle || "",
              values: a.values?.length ? a.values.map((v) => ({ title: v.title || "", body: v.body || "" })) : [{ title: "", body: "" }],
            }
          : { ...DEFAULT_PAGES.about, story: fromParas(DEFAULT_PAGES.about.story) });

        const legalFrom = (saved, def) => {
          const src = saved && saved.title ? saved : def;
          return {
            kicker: src.kicker || "", title: src.title || "", intro: src.intro || "", updated: src.updated || "",
            sections: (src.sections?.length ? src.sections : def.sections).map((s) => ({ title: s.title || "", body: fromParas(s.body) })),
          };
        };
        setLegal({ privacy: legalFrom(settings.pagePrivacy, DEFAULT_PAGES.privacy), terms: legalFrom(settings.pageTerms, DEFAULT_PAGES.terms) });
      })
      .catch((e) => setError(e.message));
  }, []);

  async function saveEntries(entries, label) {
    setBusy(true); setError("");
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify(entries) });
      setSaved(label);
      setTimeout(() => setSaved(null), 2500);
      notify("Saved — live on the storefront", "success");
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  function saveNavigation() {
    /* stable unique keys: an unchanged key keeps an item's mega panel attached */
    const seen = new Set();
    const items = navItems.map((n, i) => {
      let k = slugify(n.key || n.label) || "item-" + (i + 1);
      const base = k;
      let j = 2;
      while (seen.has(k)) k = `${base}-${j++}`;
      seen.add(k);
      return { key: k, label: (n.label || "").trim(), href: (n.href || "").trim(), accent: !!n.accent };
    });
    saveEntries({ navItems: items }, "nav");
  }

  function saveAbout() {
    saveEntries({
      pageAbout: {
        kicker: about.kicker.trim(), title: about.title.trim(), intro: about.intro.trim(),
        stats: about.stats.map((s) => ({ value: s.value.trim(), label: s.label.trim() })).filter((s) => s.value || s.label),
        storyTitle: about.storyTitle.trim(), story: toParas(about.story),
        milestones: about.milestones.map((m) => ({ year: m.year.trim(), text: m.text.trim() })).filter((m) => m.year || m.text),
        valuesTitle: about.valuesTitle.trim(),
        values: about.values.map((v) => ({ title: v.title.trim(), body: v.body.trim() })).filter((v) => v.title || v.body),
      },
    }, "about");
  }

  function saveLegal(page) {
    const L = legal[page];
    saveEntries({
      [page === "privacy" ? "pagePrivacy" : "pageTerms"]: {
        kicker: L.kicker.trim(), title: L.title.trim(), intro: L.intro.trim(), updated: L.updated.trim(),
        sections: L.sections.map((s) => ({ title: s.title.trim(), body: toParas(s.body) })).filter((s) => s.title || s.body.length),
      },
    }, page);
  }

  if (!navItems || !about || !legal) {
    if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
    return <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />;
  }

  const setSection = (page, i, patch) =>
    setLegal((prev) => ({ ...prev, [page]: { ...prev[page], sections: prev[page].sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) } }));

  return (
    <div className="space-y-5">
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {/* ── header navigation ── */}
      <Card
        title="Header navigation"
        hint="The top bar items on desktop and mobile. Items whose key stays men / women / kids / brands keep their dropdown mega menu; other items render as plain links."
      >
        <div className="space-y-2.5">
          {navItems.map((n, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 rounded-lg border border-neutral-200 bg-neutral-50/60 p-3 lg:grid-cols-[1fr_1.4fr_140px_auto]">
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Label *</span>
                <input value={n.label || ""} onChange={(e) => setNavItems((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  placeholder="Label" aria-label={`Nav item ${i + 1} label`} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Link *</span>
                <input value={n.href || ""} onChange={(e) => setNavItems((prev) => prev.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))}
                  placeholder="Link" aria-label={`Nav item ${i + 1} link`} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <label className="block">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Key (keep men/women/kids/brands)</span>
                <input value={n.key || ""} onChange={(e) => setNavItems((prev) => prev.map((x, j) => (j === i ? { ...x, key: slugify(e.target.value) } : x)))}
                  placeholder="key" aria-label={`Nav item ${i + 1} key`} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
              </label>
              <div className="flex items-end gap-1.5">
                <label className="flex h-10 cursor-pointer items-center gap-1.5 text-[11px] font-bold text-neutral-500">
                  <input type="checkbox" checked={!!n.accent} onChange={(e) => setNavItems((prev) => prev.map((x, j) => (j === i ? { ...x, accent: e.target.checked } : x)))}
                    className="h-3.5 w-3.5 accent-red-700" />
                  Red
                </label>
                <RowBtn onClick={() => setNavItems((prev) => moveRow(prev, i, -1))} disabled={i === 0} title="Move up">↑</RowBtn>
                <RowBtn onClick={() => setNavItems((prev) => moveRow(prev, i, 1))} disabled={i === navItems.length - 1} title="Move down">↓</RowBtn>
                <RowBtn onClick={() => setNavItems((prev) => prev.filter((_, j) => j !== i))} disabled={navItems.length <= 1} danger title="Remove nav item">✕</RowBtn>
              </div>
            </div>
          ))}
          {navItems.length < 8 && (
            <button type="button" onClick={() => setNavItems((prev) => [...prev, { key: "", label: "", href: "/shop", accent: false }])}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">
              + Add nav item
            </button>
          )}
        </div>
        <SaveButton busy={busy} label="Save navigation" saved={saved === "nav"} onClick={saveNavigation} />
      </Card>

      {/* ── mega menu columns ── */}
      <Card
        title="Mega menu columns"
        hint="The link lists inside the Men / Women / Kids dropdown panels, plus the By Color list — one entry per line. Brand and Size columns follow the Brands list and Settings size chart."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            ["men", "Men — All Shoes column"],
            ["women", "Women — All Shoes column"],
            ["boys", "Kids — Boys column"],
            ["girls", "Kids — Girls column"],
            ["babies", "Kids — Babies column"],
          ].map(([g, label]) => (
            <label key={g} className="block">
              <span className="text-xs font-bold text-neutral-500">{label}</span>
              <textarea rows={5} value={subcats[g] || ""} onChange={(e) => setSubcats((prev) => ({ ...prev, [g]: e.target.value }))}
                aria-label={`${g} subcategories`} className={inputCls} />
            </label>
          ))}
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Mega menu By Color list</span>
            <textarea rows={5} value={colors} onChange={(e) => setColors(e.target.value)}
              aria-label="By Color list" className={inputCls} />
            <p className="mt-1 text-[11px] text-neutral-400">Known colors (Black, White, Brown, Blue, Red, Pink, Grey, Green, Beige) get a matching swatch; others get a neutral one.</p>
          </label>
        </div>
        <SaveButton
          busy={busy} label="Save menu columns" saved={saved === "menu"}
          onClick={() => saveEntries({
            menuSubcats: { men: lines(subcats.men), women: lines(subcats.women), boys: lines(subcats.boys), girls: lines(subcats.girls), babies: lines(subcats.babies) },
            menuColors: lines(colors),
          }, "menu")}
        />
      </Card>

      {/* ── About page ── */}
      <Card title="About page" hint="Everything on /about — hero, stat cards, story, milestones and value cards. The contact strip follows the Storefront section's footer settings.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Kicker (small red label)</span>
            <input value={about.kicker} onChange={(e) => setAbout({ ...about, kicker: e.target.value })} placeholder="Who we are" aria-label="About kicker" className={inputCls} />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Page title *</span>
            <input value={about.title} onChange={(e) => setAbout({ ...about, title: e.target.value })} placeholder="Shoes for everyone…" aria-label="About title" className={inputCls} />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs font-bold text-neutral-500">Intro paragraph</span>
            <textarea rows={3} value={about.intro} onChange={(e) => setAbout({ ...about, intro: e.target.value })} aria-label="About intro" className={inputCls} />
          </label>
        </div>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Stat cards</p>
        <div className="mt-2 space-y-2">
          {about.stats.map((s, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 lg:grid-cols-[140px_1fr_auto]">
              <input value={s.value} onChange={(e) => setAbout((prev) => ({ ...prev, stats: prev.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) }))}
                placeholder="12+" aria-label={`Stat ${i + 1} value`} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" />
              <input value={s.label} onChange={(e) => setAbout((prev) => ({ ...prev, stats: prev.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) }))}
                placeholder="Stores nationwide" aria-label={`Stat ${i + 1} label`} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" />
              <div className="flex items-center gap-1.5">
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, stats: moveRow(prev.stats, i, -1) }))} disabled={i === 0} title="Move up">↑</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, stats: moveRow(prev.stats, i, 1) }))} disabled={i === about.stats.length - 1} title="Move down">↓</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, stats: prev.stats.filter((_, j) => j !== i) }))} danger title="Remove">✕</RowBtn>
              </div>
            </div>
          ))}
          {about.stats.length < 6 && (
            <button type="button" onClick={() => setAbout((prev) => ({ ...prev, stats: [...prev.stats, { value: "", label: "" }] }))}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add stat</button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3">
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Our story heading</span>
            <input value={about.storyTitle} onChange={(e) => setAbout({ ...about, storyTitle: e.target.value })} aria-label="About story heading" className={inputCls} />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Our story paragraphs (blank line = new paragraph)</span>
            <textarea rows={6} value={about.story} onChange={(e) => setAbout({ ...about, story: e.target.value })} aria-label="About story" className={inputCls} />
          </label>
        </div>

        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-neutral-400">Milestones</p>
        <div className="mt-2 space-y-2">
          {about.milestones.map((m, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 lg:grid-cols-[140px_1fr_auto]">
              <input value={m.year} onChange={(e) => setAbout((prev) => ({ ...prev, milestones: prev.milestones.map((x, j) => (j === i ? { ...x, year: e.target.value } : x)) }))}
                placeholder="2014" aria-label={`Milestone ${i + 1} year`} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" />
              <input value={m.text} onChange={(e) => setAbout((prev) => ({ ...prev, milestones: prev.milestones.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) }))}
                placeholder="What happened that year" aria-label={`Milestone ${i + 1} text`} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-red-700" />
              <div className="flex items-center gap-1.5">
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, milestones: moveRow(prev.milestones, i, -1) }))} disabled={i === 0} title="Move up">↑</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, milestones: moveRow(prev.milestones, i, 1) }))} disabled={i === about.milestones.length - 1} title="Move down">↓</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, milestones: prev.milestones.filter((_, j) => j !== i) }))} danger title="Remove">✕</RowBtn>
              </div>
            </div>
          ))}
          {about.milestones.length < 12 && (
            <button type="button" onClick={() => setAbout((prev) => ({ ...prev, milestones: [...prev.milestones, { year: "", text: "" }] }))}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add milestone</button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3">
          <label className="block">
            <span className="text-xs font-bold text-neutral-500">Values heading</span>
            <input value={about.valuesTitle} onChange={(e) => setAbout({ ...about, valuesTitle: e.target.value })} aria-label="About values heading" className={inputCls} />
          </label>
          {about.values.map((v, i) => (
            <div key={i} className="rounded-lg border border-neutral-200 bg-neutral-50/60 p-3">
              <div className="flex items-center gap-2">
                <input value={v.title} onChange={(e) => setAbout((prev) => ({ ...prev, values: prev.values.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) }))}
                  placeholder="Genuine Product Guarantee" aria-label={`Value ${i + 1} title`} className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, values: moveRow(prev.values, i, -1) }))} disabled={i === 0} title="Move up">↑</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, values: moveRow(prev.values, i, 1) }))} disabled={i === about.values.length - 1} title="Move down">↓</RowBtn>
                <RowBtn onClick={() => setAbout((prev) => ({ ...prev, values: prev.values.filter((_, j) => j !== i) }))} danger title="Remove">✕</RowBtn>
              </div>
              <textarea rows={2} value={v.body} onChange={(e) => setAbout((prev) => ({ ...prev, values: prev.values.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) }))}
                placeholder="What this promise means" aria-label={`Value ${i + 1} text`} className={`${inputCls} bg-white`} />
            </div>
          ))}
          {about.values.length < 8 && (
            <button type="button" onClick={() => setAbout((prev) => ({ ...prev, values: [...prev.values, { title: "", body: "" }] }))}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add value</button>
          )}
        </div>
        <SaveButton busy={busy} label="Save about page" saved={saved === "about"} onClick={saveAbout} />
      </Card>

      {/* ── Privacy page ── */}
      {["privacy", "terms"].map((page) => {
        const L = legal[page];
        const title = page === "privacy" ? "Privacy Policy page" : "Terms & Conditions page";
        const saveLabel = page === "privacy" ? "Save privacy page" : "Save terms page";
        return (
          <Card key={page} title={title} hint="Hero copy plus titled sections — the article list on the page. Separate paragraphs inside a section with a blank line.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Kicker</span>
                <input value={L.kicker} onChange={(e) => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], kicker: e.target.value } }))}
                  placeholder="Legal" aria-label={`${page} kicker`} className={inputCls} />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Page title *</span>
                <input value={L.title} onChange={(e) => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], title: e.target.value } }))}
                  aria-label={`${page} title`} className={inputCls} />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-neutral-500">Intro paragraph</span>
                <textarea rows={2} value={L.intro} onChange={(e) => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], intro: e.target.value } }))}
                  aria-label={`${page} intro`} className={inputCls} />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-neutral-500">Last updated line</span>
                <input value={L.updated} onChange={(e) => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], updated: e.target.value } }))}
                  placeholder="1 December 2026" aria-label={`${page} updated`} className={inputCls} />
              </label>
            </div>

            <div className="mt-4 space-y-3">
              {L.sections.map((s, i) => (
                <div key={i} className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-[10px] font-extrabold text-white">{i + 1}</span>
                    <input value={s.title} onChange={(e) => setSection(page, i, { title: e.target.value })}
                      placeholder="Section title" aria-label={`${page} section ${i + 1} title`} className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-700" />
                    <RowBtn onClick={() => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], sections: moveRow(prev[page].sections, i, -1) } }))} disabled={i === 0} title="Move up">↑</RowBtn>
                    <RowBtn onClick={() => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], sections: moveRow(prev[page].sections, i, 1) } }))} disabled={i === L.sections.length - 1} title="Move down">↓</RowBtn>
                    <RowBtn onClick={() => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], sections: prev[page].sections.filter((_, j) => j !== i) } }))} danger title="Remove">✕</RowBtn>
                  </div>
                  <textarea rows={3} value={s.body} onChange={(e) => setSection(page, i, { body: e.target.value })}
                    placeholder="Paragraph text… Separate paragraphs with a blank line." aria-label={`${page} section ${i + 1} text`} className={`${inputCls} bg-white`} />
                </div>
              ))}
              <button type="button" onClick={() => setLegal((prev) => ({ ...prev, [page]: { ...prev[page], sections: [...prev[page].sections, { title: "", body: "" }] } }))}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:border-neutral-500">+ Add section</button>
            </div>
            <SaveButton busy={busy} label={saveLabel} saved={saved === page} onClick={() => saveLegal(page)} />
          </Card>
        );
      })}
    </div>
  );
}
