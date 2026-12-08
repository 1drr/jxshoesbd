"use client";

/*
 * StaticPage — renders the About / Privacy / Terms pages from admin-controlled
 * content (audit follow-up: the last code-level copy). The bundled default
 * (lib/page-content.js) renders immediately so the page never flashes empty;
 * once /api/pages/<slug> answers with a saved override from D1 settings, the
 * admin-edited content swaps in. A missing/unreachable API keeps the default.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSite, DEFAULT_FOOTER } from "@/lib/site";
import { DEFAULT_PAGES } from "@/lib/page-content";
import { IconArrowRight } from "./Icons";

function PageHero({ kicker, title, intro, updated }) {
  return (
    <section className="border-b border-neutral-200/70 bg-neutral-50">
      <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">{kicker || "Legal"}</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-neutral-600">{intro}</p>}
        {updated && (
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">Last updated: {updated}</p>
        )}
      </div>
    </section>
  );
}

/* privacy / terms — kicker, title, intro, updated date and titled sections */
function LegalLayout({ c }) {
  const sections = Array.isArray(c.sections) ? c.sections : [];
  return (
    <div className="pb-6">
      <PageHero kicker={c.kicker} title={c.title} intro={c.intro} updated={c.updated} />
      <section className="mx-auto max-w-[900px] px-4 pt-12 sm:px-6">
        <div className="space-y-8">
          {sections.map((s) => (
            <article key={s.title} className="rounded-xl border border-neutral-200/80 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-extrabold tracking-tight text-neutral-950">{s.title}</h2>
              <div className="mt-3 space-y-3">
                {(s.body || []).map((p, i) => (
                  <p key={i} className="text-[14.5px] leading-relaxed text-neutral-600">{p}</p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 rounded-xl bg-neutral-50 p-6 text-center sm:p-8">
          <p className="text-sm text-neutral-600">
            This is a demonstration store — the content above is sample copy prepared for presentation purposes.
          </p>
        </div>
      </section>
    </div>
  );
}

/* about — hero, stats row, story + milestones, value cards, contact strip.
   The contact strip reads the admin-controlled footer settings (hotline/email). */
function AboutLayout({ c }) {
  const { footer } = useSite();
  const info = footer?.hotline ? footer : DEFAULT_FOOTER;
  const stats = Array.isArray(c.stats) ? c.stats : [];
  const milestones = Array.isArray(c.milestones) ? c.milestones : [];
  const values = Array.isArray(c.values) ? c.values : [];
  return (
    <div className="pb-6">
      <PageHero kicker={c.kicker} title={c.title} intro={c.intro} />

      {stats.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 pt-12 sm:px-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-neutral-200/80 bg-white px-5 py-6 text-center">
                <p className="text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">{s.value}</p>
                <p className="mt-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{s.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">Our story</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">{c.storyTitle}</h2>
            <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-neutral-600">
              {(c.story || []).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <Link
              href="/shop"
              className="group mt-7 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700"
            >
              Explore the collection
              <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          </div>

          {milestones.length > 0 && (
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-500">Milestones</p>
              <ol className="mt-5 space-y-5">
                {milestones.map((m) => (
                  <li key={m.year} className="flex gap-4">
                    <span className="w-14 shrink-0 text-[15px] font-extrabold text-red-700">{m.year}</span>
                    <span className="border-l border-neutral-200 pl-4 text-[14px] leading-relaxed text-neutral-600">{m.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {values.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-700">What we stand for</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">{c.valuesTitle}</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {values.map((v, i) => (
              <div key={v.title} className="rounded-xl border border-neutral-200/80 bg-white p-6 transition hover:border-neutral-300 hover:shadow-[0_18px_36px_-20px_rgba(0,0,0,0.25)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-[13px] font-extrabold text-red-700">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 text-[16px] font-extrabold text-neutral-950">{v.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-neutral-600">{v.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1400px] px-4 pt-14 sm:px-6">
        <div className="rounded-2xl bg-neutral-950 px-7 py-10 text-center sm:px-12">
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Talk to us</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-neutral-300">
            Questions about sizing, an order or a return? Our customer care team answers every day from {info.hours}.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a href={`tel:${info.hotline.replace(/[^0-9+]/g, "")}`} className="rounded-full bg-white px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-950 transition hover:bg-red-700 hover:text-white">
              Call {info.hotline}
            </a>
            {info.email && (
              <a href={`mailto:${info.email}`} className="rounded-full border border-white/30 px-6 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition hover:border-white">
                {info.email}
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function StaticPage({ slug }) {
  const [override, setOverride] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/pages/${slug}`, { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.ok && d.page && typeof d.page === "object") setOverride(d.page);
      })
      .catch(() => { /* keep bundled default */ });
    return () => { alive = false; };
  }, [slug]);

  const content = override || DEFAULT_PAGES[slug] || { title: "", sections: [] };
  return slug === "about" ? <AboutLayout c={content} /> : <LegalLayout c={content} />;
}
