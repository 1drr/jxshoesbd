import { json, err, verifyPassword, signSession, sessionCookie, logAttempt, recentFailures, clientIP } from "../_lib.js";

/* the admin password hash: a D1 settings row (written by the change-password
   flow in the admin panel) overrides the deploy-time env.ADMIN_HASH — so the
   client can rotate the password without a redeploy */
async function adminHash(env) {
  if (env.DB) {
    try {
      const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'adminHash'").first();
      if (row?.value) return JSON.parse(row.value);
    } catch { /* fall back to env */ }
  }
  return env.ADMIN_HASH;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.SESSION_SECRET || !env.ADMIN_HASH) {
    return err("Admin is not configured on this deployment", 503);
  }
  const ip = clientIP(request);
  const failures = await recentFailures(env, ip);
  if (failures >= 5) {
    return err("Too many failed attempts. Try again in 15 minutes.", 429);
  }

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || password.length > 200) return err("Password required", 400);

  const valid = await verifyPassword(password, await adminHash(env));
  await logAttempt(env, ip, valid);
  if (!valid) return err("Incorrect password", 401);

  const token = await signSession({ sub: "admin", exp: Math.floor(Date.now() / 1000) + 8 * 3600 }, env.SESSION_SECRET);
  return json({ ok: true, user: { name: "Admin" } }, 200, { "Set-Cookie": sessionCookie(token) });
}
