import { json, err, verifyPassword, signSession, userCookie, publicUser, clientIP, recentFailures, logAttempt } from "../_lib.js";

/* Public: customer login. Shares the per-IP failure throttle with admin login. */
export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.SESSION_SECRET) {
    return err("Customer accounts are not configured on this deployment", 503);
  }
  const ip = clientIP(request);
  const failures = await recentFailures(env, ip);
  if (failures >= 5) {
    return err("Too many failed attempts. Try again in 15 minutes.", 429);
  }

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const email = String(body?.email || "").trim().toLowerCase();
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return err("Email and password are required", 400);
  if (password.length > 200) return err("Incorrect email or password", 401);

  const row = await env.DB.prepare("SELECT * FROM user_accounts WHERE email = ?").bind(email).first();
  const valid = row ? await verifyPassword(password, row.password_hash) : false;
  await logAttempt(env, ip, valid);
  if (!valid) return err("Incorrect email or password", 401);

  const token = await signSession(
    { sub: String(row.id), role: "customer", exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600 },
    env.SESSION_SECRET
  );
  return json({ ok: true, user: publicUser(row) }, 200, { "Set-Cookie": userCookie(token) });
}
