import { json, err, requireAdmin, csrfOK, logAdmin } from "./_lib.js";

/* GET is admin-only (audit H1): settings carry internal config (category sizes,
   shipping rules). The storefront never calls this endpoint — checkout reads
   settings from D1 server-side and category sizes travel via /api/products. */
export async function onRequestGet({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  let settings = {};
  try {
    const rows = await env.DB.prepare("SELECT key, value FROM settings").all();
    for (const r of rows.results) { try { settings[r.key] = JSON.parse(r.value); } catch { settings[r.key] = r.value; } }
  } catch { /* demo mode */ }
  return json({ ok: true, settings });
}

/* shipping fee sanity bounds (audit M12): freeOver: 0 would make every order free */
const isFee = (n) => Number.isInteger(n) && n >= 0 && n <= 1000;

function validateShipping(cfg) {
  if (!cfg || typeof cfg !== "object") return "Shipping config is required";
  const { dhaka, outside, freeOver } = cfg;
  if (!isFee(dhaka) || !isFee(outside)) return "Shipping fees must be whole numbers between 0 and 1000 Tk";
  if (!Number.isInteger(freeOver) || freeOver < 1 || freeOver > 100000) return "Free-shipping threshold must be between Tk 1 and Tk 100000";
  if (freeOver <= dhaka || freeOver <= outside) return "Free-shipping threshold should be higher than the flat fees";
  return null;
}

/* ── storefront content keys (audit G-3/G-4/G-5) ─────────────────────── */

const slugRe = /^[a-z0-9-]+$/;
const isStr = (s, max = 300) => typeof s === "string" && s.trim().length > 0 && s.length <= max;

function validateBrands(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one brand is required";
  if (list.length > 40) return "Too many brands (max 40)";
  const seen = new Set();
  for (const b of list) {
    if (!b || !isStr(b.name, 60)) return "Every brand needs a name (1–60 chars)";
    if (!slugRe.test(b.slug || "")) return `Brand slug "${b.slug}" can only use lowercase letters, numbers and hyphens`;
    if (seen.has(b.slug)) return `Duplicate brand slug: ${b.slug}`;
    seen.add(b.slug);
    if (b.tagline && (typeof b.tagline !== "string" || b.tagline.length > 120)) return "Brand tagline must be under 120 chars";
  }
  return null;
}

function validateHeroSlides(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one hero slide is required";
  /* cap 20 ≥ the 11 bundled DEFAULT_HERO_SLIDES — otherwise the first "Save hero"
     from the admin panel (which loads the bundled defaults as the editing base)
     can never pass validation without deleting slides first */
  if (list.length > 20) return "Too many hero slides (max 20)";
  const seen = new Set();
  for (const s of list) {
    if (!s || !isStr(s.id, 40) || !slugRe.test(s.id)) return "Every slide needs a short id (lowercase letters, numbers, hyphens)";
    if (seen.has(s.id)) return `Duplicate slide id: ${s.id}`;
    seen.add(s.id);
    if (!isStr(s.image, 500)) return `Slide "${s.id}" needs an image`;
    if (!isStr(s.title, 160)) return `Slide "${s.id}" needs a title`;
    if (s.chip && (typeof s.chip !== "string" || s.chip.length > 60)) return `Slide "${s.id}" chip must be under 60 chars`;
    if (s.sub && (typeof s.sub !== "string" || s.sub.length > 300)) return `Slide "${s.id}" subtitle must be under 300 chars`;
    if (s.accent && !/^#[0-9a-f]{6}$/i.test(s.accent)) return `Slide "${s.id}" accent must be a hex color like #ec1e24`;
    const ctas = Array.isArray(s.ctas) ? s.ctas : [];
    if (ctas.length > 2) return `Slide "${s.id}" can have at most 2 CTAs`;
    for (const c of ctas) {
      if (!c || !isStr(c.label, 40)) return `Slide "${s.id}": every CTA needs a label`;
      if (!isStr(c.href, 300) || !/^(\/|https?:)/.test(c.href)) return `Slide "${s.id}": CTA href must start with "/" or "http"`;
    }
  }
  return null;
}

function validatePromos(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one promo message is required";
  if (list.length > 6) return "Too many promo messages (max 6)";
  if (list.some((p) => !isStr(p, 160))) return "Each promo message must be 1–160 chars";
  return null;
}

function validateFooter(cfg) {
  if (!cfg || typeof cfg !== "object") return "Footer config is required";
  if (!isStr(cfg.hotline, 40)) return "Hotline number is required";
  if (!isStr(cfg.hours, 60)) return "Service hours are required (e.g. 9am–8pm)";
  if (cfg.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfg.email)) return "Invalid email address";
  if (cfg.address && (typeof cfg.address !== "string" || cfg.address.length > 300)) return "Address must be under 300 chars";
  return null;
}

/* ── static pages + navigation (audit follow-up: last code-level content) ── */

const isHref = (s) => isStr(s, 300) && /^(\/|https?:)/.test(s);
const optStr = (s, max, label) =>
  (s === undefined || s === null || (typeof s === "string" && s.length <= max)) ? null : `${label} must be under ${max} chars`;

/* about/privacy/terms page content — stored under pageAbout/pagePrivacy/pageTerms */
function validatePage(p, kind) {
  if (!p || typeof p !== "object") return "Page content is required";
  if (!isStr(p.title, 160)) return "Page title is required (1–160 chars)";
  const bad = optStr(p.kicker, 60, "Kicker") || optStr(p.intro, 800, "Intro") || optStr(p.updated, 60, "Updated line")
    || optStr(p.storyTitle, 160, "Story heading") || optStr(p.valuesTitle, 160, "Values heading");
  if (bad) return bad;
  const paras = (arr, maxN, maxLen, label) => {
    if (arr === undefined || arr === null) return null;
    if (!Array.isArray(arr) || arr.length > maxN) return `${label}: up to ${maxN} paragraphs`;
    return arr.some((b) => typeof b !== "string" || !b.trim() || b.length > maxLen)
      ? `${label}: paragraphs must be 1–${maxLen} chars` : null;
  };
  if (kind === "legal") {
    if (!Array.isArray(p.sections) || p.sections.length === 0) return "At least one section is required";
    if (p.sections.length > 30) return "Too many sections (max 30)";
    for (const s of p.sections) {
      if (!s || !isStr(s.title, 160)) return "Every section needs a title (1–160 chars)";
      const bp = paras(s.body, 12, 2000, `Section "${s.title}"`);
      if (bp) return bp;
    }
  } else {
    const stats = p.stats, milestones = p.milestones, values = p.values;
    if (stats !== undefined && (!Array.isArray(stats) || stats.length > 6)) return "Stats: up to 6 items";
    if (stats?.some((s) => !s || !isStr(s.value, 24) || !isStr(s.label, 60))) return "Every stat needs a value (1–24 chars) and label (1–60 chars)";
    const sp = paras(p.story, 8, 2000, "Story");
    if (sp) return sp;
    if (milestones !== undefined && (!Array.isArray(milestones) || milestones.length > 12)) return "Milestones: up to 12 items";
    if (milestones?.some((m) => !m || !isStr(m.year, 12) || !isStr(m.text, 300))) return "Every milestone needs a year (1–12 chars) and text (1–300 chars)";
    if (values !== undefined && (!Array.isArray(values) || values.length > 8)) return "Values: up to 8 items";
    if (values?.some((v) => !v || !isStr(v.title, 80) || !isStr(v.body, 600))) return "Every value needs a title (1–80 chars) and body (1–600 chars)";
    if (p.sections !== undefined) return "About page does not take plain sections";
  }
  if (JSON.stringify(p).length > 100000) return "Page content is too large";
  return null;
}

function validateNavItems(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one nav item is required";
  if (list.length > 8) return "Too many nav items (max 8)";
  const seen = new Set();
  for (const n of list) {
    if (!n || !isStr(n.key, 40) || !slugRe.test(n.key)) return "Every nav item needs a key (lowercase letters, numbers, hyphens)";
    if (seen.has(n.key)) return `Duplicate nav key: ${n.key}`;
    seen.add(n.key);
    if (!isStr(n.label, 40)) return "Every nav item needs a label (1–40 chars)";
    if (!isHref(n.href)) return `Nav item "${n.label}": link must start with "/" or "http"`;
  }
  return null;
}

/* mega-menu dropdown column lists, per category group */
function validateMenuSubcats(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return "Menu subcategory config is required";
  for (const [group, arr] of Object.entries(obj)) {
    if (!["men", "women", "boys", "girls", "babies"].includes(group)) return `Unknown menu group: ${group}`;
    if (!Array.isArray(arr) || arr.length > 12) return `${group}: list up to 12 subcategories`;
    if (arr.some((s) => !isStr(s, 40))) return `${group}: every entry must be 1–40 chars`;
  }
  return null;
}

function validateMenuColors(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one color is required";
  if (list.length > 12) return "Too many colors (max 12)";
  if (list.some((c) => !isStr(c, 24))) return "Color names must be 1–24 chars";
  return null;
}

function validateFooterCols(list) {
  if (!Array.isArray(list) || list.length === 0) return "At least one footer column is required";
  if (list.length > 4) return "Too many footer columns (max 4)";
  for (const col of list) {
    if (!col || !isStr(col.title, 40)) return "Every footer column needs a title (1–40 chars)";
    if (!Array.isArray(col.links) || col.links.length === 0 || col.links.length > 8) return `Column "${col.title}": 1–8 links`;
    for (const l of col.links) {
      if (!l || !isStr(l.label, 40)) return `Column "${col.title}": every link needs a label (1–40 chars)`;
      if (!isHref(l.href)) return `Column "${col.title}": link "${l.label}" must start with "/" or "http"`;
    }
  }
  return null;
}

/* /api/img/<key> references inside any string (hero slide images, product
   rows' JSON columns) — unanchored so JSON-encoded arrays also match */
function heroR2Keys(raw) {
  const keys = new Set();
  const rx = /\/api\/img\/([a-z0-9][a-z0-9-]*\.(?:jpg|jpeg|png|webp|gif|avif))/gi;
  let m;
  while ((m = rx.exec(String(raw)))) keys.add(m[1].toLowerCase());
  return keys;
}

export async function onRequestPut({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const entries = Object.entries(body || {}).filter(([k]) =>
    /^categorySizes$|^shipping$|^brands$|^heroSlides$|^promos$|^footer$|^pageAbout$|^pagePrivacy$|^pageTerms$|^navItems$|^menuSubcats$|^menuColors$|^footerCols$/.test(k)
  );
  if (!entries.length) return err("Nothing to save");

  /* heroSlides: capture which R2-hosted images the CURRENT slides use, so
     removed/replaced slides can have their uploads deleted from storage
     right here — deleting a hero image in the panel must make it vanish
     from the store immediately (client request 2026-12-22 (d)). Static
     bundled /hero/*.jpg files are not R2 objects and are simply re-served
     from the new slide list. */
  let staleHeroKeys = null;
  if (entries.some(([k]) => k === "heroSlides") && env.DB && env.IMAGES) {
    try {
      const oldRow = await env.DB.prepare("SELECT value FROM settings WHERE key = 'heroSlides'").first();
      const oldKeys = oldRow ? heroR2Keys(oldRow.value) : new Set();
      const newKeys = heroR2Keys(JSON.stringify(body.heroSlides));
      /* uploads are content-deduped — a hero image key may also be used by a
         product row; never delete those (same guard as the product flow) */
      const prodRows = await env.DB.prepare("SELECT images, variants FROM products").all();
      const usedByProducts = new Set();
      for (const r of prodRows.results || []) {
        for (const k of heroR2Keys(String(r.images || ""))) usedByProducts.add(k);
        for (const k of heroR2Keys(String(r.variants || ""))) usedByProducts.add(k);
      }
      staleHeroKeys = [...oldKeys].filter((k) => !newKeys.has(k) && !usedByProducts.has(k));
    } catch { /* cleanup is best-effort */ }
  }

  for (const [key, value] of entries) {
    const pageKind = key === "pageAbout" ? "about" : key === "pagePrivacy" || key === "pageTerms" ? "legal" : null;
    if (pageKind) {
      const problem = validatePage(value, pageKind);
      if (problem) return err(problem);
    }
    if (key === "navItems") {
      const problem = validateNavItems(value);
      if (problem) return err(problem);
    }
    if (key === "menuSubcats") {
      const problem = validateMenuSubcats(value);
      if (problem) return err(problem);
    }
    if (key === "menuColors") {
      const problem = validateMenuColors(value);
      if (problem) return err(problem);
    }
    if (key === "footerCols") {
      const problem = validateFooterCols(value);
      if (problem) return err(problem);
    }
    if (key === "shipping") {
      const problem = validateShipping(value);
      if (problem) return err(problem);
    }
    if (key === "categorySizes") {
      if (!value || typeof value !== "object" || Array.isArray(value)) return err("Invalid size chart");
      const sizes = Object.values(value);
      if (sizes.some((arr) => !Array.isArray(arr) || arr.some((n) => !Number.isFinite(n) || n <= 0 || n > 100))) {
        return err("Sizes must be positive numbers up to 100");
      }
    }
    if (key === "brands") {
      const problem = validateBrands(value);
      if (problem) return err(problem);
    }
    if (key === "heroSlides") {
      const problem = validateHeroSlides(value);
      if (problem) return err(problem);
    }
    if (key === "promos") {
      const problem = validatePromos(value);
      if (problem) return err(problem);
    }
    if (key === "footer") {
      const problem = validateFooter(value);
      if (problem) return err(problem);
    }
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind(key, JSON.stringify(value)).run();
  }
  await logAdmin(env, "settings.save", entries.map(([k]) => k).join(", "), null, request);

  /* best-effort: remove R2 images that are no longer referenced by any hero
     slide (removed or replaced slides) */
  if (staleHeroKeys && staleHeroKeys.length) {
    let removed = 0;
    for (const key of staleHeroKeys) {
      try { await env.IMAGES.delete(key); removed++; } catch { /* non-fatal */ }
    }
    if (removed) await logAdmin(env, "hero.cleanup", "heroSlides", `${removed} unused hero image file(s) removed from storage`, request);
  }
  return json({ ok: true, saved: entries.map(([k]) => k) });
}
