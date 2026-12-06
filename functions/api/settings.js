import { json, err, requireAdmin, csrfOK } from "./_lib.js";

export async function onRequestGet({ env }) {
  let settings = {};
  try {
    const rows = await env.DB.prepare("SELECT key, value FROM settings").all();
    for (const r of rows.results) { try { settings[r.key] = JSON.parse(r.value); } catch { settings[r.key] = r.value; } }
  } catch { /* demo mode */ }
  return json({ ok: true, settings });
}

export async function onRequestPut({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const entries = Object.entries(body || {}).filter(([k]) => /^categorySizes$|^shipping$/.test(k));
  for (const [key, value] of entries) {
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind(key, JSON.stringify(value)).run();
  }
  return json({ ok: true, saved: entries.map(([k]) => k) });
}
