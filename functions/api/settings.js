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

export async function onRequestPut({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const entries = Object.entries(body || {}).filter(([k]) =>
    /^categorySizes$|^shipping$|^brands$|^heroSlides$|^promos$|^footer$/.test(k)
  );
  if (!entries.length) return err("Nothing to save");
  for (const [key, value] of entries) {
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
  return json({ ok: true, saved: entries.map(([k]) => k) });
}
