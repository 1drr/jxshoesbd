import { json } from "../_lib.js";

/* Public static-page content (audit follow-up): the About / Privacy / Terms
   page copy, editable from the admin panel (Pages & Menu) and stored in D1
   settings under pageAbout / pagePrivacy / pageTerms. Returns page: null when
   nothing was saved yet — the storefront then renders its bundled default. */
const PAGES = { about: "pageAbout", privacy: "pagePrivacy", terms: "pageTerms" };

export async function onRequestGet({ params, env }) {
  const key = PAGES[params?.slug];
  if (!key) return json({ ok: false, error: "Unknown page" }, 404);
  let page = null;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first();
    if (row) { try { page = JSON.parse(row.value); } catch { page = null; } }
  } catch { /* demo mode / DB not bound → null → storefront fallback */ }
  return json({ ok: true, page });
}
