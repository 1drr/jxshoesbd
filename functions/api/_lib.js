/* Shared helpers for J.XSHOES admin API (Cloudflare Pages Functions) */

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });

export const err = (message, status = 400, extra = {}) => json({ ok: false, error: message, ...extra }, status);

/* ── session tokens: base64url(payload).base64url(HMAC-SHA256) ── */
const b64url = {
  encode: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  decode: (str) => {
    const pad = str.length % 4 ? "=".repeat(4 - (str.length % 4)) : "";
    const s = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  },
};

const enc = new TextEncoder();

async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(payload, secret) {
  const body = b64url.encode(enc.encode(JSON.stringify(payload)));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return `${body}.${b64url.encode(sig)}`;
}

export async function verifySession(token, secret) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  try {
    const key = await hmacKey(secret);
    const ok = await crypto.subtle.verify("HMAC", key, b64url.decode(sig), enc.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64url.decode(body)));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

/* ── admin session cookie helpers ── */
export const COOKIE = "jx_admin";

export function getCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(/;\s*/)) {
    const [k, ...rest] = part.split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

export function sessionCookie(token, maxAgeSec = 8 * 3600) {
  return `${COOKIE}=${token}; Max-Age=${maxAgeSec}; Path=/; HttpOnly; Secure; SameSite=Strict`;
}

export const clearCookie = () => `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict`;

/* Require a valid admin session. Returns Promise<{session} | {response}>. */
export async function requireAdmin(request, env) {
  const token = getCookie(request, COOKIE);
  if (!env.SESSION_SECRET) return { response: err("Server not configured: SESSION_SECRET missing", 500) };
  const s = await verifySession(token, env.SESSION_SECRET);
  return s ? { session: s } : { response: err("Unauthorized", 401) };
}

/* CSRF guard for mutating requests: custom header must be present (SameSite=Strict cookie already blocks CSRF). */
export function csrfOK(request) {
  return request.headers.get("X-Admin-CSRF") === "1";
}

/* ── password hashing: PBKDF2-SHA256 ──
   ADMIN_HASH format: pbkdf2:<iterations>:<salt b64url>:<hash b64url> */
export async function hashPassword(password, iterations = 100000, saltBytes = null) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return `pbkdf2:${iterations}:${b64url.encode(salt)}:${b64url.encode(bits)}`;
}

export function safeEqual(a, b) {
  const ba = enc.encode(a), bb = enc.encode(b);
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

export async function verifyPassword(password, stored) {
  if (!stored || typeof stored !== "string" || !stored.startsWith("pbkdf2:")) return false;
  const [, iters, salt, hash] = stored.split(":");
  try {
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: b64url.decode(salt), iterations: parseInt(iters, 10) || 100000 },
      key, 256
    );
    return safeEqual(b64url.encode(bits), hash);
  } catch {
    return false;
  }
}

/* ── login rate limiting (per IP, D1-backed) ── */
export async function recentFailures(env, ip) {
  try {
    await env.DB.prepare("DELETE FROM login_attempts WHERE ts < ?").bind(Date.now() - 15 * 60 * 1000).run();
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ok = 0").bind(ip).first();
    return r?.n || 0;
  } catch {
    return 0;
  }
}

export async function logAttempt(env, ip, ok) {
  try {
    await env.DB.prepare("INSERT INTO login_attempts (ip, ts, ok) VALUES (?, ?, ?)").bind(ip, Date.now(), ok ? 1 : 0).run();
  } catch { /* non-fatal */ }
}

export const clientIP = (request) => request.headers.get("CF-Connecting-IP") || "unknown";

/* ── data shape helpers: DB row <-> storefront product ── */
const J = (s, fb) => { try { const v = JSON.parse(s); return v ?? fb; } catch { return fb; } };

export function rowToProduct(r) {
  const variants = J(r.variants, []);
  const colors = variants.length
    ? variants.map((v) => ({ name: v.colorName, hex: v.colorHex }))
    : J(r.colors, []);
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    brand: r.brand,
    category: r.category,
    subcategory: r.subcategory,
    price: r.price,
    oldPrice: r.old_price || undefined,
    badge: r.badge || undefined,
    rating: r.rating,
    ratingCount: r.rating_count,
    sizes: J(r.sizes, []),
    colors,
    variants,
    images: J(r.images, []),
    description: r.description || "",
    features: J(r.features, []),
    active: !!r.active,
    sortOrder: r.sort_order ?? 0,
    createdAt: r.created_at,
  };
}

export function productToRow(p) {
  const variants = (p.variants || []).map((v) => ({
    colorName: v.colorName, colorHex: v.colorHex, images: v.images || [], sizes: v.sizes || [],
  }));
  const colors = variants.length ? variants.map((v) => ({ name: v.colorName, hex: v.colorHex })) : p.colors || [];
  const images = p.images && p.images.length ? p.images : variants[0]?.images || [];
  return {
    slug: p.slug, name: p.name, brand: p.brand, category: p.category, subcategory: p.subcategory,
    price: Math.round(Number(p.price) || 0), old_price: p.oldPrice ? Math.round(Number(p.oldPrice)) : null,
    badge: p.badge || null, rating: Number(p.rating) || 4.2, rating_count: Math.round(Number(p.ratingCount) || 0),
    sizes: JSON.stringify(p.sizes || []), colors: JSON.stringify(colors), variants: JSON.stringify(variants),
    images: JSON.stringify(images), description: p.description || "", features: JSON.stringify(p.features || []),
    active: p.active === false ? 0 : 1, sort_order: Math.round(Number(p.sortOrder) || 0),
  };
}
