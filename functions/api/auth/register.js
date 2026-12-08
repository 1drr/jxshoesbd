import { json, err, hashPassword, signSession, userCookie, publicUser, clientIP, recentFailures, logAttempt } from "../_lib.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Public: customer registration. Creates the account, signs a 30-day session. */
export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.SESSION_SECRET) {
    return err("Customer accounts are not configured on this deployment", 503);
  }
  const ip = clientIP(request);
  if ((await recentFailures(env, ip)) >= 10) {
    return err("Too many attempts from this device. Try again in 15 minutes.", 429);
  }

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }

  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const phone = String(body?.phone || "").trim();
  const password = typeof body?.password === "string" ? body.password : "";

  if (name.length < 3 || name.length > 80) return err("Enter your full name (min. 3 characters)");
  if (!EMAIL_RE.test(email) || email.length > 200) return err("Enter a valid email address");
  if (!/^01[3-9]\d{8}$/.test(phone)) return err("Enter a valid BD mobile number (01XXXXXXXXX)");
  if (password.length < 6 || password.length > 200) return err("Password must be at least 6 characters");

  const exists = await env.DB.prepare("SELECT id FROM user_accounts WHERE email = ?").bind(email).first();
  if (exists) return err("An account with this email already exists. Please sign in instead.", 409);

  const hash = await hashPassword(password);
  let id;
  try {
    const r = await env.DB.prepare("INSERT INTO user_accounts (email, password_hash, name, phone) VALUES (?, ?, ?, ?)")
      .bind(email, hash, name, phone).run();
    id = r.meta.last_row_id;
  } catch (e) {
    if (String(e?.message || e).includes("UNIQUE")) {
      return err("An account with this email already exists. Please sign in instead.", 409);
    }
    return err("Could not create the account: " + (e?.message || e), 500);
  }

  await logAttempt(env, ip, true);
  const token = await signSession(
    { sub: String(id), role: "customer", exp: Math.floor(Date.now() / 1000) + 30 * 24 * 3600 },
    env.SESSION_SECRET
  );
  const row = await env.DB.prepare("SELECT * FROM user_accounts WHERE id = ?").bind(id).first();
  return json({ ok: true, user: publicUser(row) }, 200, { "Set-Cookie": userCookie(token) });
}
