import { json, err, verifyPassword, hashPassword, signSession, sessionCookie, logAttempt, recentFailures, clientIP, requireAdmin, csrfOK, logAdmin } from "../_lib.js";

/*
 * POST /api/auth/change-password — { currentPassword, newPassword }
 * Admin-only (session + CSRF), rate-limited on wrong current passwords.
 * Rules (client, 2026-12-22 (d)): minimum 6 characters and at least one
 * digit — deliberately simple, no forced symbols. The new hash is stored
 * in the D1 `settings` table (key "adminHash") and overrides the deploy-time
 * env.ADMIN_HASH at login, so a change goes live instantly with no redeploy.
 */
export async function onRequestPost({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);

  const ip = clientIP(request);
  const failures = await recentFailures(env, ip);
  if (failures >= 5) return err("Too many failed attempts. Try again in 15 minutes.", 429);

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const current = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const next = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!current || !next) return err("Both the current and the new password are required", 400);

  /* the rules the client asked for: min 6 chars, at least one digit */
  if (next.length < 6) return err("New password must be at least 6 characters");
  if (next.length > 200) return err("New password is too long");
  if (!/[0-9]/.test(next)) return err("New password must contain at least one number");
  if (next === current) return err("New password must be different from the current one");

  /* verify the current password against the live hash (D1 override → env) */
  let storedHash = env.ADMIN_HASH;
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'adminHash'").first();
    if (row?.value) storedHash = JSON.parse(row.value);
  } catch { /* env fallback */ }

  const valid = await verifyPassword(current, storedHash);
  await logAttempt(env, ip, valid);
  if (!valid) return err("Current password is incorrect", 401);

  /* store the new hash — visible to the login flow immediately */
  const newHash = await hashPassword(next);
  await env.DB.prepare(
    "INSERT INTO settings (key, value) VALUES ('adminHash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).bind(JSON.stringify(newHash)).run();
  await logAdmin(env, "admin.password", "adminHash", "Admin password changed from the panel", request);

  /* rotate the session so this admin stays signed in with a fresh token */
  const token = await signSession({ sub: "admin", exp: Math.floor(Date.now() / 1000) + 8 * 3600 }, env.SESSION_SECRET);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(token) });
}
