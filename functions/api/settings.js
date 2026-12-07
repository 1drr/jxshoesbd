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

export async function onRequestPut({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const entries = Object.entries(body || {}).filter(([k]) => /^categorySizes$|^shipping$/.test(k));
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
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind(key, JSON.stringify(value)).run();
  }
  await logAdmin(env, "settings.save", entries.map(([k]) => k).join(", "), null, request);
  return json({ ok: true, saved: entries.map(([k]) => k) });
}
