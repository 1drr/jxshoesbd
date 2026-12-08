/*
 * seed-r2.mjs — fill the LOCAL R2 bucket through the app's own upload API.
 * Login as local admin (password from .dev.vars env), then POST every image in
 * /tmp/seed-imgs to /api/upload (content-hash keys match the production keys).
 * Verifies /api/img/<key> returns 200 afterwards.
 */
import fs from "node:fs";
import path from "node:path";

const ORIGIN = "http://localhost:3000";
const DIR = process.env.SEED_DIR || "/tmp/seed-imgs"  /* scratch dir; downloads live prod images */;
const PW = process.env.LOCAL_ADMIN_PW;
if (!PW) { console.error("Set LOCAL_ADMIN_PW"); process.exit(1); }

// 1. admin login
const loginRes = await fetch(`${ORIGIN}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Admin-CSRF": "1", Origin: ORIGIN },
  body: JSON.stringify({ password: PW }),
});
if (!loginRes.ok) { console.error("login failed:", loginRes.status, await loginRes.text()); process.exit(1); }
const cookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];
console.log("admin login ok");

// 2. upload in batches of 12
const files = fs.readdirSync(DIR).filter((f) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f));
console.log("files:", files.length);
const typeFor = (f) => ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" })[f.split(".").pop().toLowerCase()];
const uploaded = new Set();
for (let i = 0; i < files.length; i += 12) {
  const batch = files.slice(i, i + 12);
  const fd = new FormData();
  for (const f of batch) fd.append("files", new Blob([fs.readFileSync(path.join(DIR, f))], { type: typeFor(f) }), f);
  const res = await fetch(`${ORIGIN}/api/upload`, {
    method: "POST",
    headers: { "X-Admin-CSRF": "1", Origin: ORIGIN, Cookie: cookie },
    body: fd,
  });
  if (!res.ok) { console.error(`batch ${i} upload failed:`, res.status, await res.text()); process.exit(1); }
  const data = await res.json();
  for (const u of data.uploaded) uploaded.add(u.key);
}
console.log("uploaded unique keys:", uploaded.size);

// 3. verify delivery
let bad = 0;
for (const key of uploaded) {
  const r = await fetch(`${ORIGIN}/api/img/${key}`);
  if (r.status !== 200) { console.log("IMG FAIL", key, r.status); bad++; }
}
console.log(bad ? `FAILURES: ${bad}` : "ALL IMAGES SERVED OK");
